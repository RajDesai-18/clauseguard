"""Integration tests for the BYOK key management endpoints.

All tests are db-marked: user_api_keys.user_id carries a real FK to the
user table, so the test user must exist as a row, not just in memory.

Persistence happens INSIDE each test body (via the `persisted` context
manager), never in an async fixture: async fixtures run on the
session-scoped loop while test bodies run on function-scoped loops, and
the DB engine singleton binds to whichever loop first touches it.
Creating the engine from a fixture therefore poisons every DB call the
test makes afterward. See the test_user fixture docstring in conftest.

Provider validation calls are monkeypatched; no network is touched.
"""

from __future__ import annotations

from contextlib import asynccontextmanager

import pytest
from sqlalchemy import delete, select

from app.core.crypto import decrypt_api_key
from app.core.database import get_session_factory
from app.models.user import User
from app.models.user_api_key import UserApiKey
from app.services.key_validation import KeyValidationUnavailableError

pytestmark = pytest.mark.db

VALID_KEY = "sk-proj-valid-key-abc123XYZ9"


@asynccontextmanager
async def persisted(user: User):
    """Insert the test user row for the duration of the block.

    Deletes any stale row with the same email first (self-heals runs
    that died before cleanup), and removes the row afterward; the FK
    cascade sweeps any user_api_keys rows the test created.
    """
    factory = get_session_factory()
    async with factory() as session:
        await session.execute(delete(User).where(User.email == user.email))
        session.add(
            User(
                id=user.id,
                name=user.name,
                email=user.email,
                email_verified=user.email_verified,
                image=user.image,
                plan=user.plan,
                created_at=user.created_at,
                updated_at=user.updated_at,
            )
        )
        await session.commit()

    try:
        yield user
    finally:
        async with factory() as session:
            await session.execute(delete(User).where(User.id == user.id))
            await session.commit()


@pytest.fixture
def accept_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    """Provider accepts any key."""

    async def _valid(provider: str, api_key: str) -> bool:
        return True

    monkeypatch.setattr("app.api.api_keys.validate_api_key", _valid)


@pytest.fixture
def reject_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    """Provider rejects every key as unauthorized."""

    async def _invalid(provider: str, api_key: str) -> bool:
        return False

    monkeypatch.setattr("app.api.api_keys.validate_api_key", _invalid)


@pytest.fixture
def provider_down(monkeypatch: pytest.MonkeyPatch) -> None:
    """Provider is unreachable."""

    async def _down(provider: str, api_key: str) -> bool:
        raise KeyValidationUnavailableError(provider)

    monkeypatch.setattr("app.api.api_keys.validate_api_key", _down)


async def _stored_key_row(user_id: str, provider: str) -> UserApiKey | None:
    factory = get_session_factory()
    async with factory() as session:
        result = await session.execute(
            select(UserApiKey).where(
                UserApiKey.user_id == user_id, UserApiKey.provider == provider
            )
        )
        return result.scalar_one_or_none()


class TestSetApiKey:
    async def test_valid_key_saved_encrypted(
        self, authenticated_client, test_user, accept_keys
    ) -> None:
        async with persisted(test_user):
            response = await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": VALID_KEY}
            )
            assert response.status_code == 200
            body = response.json()
            assert body["provider"] == "openai"
            assert body["key_hint"] == VALID_KEY[-4:]
            assert VALID_KEY not in response.text

            row = await _stored_key_row(test_user.id, "openai")
            assert row is not None
            assert row.encrypted_key != VALID_KEY
            assert decrypt_api_key(row.encrypted_key) == VALID_KEY

    async def test_rejected_key_returns_422_and_stores_nothing(
        self, authenticated_client, test_user, reject_keys
    ) -> None:
        async with persisted(test_user):
            response = await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": "sk-bad-key-0000"}
            )
            assert response.status_code == 422
            assert await _stored_key_row(test_user.id, "openai") is None

    async def test_provider_down_returns_502_and_stores_nothing(
        self, authenticated_client, test_user, provider_down
    ) -> None:
        async with persisted(test_user):
            response = await authenticated_client.put(
                "/api/v1/account/api-keys/gemini", json={"api_key": VALID_KEY}
            )
            assert response.status_code == 502
            assert await _stored_key_row(test_user.id, "gemini") is None

    async def test_upsert_replaces_existing_key(
        self, authenticated_client, test_user, accept_keys
    ) -> None:
        first = "sk-proj-first-key-AAAA1111"
        second = "sk-proj-second-key-BBBB2222"
        async with persisted(test_user):
            await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": first}
            )
            response = await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": second}
            )
            assert response.status_code == 200
            assert response.json()["key_hint"] == second[-4:]

            row = await _stored_key_row(test_user.id, "openai")
            assert row is not None
            assert decrypt_api_key(row.encrypted_key) == second

    async def test_unknown_provider_rejected_by_path_validation(
        self, authenticated_client, test_user, accept_keys
    ) -> None:
        async with persisted(test_user):
            response = await authenticated_client.put(
                "/api/v1/account/api-keys/anthropic", json={"api_key": VALID_KEY}
            )
            assert response.status_code == 422


class TestListApiKeys:
    async def test_list_is_masked(self, authenticated_client, test_user, accept_keys) -> None:
        async with persisted(test_user):
            await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": VALID_KEY}
            )
            response = await authenticated_client.get("/api/v1/account/api-keys")
            assert response.status_code == 200
            body = response.json()
            assert len(body) == 1
            assert body[0]["provider"] == "openai"
            assert body[0]["key_hint"] == VALID_KEY[-4:]
            assert VALID_KEY not in response.text

    async def test_empty_list_for_user_with_no_keys(self, authenticated_client, test_user) -> None:
        async with persisted(test_user):
            response = await authenticated_client.get("/api/v1/account/api-keys")
            assert response.status_code == 200
            assert response.json() == []


class TestDeleteApiKey:
    async def test_delete_removes_row(self, authenticated_client, test_user, accept_keys) -> None:
        async with persisted(test_user):
            await authenticated_client.put(
                "/api/v1/account/api-keys/openai", json={"api_key": VALID_KEY}
            )
            response = await authenticated_client.delete("/api/v1/account/api-keys/openai")
            assert response.status_code == 204
            assert await _stored_key_row(test_user.id, "openai") is None

    async def test_delete_missing_key_is_idempotent(self, authenticated_client, test_user) -> None:
        async with persisted(test_user):
            response = await authenticated_client.delete("/api/v1/account/api-keys/gemini")
            assert response.status_code == 204
