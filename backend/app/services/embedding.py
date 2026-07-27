"""Embedding generation via OpenAI text-embedding-3-small.

BYOK-aware: when a credential context is active (set by the pipeline
tasks), embeddings run on the user's OpenAI key with a per-call client.
House runs keep the lazily-initialized singleton. An auth rejection of
a user key raises UserApiKeyInvalidError so the pipeline fails fast
with an actionable message instead of degrading.
"""

from __future__ import annotations

import logging

from openai import AuthenticationError, OpenAI, PermissionDeniedError

from app.core.config import settings
from app.services.llm_credentials import (
    UserApiKeyInvalidError,
    current_credentials,
)

logger = logging.getLogger(__name__)

# Lazy-initialized client for house-key runs only. User-key runs build
# a per-call client: worker processes serve many users, and caching a
# client keyed to one user's credentials would leak across runs.
_client: OpenAI | None = None

EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMENSION = 1536


def _get_client() -> OpenAI:
    """Client for the current run: user-keyed per call, or house singleton."""
    creds = current_credentials()
    if creds.using_own_keys:
        return OpenAI(api_key=creds.openai_key)

    global _client  # noqa: PLW0603
    if _client is None:
        _client = OpenAI(api_key=settings.openai_api_key)
    return _client


def _embed(texts: list[str]) -> list[list[float]]:
    """Run one embeddings call, translating user-key auth rejections."""
    client = _get_client()
    try:
        response = client.embeddings.create(model=EMBEDDING_MODEL, input=texts)
    except (AuthenticationError, PermissionDeniedError) as exc:
        if current_credentials().using_own_keys:
            raise UserApiKeyInvalidError(
                "Your OpenAI API key was rejected while generating embeddings. "
                "Check the key in Settings and try again."
            ) from exc
        raise
    sorted_data = sorted(response.data, key=lambda item: item.index)
    return [item.embedding for item in sorted_data]


def generate_embedding(text: str) -> list[float]:
    """Generate an embedding vector for the given text.

    Args:
        text: The text to embed.

    Returns:
        A list of floats representing the embedding vector (1536 dimensions).

    Raises:
        UserApiKeyInvalidError: A user-supplied key was rejected.
        Exception: If the OpenAI API call fails.
    """
    return _embed([text])[0]


def generate_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Generate embeddings for multiple texts in a single API call.

    OpenAI supports batching up to ~8000 tokens per request.
    For longer lists, this function chunks into batches of 50.

    Args:
        texts: List of texts to embed.

    Returns:
        List of embedding vectors in the same order as input texts.

    Raises:
        UserApiKeyInvalidError: A user-supplied key was rejected.
        Exception: If the OpenAI API call fails.
    """
    if not texts:
        return []

    all_embeddings: list[list[float]] = []
    batch_size = 50

    for i in range(0, len(texts), batch_size):
        all_embeddings.extend(_embed(texts[i : i + batch_size]))

    return all_embeddings
