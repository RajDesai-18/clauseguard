"""Per-user LLM credential context for the pipeline (BYOK).

Celery tasks resolve the contract owner's stored API keys once at task
start and install them into a contextvar; the LLM and embedding clients
read the context transparently, so no per-call key threading is needed
through the services between tasks and clients.

When no context is set (or the user has no keys), clients fall through
to the house keys from settings, gated by the trial counter at dispatch
time (see tasks/pipeline gating).

Rules encoded here and in the clients:
- A user's OpenAI key powers both completions and embeddings.
- A user's Gemini key, if saved, is their fallback. A BYOK user's
  failures NEVER fall back to house keys.
- An auth error on a user key fails fast (UserApiKeyInvalidError) and
  is excluded from the shared circuit breaker's failure count.
"""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.crypto import decrypt_api_key
from app.models.user_api_key import UserApiKey


class UserApiKeyInvalidError(Exception):
    """A user-supplied API key was rejected by its provider.

    Fails the pipeline fast with an actionable message. Excluded from
    circuit-breaker failure counting: one user's revoked key says
    nothing about provider health for everyone else.
    """


@dataclass(frozen=True)
class LlmCredentials:
    """Resolved keys for one pipeline run. None means 'not provided'."""

    openai_key: str | None = None
    gemini_key: str | None = None

    @property
    def using_own_keys(self) -> bool:
        """True when the run is on the user's keys rather than house keys."""
        return self.openai_key is not None


_credentials: ContextVar[LlmCredentials | None] = ContextVar("llm_credentials", default=None)


def current_credentials() -> LlmCredentials:
    """The active credentials, or house-keys sentinel when unset."""
    return _credentials.get() or LlmCredentials()


@contextmanager
def credential_context(credentials: LlmCredentials) -> Iterator[None]:
    """Install credentials for the duration of a task body."""
    token = _credentials.set(credentials)
    try:
        yield
    finally:
        _credentials.reset(token)


def resolve_credentials(session: Session, user_id: str) -> LlmCredentials:
    """Load and decrypt a user's stored keys (sync session, task-side).

    Args:
        session: Sync SQLAlchemy session (Celery task side).
        user_id: The contract owner's id.

    Returns:
        The user's decrypted keys; empty credentials if none stored.
    """
    rows = session.execute(select(UserApiKey).where(UserApiKey.user_id == user_id)).scalars().all()
    by_provider = {row.provider: decrypt_api_key(row.encrypted_key) for row in rows}
    return LlmCredentials(
        openai_key=by_provider.get("openai"),
        gemini_key=by_provider.get("gemini"),
    )
