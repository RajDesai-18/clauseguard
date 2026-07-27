"""Credential installation for pipeline tasks (BYOK).

Each LLM/embedding-touching task is wrapped with a decorator that
resolves the contract owner's stored API keys and installs them into
the credential context for the duration of the task body. The LLM and
embedding clients read the context transparently, so nothing between
the task and the client needs to know about keys.

The decorator sits UNDER the Celery task decorator, so Celery registers
the wrapped callable and the task name is unchanged (functools.wraps
preserves it; the ten-task registration regression test would catch a
mistake here).

Resolution failures propagate: a contract or clause that cannot be
loaded fails the task through its normal retry/failure handling, and a
DecryptionError (keys encrypted under a rotated APP_SECRET_KEY) must
fail loudly rather than silently running a BYOK user on house keys.
"""

from __future__ import annotations

import functools
import uuid
from collections.abc import Callable
from typing import Any, Literal, TypeVar

from sqlalchemy import select

from app.models.clause import Clause
from app.models.contract import Contract
from app.services.llm_credentials import (
    LlmCredentials,
    credential_context,
    resolve_credentials,
)
from app.tasks._session import get_sync_session

F = TypeVar("F", bound=Callable[..., Any])

Source = Literal["contract_dict", "clause_id"]


def _resolve_for_contract(contract_id: str) -> LlmCredentials:
    """Load the owning user's credentials for a contract id."""
    session = get_sync_session()
    try:
        user_id = session.execute(
            select(Contract.user_id).where(Contract.id == uuid.UUID(contract_id))
        ).scalar_one()
        return resolve_credentials(session, user_id)
    finally:
        session.close()


def _resolve_for_clause(clause_id: str) -> LlmCredentials:
    """Load the owning user's credentials via clause -> contract."""
    session = get_sync_session()
    try:
        user_id = session.execute(
            select(Contract.user_id)
            .join(Clause, Clause.contract_id == Contract.id)
            .where(Clause.id == uuid.UUID(clause_id))
        ).scalar_one()
        return resolve_credentials(session, user_id)
    finally:
        session.close()


def with_llm_credentials(source: Source) -> Callable[[F], F]:
    """Wrap a bound task so its body runs inside the owner's credentials.

    Args:
        source: How to find the owner from the task's first argument.
            "contract_dict": the first arg is a result dict carrying a
            "contract_id" key (classify, finalize).
            "clause_id": the first arg is a clause id string (per-clause
            analysis and redline fan-out tasks).
    """

    def decorator(fn: F) -> F:
        @functools.wraps(fn)
        def wrapper(self: Any, first: Any, *args: Any, **kwargs: Any) -> Any:
            if source == "contract_dict":
                credentials = _resolve_for_contract(first["contract_id"])
            else:
                credentials = _resolve_for_clause(first)
            with credential_context(credentials):
                return fn(self, first, *args, **kwargs)

        return wrapper  # type: ignore[return-value]

    return decorator
