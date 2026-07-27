"""User API key management (BYOK).

Save, list, and remove the current user's provider API keys. Keys are
encrypted at rest (AES-GCM, see app.core.crypto) and are never returned
to the client after saving; responses carry only the provider, a short
hint (last 4 characters), and timestamps.

Saving a key performs a live validation call against the provider, so
users learn about a bad key immediately rather than via a failed
pipeline run later.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.deps import CurrentUser, DBSession
from app.core.crypto import encrypt_api_key, key_hint
from app.models.user_api_key import UserApiKey
from app.services.key_validation import KeyValidationUnavailableError, validate_api_key

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/account/api-keys", tags=["account"])

Provider = Literal["openai", "gemini"]


class ApiKeyInfo(BaseModel):
    """Masked view of a stored key. Never contains the key itself."""

    provider: str
    key_hint: str
    created_at: datetime
    updated_at: datetime


class SetApiKeyRequest(BaseModel):
    """Request body for saving a key."""

    api_key: str = Field(min_length=8, max_length=512)


@router.get("", response_model=list[ApiKeyInfo])
async def list_api_keys(db: DBSession, current_user: CurrentUser) -> list[ApiKeyInfo]:
    """List the current user's stored keys, masked."""
    result = await db.execute(
        select(UserApiKey)
        .where(UserApiKey.user_id == current_user.id)
        .order_by(UserApiKey.provider)
    )
    return [
        ApiKeyInfo(
            provider=row.provider,
            key_hint=row.key_hint,
            created_at=row.created_at,
            updated_at=row.updated_at,
        )
        for row in result.scalars().all()
    ]


@router.put("/{provider}", response_model=ApiKeyInfo)
async def set_api_key(
    provider: Provider,
    payload: SetApiKeyRequest,
    db: DBSession,
    current_user: CurrentUser,
) -> ApiKeyInfo:
    """Validate and save (upsert) a provider key for the current user.

    The key is checked against the provider before anything is stored.
    A rejected key returns 422; an unreachable provider returns 502 and
    nothing is saved either way.

    Args:
        provider: Which provider this key belongs to.
        payload: The plaintext key as entered by the user.
        db: Async database session.
        current_user: The authenticated owner of the key.

    Returns:
        The masked info for the saved key.

    Raises:
        HTTPException: 422 if the provider rejects the key; 502 if the
            provider cannot be reached to verify it.
    """
    plaintext = payload.api_key.strip()
    provider_label = {"openai": "OpenAI", "gemini": "Gemini"}[provider]

    try:
        is_valid = await validate_api_key(provider, plaintext)
    except KeyValidationUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not reach {provider_label} to verify the key. Please try again.",
        ) from exc

    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{provider_label} rejected this API key. Check the key and try again.",
        )

    result = await db.execute(
        select(UserApiKey).where(
            UserApiKey.user_id == current_user.id,
            UserApiKey.provider == provider,
        )
    )
    existing = result.scalar_one_or_none()

    if existing is None:
        existing = UserApiKey(
            user_id=current_user.id,
            provider=provider,
            encrypted_key=encrypt_api_key(plaintext),
            key_hint=key_hint(plaintext),
        )
        db.add(existing)
    else:
        existing.encrypted_key = encrypt_api_key(plaintext)
        existing.key_hint = key_hint(plaintext)

    await db.commit()
    await db.refresh(existing)

    logger.info("User %s saved %s API key", current_user.id, provider)
    return ApiKeyInfo(
        provider=existing.provider,
        key_hint=existing.key_hint,
        created_at=existing.created_at,
        updated_at=existing.updated_at,
    )


@router.delete("/{provider}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_api_key(
    provider: Provider,
    db: DBSession,
    current_user: CurrentUser,
) -> Response:  # type: ignore
    """Remove the current user's stored key for a provider.

    Idempotent: deleting a key that does not exist returns 204, so the
    frontend can treat "removed" and "was never there" identically.
    """
    result = await db.execute(
        select(UserApiKey).where(
            UserApiKey.user_id == current_user.id,
            UserApiKey.provider == provider,
        )
    )
    existing = result.scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
        await db.commit()
        logger.info("User %s removed %s API key", current_user.id, provider)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
