"""User-provided LLM API keys (BYOK).

ClauseGuard-owned table (not Better Auth). Stores each user's provider
API keys encrypted at rest with AES-GCM; plaintext keys exist only in
memory at call time inside the LLM/embedding clients. The API never
returns a stored key to the client, only `key_hint` for masked display.

One row per (user, provider). Deleting a user cascades here, so the
account-deletion purge removes keys automatically.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.user import User


class UserApiKey(Base, UUIDMixin, TimestampMixin):
    """An encrypted provider API key belonging to a user."""

    __tablename__ = "user_api_keys"
    __table_args__ = (
        UniqueConstraint("user_id", "provider", name="uq_user_api_keys_user_provider"),
    )

    # Better Auth string ID, matching Contract.user_id.
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("user.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # "openai" | "gemini". Validated at the API layer.
    provider: Mapped[str] = mapped_column(String(20), nullable=False)

    # Base64-encoded AES-GCM payload (nonce + ciphertext + tag).
    encrypted_key: Mapped[str] = mapped_column(Text, nullable=False)

    # Last 4 characters of the plaintext key, for masked display only.
    key_hint: Mapped[str] = mapped_column(String(16), nullable=False)

    user: Mapped[User] = relationship(back_populates="api_keys")

    def __repr__(self) -> str:
        return f"<UserApiKey user={self.user_id} provider={self.provider}>"
