"""Tests for BYOK credential routing, breaker exclusion, and fallback rules."""

from __future__ import annotations

from typing import Any

import pytest
from litellm.exceptions import AuthenticationError

import app.services.embedding as embedding_module
from app.services import llm_client
from app.services.embedding import generate_embedding
from app.services.llm_client import LLMUnavailableError, call_llm, llm_circuit_breaker
from app.services.llm_credentials import (
    LlmCredentials,
    UserApiKeyInvalidError,
    credential_context,
)

USER_OPENAI = "sk-user-openai-key"
USER_GEMINI = "user-gemini-key"


def _auth_error() -> AuthenticationError:
    return AuthenticationError(message="bad key", llm_provider="openai", model="gpt-5.1")


class _FakeResponse:
    def __init__(self, text: str = "ok") -> None:
        message = type("M", (), {"content": text})()
        self.choices = [type("C", (), {"message": message})()]


@pytest.fixture(autouse=True)
def reset_breaker():
    """Each test starts and ends with a closed, zeroed breaker."""
    llm_circuit_breaker.close()
    yield
    llm_circuit_breaker.close()


@pytest.fixture
def capture_completion(monkeypatch: pytest.MonkeyPatch):
    """Replace litellm completion with a scriptable fake.

    Returns a dict with 'calls' (captured kwargs per call) and a
    'script' list of results; an Exception instance in the script is
    raised, anything else is returned as a response.
    """
    state: dict[str, Any] = {"calls": [], "script": []}

    def fake_completion(**kwargs: Any) -> _FakeResponse:
        state["calls"].append(kwargs)
        if state["script"]:
            step = state["script"].pop(0)
            if isinstance(step, Exception):
                raise step
            return step
        return _FakeResponse()

    monkeypatch.setattr(llm_client, "completion", fake_completion)
    return state


class TestKeyRouting:
    def test_house_run_sends_no_api_key(self, capture_completion) -> None:
        call_llm([{"role": "user", "content": "hi"}])
        assert "api_key" not in capture_completion["calls"][0]

    def test_byok_run_sends_user_key(self, capture_completion) -> None:
        with credential_context(LlmCredentials(openai_key=USER_OPENAI)):
            call_llm([{"role": "user", "content": "hi"}])
        assert capture_completion["calls"][0]["api_key"] == USER_OPENAI


class TestAuthFailFast:
    def test_user_auth_error_fails_fast_without_fallback(self, capture_completion) -> None:
        capture_completion["script"] = [_auth_error()]
        with (
            credential_context(LlmCredentials(openai_key=USER_OPENAI, gemini_key=USER_GEMINI)),
            pytest.raises(UserApiKeyInvalidError),
        ):
            call_llm([{"role": "user", "content": "hi"}])
        # No fallback attempt: a rejected key is not a provider outage.
        assert len(capture_completion["calls"]) == 1

    def test_user_auth_error_does_not_count_toward_breaker(self, capture_completion) -> None:
        capture_completion["script"] = [_auth_error()]
        with (
            credential_context(LlmCredentials(openai_key=USER_OPENAI)),
            pytest.raises(UserApiKeyInvalidError),
        ):
            call_llm([{"role": "user", "content": "hi"}])
        assert llm_circuit_breaker.fail_counter == 0

    def test_house_auth_error_counts_toward_breaker(self, capture_completion) -> None:
        # House key rejected on primary AND fallback: a real deployment
        # problem, so it must register as a breaker failure.
        capture_completion["script"] = [_auth_error(), _auth_error()]
        with (
            pytest.raises(LLMUnavailableError),
        ):
            call_llm([{"role": "user", "content": "hi"}])
        assert llm_circuit_breaker.fail_counter == 1


class TestByokFallbackRules:
    def test_primary_failure_with_user_gemini_falls_back_on_their_key(
        self, capture_completion
    ) -> None:
        capture_completion["script"] = [RuntimeError("provider 500")]
        with credential_context(LlmCredentials(openai_key=USER_OPENAI, gemini_key=USER_GEMINI)):
            result = call_llm([{"role": "user", "content": "hi"}])
        assert result == "ok"
        assert len(capture_completion["calls"]) == 2
        assert capture_completion["calls"][1]["api_key"] == USER_GEMINI

    def test_primary_failure_without_user_gemini_never_touches_house_keys(
        self, capture_completion
    ) -> None:
        capture_completion["script"] = [RuntimeError("provider 500")]
        with (
            credential_context(LlmCredentials(openai_key=USER_OPENAI)),
            pytest.raises(LLMUnavailableError),
        ):
            call_llm([{"role": "user", "content": "hi"}])
        assert len(capture_completion["calls"]) == 1


class TestEmbeddingKeyRouting:
    class _FakeEmbeddings:
        def __init__(self, outer: dict[str, Any]) -> None:
            self._outer = outer

        def create(self, model: str, input: list[str]):  # noqa: A002
            if self._outer.get("raise_auth"):
                import openai

                raise openai.AuthenticationError(
                    message="bad key",
                    response=__import__("httpx").Response(
                        401, request=__import__("httpx").Request("POST", "http://t")
                    ),
                    body=None,
                )
            item = type("Item", (), {"index": 0, "embedding": [0.0] * 3})()
            return type("Resp", (), {"data": [item]})()

    @pytest.fixture
    def capture_openai(self, monkeypatch: pytest.MonkeyPatch):
        state: dict[str, Any] = {"api_keys": [], "raise_auth": False}
        outer_self = self

        class FakeOpenAI:
            def __init__(self, api_key: str) -> None:
                state["api_keys"].append(api_key)
                self.embeddings = outer_self._FakeEmbeddings(state)

        monkeypatch.setattr(embedding_module, "OpenAI", FakeOpenAI)
        monkeypatch.setattr(embedding_module, "_client", None)
        return state

    def test_byok_embedding_uses_user_key(self, capture_openai) -> None:
        with credential_context(LlmCredentials(openai_key=USER_OPENAI)):
            generate_embedding("clause text")
        assert capture_openai["api_keys"] == [USER_OPENAI]

    def test_user_auth_error_raises_invalid_key(self, capture_openai) -> None:
        capture_openai["raise_auth"] = True
        with (
            credential_context(LlmCredentials(openai_key=USER_OPENAI)),
            pytest.raises(UserApiKeyInvalidError),
        ):
            generate_embedding("clause text")
