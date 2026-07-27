"""Tests for provider API key validation."""

import httpx
import pytest

from app.services.key_validation import (
    KeyValidationUnavailableError,
    validate_api_key,
)


def _client_returning(status_code: int) -> httpx.AsyncClient:
    transport = httpx.MockTransport(lambda request: httpx.Response(status_code))
    return httpx.AsyncClient(transport=transport)


@pytest.fixture
def patch_client(monkeypatch: pytest.MonkeyPatch):
    """Patch the validator's HTTP client with a canned response.

    Captures the real AsyncClient before patching: the patch lands on the
    shared httpx module, so the factory must not resolve `httpx.AsyncClient`
    again at call time or it would recurse into itself.
    """
    real_async_client = httpx.AsyncClient

    def _patch(status_code: int | None = None, exc: Exception | None = None) -> None:
        if exc is not None:

            def handler(request: httpx.Request) -> httpx.Response:
                raise exc

        else:
            assert status_code is not None
            code: int = status_code

            def handler(request: httpx.Request) -> httpx.Response:
                return httpx.Response(code)

        def factory(*args: object, **kwargs: object) -> httpx.AsyncClient:
            return real_async_client(transport=httpx.MockTransport(handler))

        monkeypatch.setattr("app.services.key_validation.httpx.AsyncClient", factory)

    return _patch


class TestValidateApiKey:
    @pytest.mark.parametrize("provider", ["openai", "gemini"])
    async def test_200_means_valid(self, patch_client, provider: str) -> None:
        patch_client(status_code=200)
        assert await validate_api_key(provider, "sk-good") is True

    @pytest.mark.parametrize("code", [401, 403])
    async def test_auth_errors_mean_invalid(self, patch_client, code: int) -> None:
        patch_client(status_code=code)
        assert await validate_api_key("openai", "sk-bad") is False

    async def test_server_error_raises_unavailable(self, patch_client) -> None:
        patch_client(status_code=500)
        with pytest.raises(KeyValidationUnavailableError):
            await validate_api_key("openai", "sk-any")

    async def test_network_failure_raises_unavailable(self, patch_client) -> None:
        patch_client(exc=httpx.ConnectError("boom"))
        with pytest.raises(KeyValidationUnavailableError):
            await validate_api_key("gemini", "sk-any")

    async def test_unknown_provider_rejected(self) -> None:
        with pytest.raises(ValueError):
            await validate_api_key("anthropic", "sk-any")
