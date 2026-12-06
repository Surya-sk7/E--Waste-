"""Google Gemini REST API client with strict timeout, JSON validation, and key protection."""

import json
import logging
from typing import Any, Dict, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class GeminiUnavailableError(Exception):
    """Raised when Gemini is unconfigured, times out, fails, or returns malformed output."""


def is_gemini_configured() -> bool:
    """Return True only when a non-empty backend GEMINI_API_KEY is configured."""
    return bool((settings.GEMINI_API_KEY or "").strip())


def _redact_secret(text: str) -> str:
    secret = (settings.GEMINI_API_KEY or "").strip()
    if secret and secret in text:
        return text.replace(secret, "[REDACTED]")
    return text


def _extract_json_text(raw_text: str) -> str:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


async def generate_structured_json(
    *,
    system_instruction: str,
    user_prompt: str,
    response_schema: Dict[str, Any],
    temperature: float = 0.2,
) -> Dict[str, Any]:
    """
    Call Google Gemini generateContent REST API requesting structured JSON.
    Never exposes or logs the backend GEMINI_API_KEY.
    """
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        raise GeminiUnavailableError("Gemini API key is not configured.")

    endpoint = (
        f"{settings.GEMINI_API_BASE_URL.rstrip('/')}/models/"
        f"{settings.GEMINI_MODEL}:generateContent"
    )
    payload: Dict[str, Any] = {
        "systemInstruction": {
            "parts": [{"text": system_instruction}],
        },
        "contents": [
            {
                "role": "user",
                "parts": [{"text": user_prompt}],
            }
        ],
        "generationConfig": {
            "temperature": temperature,
            "responseMimeType": "application/json",
            "responseJsonSchema": response_schema,
        },
    }
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": api_key,
    }

    try:
        async with httpx.AsyncClient(timeout=settings.GEMINI_TIMEOUT_SECONDS) as client:
            response = await client.post(endpoint, json=payload, headers=headers)
    except httpx.HTTPError as exc:
        logger.warning("Gemini network/HTTP failure: %s", _redact_secret(str(exc)))
        raise GeminiUnavailableError("Unable to reach Gemini API.") from exc

    if response.status_code >= 400:
        logger.warning("Gemini API returned HTTP %s", response.status_code)
        raise GeminiUnavailableError(f"Gemini API returned status {response.status_code}.")

    try:
        body = response.json()
        candidates = body.get("candidates") or []
        if not candidates:
            raise ValueError("Missing candidates in Gemini response.")
        parts = (candidates[0].get("content") or {}).get("parts") or []
        if not parts or "text" not in parts[0]:
            raise ValueError("Missing text part in Gemini candidate.")
        parsed = json.loads(_extract_json_text(str(parts[0]["text"])))
        if not isinstance(parsed, dict):
            raise ValueError("Expected top-level JSON object from Gemini.")
        return parsed
    except (ValueError, TypeError, KeyError, json.JSONDecodeError) as exc:
        logger.warning("Failed to parse/validate Gemini response payload: %s", exc)
        raise GeminiUnavailableError("Gemini returned an invalid JSON payload.") from exc
