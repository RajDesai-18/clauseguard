"""Live validation of user-provided LLM API keys.

Called once when a user saves a key, so a typo'd or revoked key fails
at save time with a clear message instead of twenty seconds later as a
mid-pipeline failure.

Each check is the cheapest authenticated read the provider offers (a
models list). The key is sent in a header, never in a URL, so it cannot
leak into proxy or access logs. Nothing here logs the key.
"""

from __future__ import annotations

import logging

import httpx

logger = logging.getLogger(__name__)

_TIMEOUT_SECONDS = 8.0

_VALIDATION_ENDPOINTS: dict[str, dict[str, str]] = {
    "openai": {
        "url": "https://api.openai.com/v1/models",
        "header": "Authorization",
        "prefix": "Bearer ",
    },
    "gemini": {
        "url": "https://generativelanguage.googleapis.com/v1beta/models",
        "header": "x-goog-api-key",
        "prefix": "",
    },
}


class KeyValidationUnavailableError(Exception):
    """The provider could not be reached to verify the key."""


async def validate_api_key(provider: str, api_key: str) -> bool:
    """Check a key against its provider with a minimal authenticated call.

    Args:
        provider: "openai" or "gemini".
        api_key: The plaintext key to verify.

    Returns:
        True if the provider accepted the key, False if it rejected it
        as unauthorized.

    Raises:
        KeyValidationUnavailableError: On network failure, timeout, or an
            unexpected provider response, so callers can distinguish
            "bad key" from "couldn't check".
        ValueError: If the provider is not supported.
    """
    endpoint = _VALIDATION_ENDPOINTS.get(provider)
    if endpoint is None:
        raise ValueError(f"Unsupported provider: {provider}")

    headers = {endpoint["header"]: f"{endpoint['prefix']}{api_key}"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT_SECONDS) as client:
            response = await client.get(endpoint["url"], headers=headers)
    except httpx.HTTPError as exc:
        logger.warning("Key validation call to %s failed: %s", provider, type(exc).__name__)
        raise KeyValidationUnavailableError(provider) from exc

    if response.status_code == 200:
        return True
    if response.status_code in (401, 403):
        return False

    logger.warning("Unexpected status %d validating %s key", response.status_code, provider)
    raise KeyValidationUnavailableError(provider)
