"""Tests for the BYOK API-key encryption helper."""

import base64

import pytest

from app.core.crypto import (
    DecryptionError,
    decrypt_api_key,
    encrypt_api_key,
    key_hint,
)


class TestRoundTrip:
    def test_encrypt_decrypt_round_trip(self) -> None:
        plaintext = "sk-proj-abc123XYZ"
        assert decrypt_api_key(encrypt_api_key(plaintext)) == plaintext

    def test_unicode_survives(self) -> None:
        plaintext = "sk-ключ-密钥-🔑"
        assert decrypt_api_key(encrypt_api_key(plaintext)) == plaintext

    def test_nonce_uniqueness_yields_distinct_ciphertexts(self) -> None:
        plaintext = "sk-same-input"
        assert encrypt_api_key(plaintext) != encrypt_api_key(plaintext)


class TestTampering:
    def test_flipped_byte_fails_authentication(self) -> None:
        raw = bytearray(base64.b64decode(encrypt_api_key("sk-victim")))
        raw[-1] ^= 0x01
        tampered = base64.b64encode(bytes(raw)).decode("ascii")
        with pytest.raises(DecryptionError):
            decrypt_api_key(tampered)

    def test_garbage_base64_rejected(self) -> None:
        with pytest.raises(DecryptionError):
            decrypt_api_key("not-even-base64!!!")

    def test_truncated_payload_rejected(self) -> None:
        with pytest.raises(DecryptionError):
            decrypt_api_key(base64.b64encode(b"short").decode("ascii"))


class TestKeyHint:
    def test_hint_is_last_four(self) -> None:
        assert key_hint("sk-proj-abc123XYZ9") == "XYZ9"

    def test_short_key_returned_whole(self) -> None:
        assert key_hint("abc") == "abc"
