"""Symmetric encryption for user API keys (BYOK).

AES-256-GCM with a key derived from APP_SECRET_KEY via HKDF-SHA256.
GCM gives us authenticated encryption: tampered or corrupted ciphertext
fails loudly at decrypt time instead of yielding garbage plaintext.

Storage format (base64-encoded): nonce (12 bytes) || ciphertext+tag.
A fresh random nonce per encryption is mandatory for GCM; reusing one
would be catastrophic, so the nonce is generated here and never passed
in by callers.

The derived key is deterministic for a given APP_SECRET_KEY, so rotating
that secret invalidates every stored key. That is an accepted trade-off
for v1 (users just re-enter their keys) and is called out in DEPLOY.md.
"""

from __future__ import annotations

import base64
import os
from functools import lru_cache

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.core.config import settings

_NONCE_BYTES = 12
_KEY_BYTES = 32
_HKDF_INFO = b"clauseguard.user-api-key.v1"


class DecryptionError(Exception):
    """Raised when ciphertext cannot be authenticated or decoded."""


@lru_cache(maxsize=1)
def _derive_key() -> bytes:
    """Derive the AES key from the app secret. Cached for process lifetime."""
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=_KEY_BYTES,
        salt=None,
        info=_HKDF_INFO,
    )
    return hkdf.derive(settings.app_secret_key.encode("utf-8"))


def encrypt_api_key(plaintext: str) -> str:
    """Encrypt a plaintext API key for storage.

    Args:
        plaintext: The user's API key as entered.

    Returns:
        Base64 string of nonce || ciphertext+tag, safe for a Text column.
    """
    nonce = os.urandom(_NONCE_BYTES)
    ciphertext = AESGCM(_derive_key()).encrypt(nonce, plaintext.encode("utf-8"), None)
    return base64.b64encode(nonce + ciphertext).decode("ascii")


def decrypt_api_key(encrypted: str) -> str:
    """Decrypt a stored API key.

    Args:
        encrypted: The base64 payload produced by encrypt_api_key.

    Returns:
        The plaintext API key.

    Raises:
        DecryptionError: If the payload is malformed, was tampered with,
            or was encrypted under a different APP_SECRET_KEY.
    """
    try:
        raw = base64.b64decode(encrypted.encode("ascii"), validate=True)
    except Exception as exc:
        raise DecryptionError("Malformed encrypted payload") from exc

    if len(raw) <= _NONCE_BYTES:
        raise DecryptionError("Encrypted payload too short")

    nonce, ciphertext = raw[:_NONCE_BYTES], raw[_NONCE_BYTES:]
    try:
        plaintext = AESGCM(_derive_key()).decrypt(nonce, ciphertext, None)
    except InvalidTag as exc:
        raise DecryptionError("Ciphertext failed authentication") from exc
    return plaintext.decode("utf-8")


def key_hint(plaintext: str) -> str:
    """Return the masked display hint for a key (last 4 characters)."""
    return plaintext[-4:] if len(plaintext) >= 4 else plaintext
