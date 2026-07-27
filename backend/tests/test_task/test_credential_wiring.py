"""Tests for pipeline credential installation (BYOK)."""

from __future__ import annotations

from typing import Any

import pytest

from app.services.llm_credentials import LlmCredentials, current_credentials
from app.tasks import _credentials as wiring
from app.tasks._credentials import with_llm_credentials

USER_CREDS = LlmCredentials(openai_key="sk-user-abc", gemini_key="g-user-def")


@pytest.fixture
def observed() -> dict[str, Any]:
    return {}


@pytest.fixture
def fake_resolvers(monkeypatch: pytest.MonkeyPatch, observed: dict[str, Any]):
    def fake_contract(contract_id: str) -> LlmCredentials:
        observed["resolved_from"] = ("contract", contract_id)
        return USER_CREDS

    def fake_clause(clause_id: str) -> LlmCredentials:
        observed["resolved_from"] = ("clause", clause_id)
        return USER_CREDS

    monkeypatch.setattr(wiring, "_resolve_for_contract", fake_contract)
    monkeypatch.setattr(wiring, "_resolve_for_clause", fake_clause)


class TestWithLlmCredentials:
    def test_contract_dict_source_installs_context_during_body(
        self, fake_resolvers, observed
    ) -> None:
        @with_llm_credentials("contract_dict")
        def task_body(self: Any, result: dict) -> str:
            observed["in_body"] = current_credentials()
            return "done"

        assert task_body(object(), {"contract_id": "c-123"}) == "done"
        assert observed["resolved_from"] == ("contract", "c-123")
        assert observed["in_body"] == USER_CREDS
        # Context must not leak past the task body.
        assert current_credentials() == LlmCredentials()

    def test_clause_id_source_installs_context_during_body(self, fake_resolvers, observed) -> None:
        @with_llm_credentials("clause_id")
        def task_body(self: Any, clause_id: str) -> str:
            observed["in_body"] = current_credentials()
            return "done"

        assert task_body(object(), "cl-456") == "done"
        assert observed["resolved_from"] == ("clause", "cl-456")
        assert observed["in_body"] == USER_CREDS

    def test_context_resets_even_when_body_raises(self, fake_resolvers, observed) -> None:
        @with_llm_credentials("contract_dict")
        def task_body(self: Any, result: dict) -> None:
            raise RuntimeError("boom")

        with pytest.raises(RuntimeError):
            task_body(object(), {"contract_id": "c-789"})
        assert current_credentials() == LlmCredentials()

    def test_task_name_preserved_for_celery_registration(self) -> None:
        @with_llm_credentials("contract_dict")
        def finalize_contract_task(self: Any, result: dict) -> None: ...

        assert finalize_contract_task.__name__ == "finalize_contract_task"
