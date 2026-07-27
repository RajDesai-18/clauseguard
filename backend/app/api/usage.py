"""Account usage: trial state and key presence for the frontend.

One read powering the Upload page's trial meter and the Settings API
keys section. Key *presence* only; hints and timestamps come from the
api-keys endpoints, and plaintext never leaves the server at all.
"""

from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from app.api.deps import CurrentUser, DBSession
from app.core.config import settings
from app.models.user import User
from app.models.user_api_key import UserApiKey

router = APIRouter(prefix="/account", tags=["account"])


class AccountUsage(BaseModel):
    """Trial consumption and BYOK key presence for the current user."""

    trial_analyses_used: int
    trial_analyses_limit: int
    has_openai_key: bool
    has_gemini_key: bool


@router.get("/usage", response_model=AccountUsage)
async def get_account_usage(db: DBSession, current_user: CurrentUser) -> AccountUsage:
    """Return the current user's trial state and stored-key presence.

    The trial counter is read fresh from the database rather than off
    the dependency-loaded user object, so the response always reflects
    increments made earlier in the same session (and stays honest under
    test dependency overrides, which hand back a detached user).
    """
    trial_used = (
        await db.execute(select(User.trial_analyses_used).where(User.id == current_user.id))
    ).scalar_one()

    providers_result = await db.execute(
        select(UserApiKey.provider).where(UserApiKey.user_id == current_user.id)
    )
    providers = {row for row in providers_result.scalars().all()}

    return AccountUsage(
        trial_analyses_used=trial_used,
        trial_analyses_limit=settings.trial_free_analyses,
        has_openai_key="openai" in providers,
        has_gemini_key="gemini" in providers,
    )
