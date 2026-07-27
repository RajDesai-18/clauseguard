"""LLM client with circuit breaker, provider fallback, and BYOK keys."""

from __future__ import annotations

import hashlib
import json
import logging
from typing import Any

import pybreaker
from litellm import completion
from litellm.exceptions import AuthenticationError, PermissionDeniedError

from app.core.config import settings
from app.services.llm_credentials import (
    UserApiKeyInvalidError,
    current_credentials,
)
from app.services.text_cleaning import fix_mojibake

logger = logging.getLogger(__name__)


class LLMUnavailableError(Exception):
    """Raised when both primary and fallback LLM providers are unreachable.

    Distinct from errors like malformed JSON or a bad prompt: this means
    the LLM service itself could not be reached (primary circuit open and
    fallback also failing), which is the precise condition that should
    trigger graceful degradation rather than a hard pipeline failure.
    """


# Circuit breaker: opens after 5 consecutive failures, resets after 30s.
# UserApiKeyInvalidError is excluded: one user's revoked key is not a
# provider outage and must not open the circuit for everyone else.
llm_circuit_breaker = pybreaker.CircuitBreaker(
    fail_max=5,
    reset_timeout=30,
    name="llm_primary",
    exclude=[UserApiKeyInvalidError],
)

_AUTH_ERRORS = (AuthenticationError, PermissionDeniedError)


def _cache_key(model: str, messages: list[dict], kwargs: dict) -> str:
    """Generate a deterministic cache key for an LLM request."""
    payload = json.dumps(
        {"model": model, "messages": messages, **kwargs},
        sort_keys=True,
    )
    return f"llm:cache:{hashlib.sha256(payload.encode()).hexdigest()}"


def _call_llm(
    model: str,
    messages: list[dict[str, str]],
    api_key: str | None = None,
    **kwargs: Any,
) -> dict[str, Any]:
    """Make a raw LiteLLM completion call.

    Args:
        model: LiteLLM model string (e.g. "openai/gpt-5.1").
        messages: Chat messages in OpenAI format.
        api_key: Per-call key override (BYOK). None uses environment keys.
        **kwargs: Additional params (temperature, response_format, etc.).

    Returns:
        The full LiteLLM response as a dict.
    """
    if api_key is not None:
        kwargs["api_key"] = api_key
    response = completion(
        model=model,
        messages=messages,
        **kwargs,
    )
    return response  # type: ignore


@llm_circuit_breaker
def _call_primary(
    messages: list[dict[str, str]],
    **kwargs: Any,
) -> dict[str, Any]:
    """Call primary LLM with circuit breaker protection.

    On a BYOK run, an auth rejection of the user's key is converted to
    UserApiKeyInvalidError, which the breaker is configured to exclude
    from failure counting. On house keys, auth errors count normally: a
    rejected house key is a real deployment problem worth tripping on.
    """
    creds = current_credentials()
    try:
        return _call_llm(settings.llm_primary_model, messages, api_key=creds.openai_key, **kwargs)
    except _AUTH_ERRORS as exc:
        if creds.using_own_keys:
            raise UserApiKeyInvalidError(
                "Your OpenAI API key was rejected by the provider. "
                "Check the key in Settings and try again."
            ) from exc
        raise


def _call_fallback(
    messages: list[dict[str, str]],
    **kwargs: Any,
) -> dict[str, Any]:
    """Call fallback LLM when the primary path has failed.

    On house keys this is the house Gemini key from the environment. On
    a BYOK run it is the user's own Gemini key; this function must not
    be called on a BYOK run without one (the caller enforces that a
    user run never falls back to house keys).
    """
    creds = current_credentials()
    logger.warning(
        "Primary LLM unavailable, using fallback: %s (byok=%s)",
        settings.llm_fallback_model,
        creds.using_own_keys,
    )
    try:
        return _call_llm(settings.llm_fallback_model, messages, api_key=creds.gemini_key, **kwargs)
    except _AUTH_ERRORS as exc:
        if creds.using_own_keys:
            raise UserApiKeyInvalidError(
                "Your Gemini API key was rejected by the provider. "
                "Check the key in Settings and try again."
            ) from exc
        raise


def _complete(
    messages: list[dict[str, str]],
    **kwargs: Any,
) -> str:
    """Run a completion with circuit-breaker fallback, returning raw content.

    House-key runs: primary, then house fallback, as before. BYOK runs:
    the user's primary key, then the user's own Gemini key if saved;
    never house keys. An auth-rejected user key fails fast instead of
    falling back, so the user gets an actionable error rather than a
    silently degraded run on someone else's credentials.

    Raises:
        UserApiKeyInvalidError: A user-supplied key was rejected.
        LLMUnavailableError: If every permitted provider path failed.
    """
    creds = current_credentials()

    try:
        response = _call_primary(messages, **kwargs)
    except UserApiKeyInvalidError:
        raise
    except (pybreaker.CircuitBreakerError, Exception) as exc:
        if isinstance(exc, pybreaker.CircuitBreakerError):
            logger.warning("Primary LLM circuit open")
        else:
            logger.error("Primary LLM failed: %s", exc)

        if creds.using_own_keys and creds.gemini_key is None:
            raise LLMUnavailableError(
                "The primary provider failed and no fallback key is saved. "
                "Add a Gemini API key in Settings to enable fallback."
            ) from exc

        try:
            response = _call_fallback(messages, **kwargs)
        except UserApiKeyInvalidError:
            raise
        except Exception as fallback_exc:
            logger.error("Fallback LLM also failed: %s", fallback_exc)
            raise LLMUnavailableError(
                "Both primary and fallback LLM providers are unavailable."
            ) from fallback_exc

    return response.choices[0].message.content  # type: ignore


def _fix_mojibake_deep(value: Any) -> Any:
    """Recursively repair mojibake in every string within a parsed structure.

    Applied to parsed JSON (dicts, lists, scalars) *after* ``json.loads`` so
    repairing text can never corrupt JSON syntax. ftfy straightens curly
    quotes, and straightening a curly quote inside a raw JSON string would
    turn it into an unescaped ``"`` and break parsing, so cleaning must happen
    post-parse. Non-string scalars pass through untouched.
    """
    if isinstance(value, str):
        return fix_mojibake(value)
    if isinstance(value, dict):
        return {key: _fix_mojibake_deep(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_fix_mojibake_deep(item) for item in value]
    return value


def call_llm(
    messages: list[dict[str, str]],
    **kwargs: Any,
) -> str:
    """Call the LLM and return the assistant's text, mojibake-repaired.

    Tries the primary model first, automatically routing to the permitted
    fallback (see _complete for BYOK rules). The returned text is passed
    through ``fix_mojibake`` so encoding damage the model may emit (for
    example a curly apostrophe surfacing as ``â€™``) never reaches the
    database.

    Args:
        messages: Chat messages in OpenAI format.
        **kwargs: Additional params (temperature, response_format, etc.).

    Returns:
        The assistant's response text, cleaned.

    Raises:
        UserApiKeyInvalidError: A user-supplied key was rejected.
        LLMUnavailableError: If every permitted provider path failed.
    """
    content = _complete(messages, **kwargs)
    return fix_mojibake(content) if content else content


def call_llm_json(
    messages: list[dict[str, str]],
    **kwargs: Any,
) -> dict[str, Any]:
    """Call the LLM and parse the response as JSON, mojibake-repaired.

    Adds ``response_format={"type": "json_object"}`` to force structured
    output. The raw response is parsed first, then every string value is
    repaired via ``fix_mojibake``. Cleaning happens *after* parsing so it can
    never corrupt the JSON syntax itself.

    Args:
        messages: Chat messages in OpenAI format.
        **kwargs: Additional params (temperature, etc.).

    Returns:
        Parsed JSON dict with all string values mojibake-repaired.

    Raises:
        json.JSONDecodeError: If the response isn't valid JSON.
        UserApiKeyInvalidError: A user-supplied key was rejected.
        LLMUnavailableError: If every permitted provider path failed.
    """
    kwargs["response_format"] = {"type": "json_object"}
    raw = _complete(messages, **kwargs)
    parsed = json.loads(raw)
    return _fix_mojibake_deep(parsed)
