"""Free-trial gating for pipeline dispatch (BYOK).

A pipeline run is allowed when the user has their own OpenAI key saved,
or when they still have free analyses left on the house keys. The trial
counter is consumed with an atomic conditional UPDATE, so two
simultaneous uploads cannot both squeeze through the last free slot.

The trial is consumed at dispatch, not at completion: a run that later
fails or degrades still counted. That is a deliberate v1 simplification;
refund-on-failure would need failure-path bookkeeping across the saga.
"""

from __future__ import annotations

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.user_api_key import UserApiKey


class TrialExhaustedError(Exception):
    """The user has no own key and no free analyses remaining."""


async def user_has_own_openai_key(db: AsyncSession, user_id: str) -> bool:
    """True when the user has an OpenAI key stored (BYOK run, no trial cost)."""
    result = await db.execute(
        select(UserApiKey.id).where(
            UserApiKey.user_id == user_id,
            UserApiKey.provider == "openai",
        )
    )
    return result.scalar_one_or_none() is not None


async def consume_trial_or_raise(db: AsyncSession, user_id: str) -> int:
    """Atomically consume one free analysis, or raise if none remain.

    The conditional UPDATE both checks and increments in one statement,
    so concurrent dispatches serialize on the row and cannot overshoot
    the limit. Does NOT commit; the caller owns the transaction so the
    increment lands together with the contract row it pays for.

    Args:
        db: Async session (caller commits).
        user_id: The dispatching user.

    Returns:
        The number of free analyses used after this one.

    Raises:
        TrialExhaustedError: No free analyses remain.
    """
    result = await db.execute(
        text(
            'UPDATE "user" SET trial_analyses_used = trial_analyses_used + 1 '
            "WHERE id = :user_id AND trial_analyses_used < :limit "
            "RETURNING trial_analyses_used"
        ),
        {"user_id": user_id, "limit": settings.trial_free_analyses},
    )
    used = result.scalar_one_or_none()
    if used is None:
        raise TrialExhaustedError(user_id)
    return used
