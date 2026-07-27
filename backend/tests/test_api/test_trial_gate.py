"""Tests for the BYOK/free-trial dispatch gate."""

from __future__ import annotations

import io

import pytest
from sqlalchemy import select

from app.core.config import settings
from app.core.database import get_session_factory
from app.models.user import User
from tests.test_api.test_api_keys import persisted  # reuse the context manager

pytestmark = pytest.mark.db

PDF_MAGIC = b"%PDF-1.4 fake"


@pytest.fixture(autouse=True)
def no_pipeline(monkeypatch: pytest.MonkeyPatch) -> None:
    """Never dispatch real Celery work from these tests."""
    monkeypatch.setattr("app.tasks.pipeline.run_pipeline", lambda contract_id: None)


@pytest.fixture(autouse=True)
def no_storage(monkeypatch: pytest.MonkeyPatch) -> None:
    """Never touch MinIO from these tests."""
    monkeypatch.setattr("app.api.contracts.upload_file", lambda **kwargs: None)
    monkeypatch.setattr("app.api.contracts.delete_file", lambda key: None)


def _pdf(name: str, content: bytes) -> dict:
    return {"file": (name, io.BytesIO(content), "application/pdf")}


async def _trial_used(user_id: str) -> int:
    factory = get_session_factory()
    async with factory() as session:
        result = await session.execute(select(User.trial_analyses_used).where(User.id == user_id))
        return result.scalar_one()


class TestTrialGate:
    async def test_uploads_consume_trial_then_402(self, authenticated_client, test_user) -> None:
        async with persisted(test_user):
            for n in range(settings.trial_free_analyses):
                response = await authenticated_client.post(
                    "/api/v1/contracts/upload",
                    files=_pdf(f"c{n}.pdf", PDF_MAGIC + bytes([n])),
                )
                assert response.status_code == 202, response.text

            assert await _trial_used(test_user.id) == settings.trial_free_analyses

            blocked = await authenticated_client.post(
                "/api/v1/contracts/upload",
                files=_pdf("blocked.pdf", PDF_MAGIC + b"zz"),
            )
            assert blocked.status_code == 402
            assert "OpenAI API key" in blocked.text

    async def test_duplicate_upload_does_not_consume_trial(
        self, authenticated_client, test_user
    ) -> None:
        async with persisted(test_user):
            content = PDF_MAGIC + b"same"
            first = await authenticated_client.post(
                "/api/v1/contracts/upload", files=_pdf("a.pdf", content)
            )
            assert first.status_code == 202
            again = await authenticated_client.post(
                "/api/v1/contracts/upload", files=_pdf("a.pdf", content)
            )
            assert again.status_code == 202
            assert await _trial_used(test_user.id) == 1

    async def test_own_openai_key_bypasses_trial(
        self, authenticated_client, test_user, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        async def _valid(provider: str, api_key: str) -> bool:
            return True

        monkeypatch.setattr("app.api.api_keys.validate_api_key", _valid)

        async with persisted(test_user):
            saved = await authenticated_client.put(
                "/api/v1/account/api-keys/openai",
                json={"api_key": "sk-proj-own-key-XYZ12345"},
            )
            assert saved.status_code == 200

            for n in range(settings.trial_free_analyses + 2):
                response = await authenticated_client.post(
                    "/api/v1/contracts/upload",
                    files=_pdf(f"byok{n}.pdf", PDF_MAGIC + bytes([100 + n])),
                )
                assert response.status_code == 202, response.text

            assert await _trial_used(test_user.id) == 0


class TestAccountUsage:
    async def test_usage_reflects_trial_and_keys(
        self, authenticated_client, test_user, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        async def _valid(provider: str, api_key: str) -> bool:
            return True

        monkeypatch.setattr("app.api.api_keys.validate_api_key", _valid)

        async with persisted(test_user):
            before = await authenticated_client.get("/api/v1/account/usage")
            assert before.status_code == 200
            assert before.json() == {
                "trial_analyses_used": 0,
                "trial_analyses_limit": settings.trial_free_analyses,
                "has_openai_key": False,
                "has_gemini_key": False,
            }

            await authenticated_client.post(
                "/api/v1/contracts/upload", files=_pdf("u.pdf", PDF_MAGIC + b"u")
            )
            await authenticated_client.put(
                "/api/v1/account/api-keys/gemini",
                json={"api_key": "gm-key-ABCD1234"},
            )

            after = (await authenticated_client.get("/api/v1/account/usage")).json()
            assert after["trial_analyses_used"] == 1
            assert after["has_gemini_key"] is True
            assert after["has_openai_key"] is False
