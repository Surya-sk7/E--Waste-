"""SendGrid-backed email notification adapter for auth events and platform alerts."""

import logging
from typing import Optional

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

_SENDGRID_ENDPOINT = "https://api.sendgrid.com/v3/mail/send"


def _redact_api_key(text: str) -> str:
    key = (settings.SENDGRID_API_KEY or "").strip()
    if key and key in text:
        return text.replace(key, "[REDACTED]")
    return text


def send_email(
    *,
    recipient_email: str,
    subject: str,
    plain_text_body: str,
    recipient_name: Optional[str] = None,
) -> bool:
    """
    Send a transactional email via SendGrid Web API v3 when SENDGRID_ENABLED=true and configured.
    Returns True if accepted by SendGrid (HTTP 2xx), False otherwise without throwing.
    """
    api_key = (settings.SENDGRID_API_KEY or "").strip()
    if not settings.SENDGRID_ENABLED or not api_key:
        logger.info(
            "SendGrid disabled or unconfigured; recorded email dispatch intent for %s (%s).",
            recipient_email,
            subject,
        )
        return False

    to_entry = {"email": recipient_email}
    if recipient_name:
        to_entry["name"] = recipient_name

    payload = {
        "personalizations": [{"to": [to_entry]}],
        "from": {
            "email": settings.SENDGRID_FROM_EMAIL,
            "name": settings.SENDGRID_FROM_NAME,
        },
        "subject": subject,
        "content": [{"type": "text/plain", "value": plain_text_body}],
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    try:
        with httpx.Client(timeout=settings.SENDGRID_TIMEOUT_SECONDS) as client:
            response = client.post(_SENDGRID_ENDPOINT, json=payload, headers=headers)
        if 200 <= response.status_code < 300:
            return True
        logger.warning(
            "SendGrid returned HTTP %s when emailing %s",
            response.status_code,
            recipient_email,
        )
        return False
    except httpx.HTTPError as exc:
        logger.warning(
            "SendGrid request error for %s: %s",
            recipient_email,
            _redact_api_key(str(exc)),
        )
        return False


def send_verification_email(recipient_email: str, full_name: str, raw_token: str) -> bool:
    """Dispatch account verification email instructions."""
    return send_email(
        recipient_email=recipient_email,
        recipient_name=full_name,
        subject="Verify your EcoExchange AI account",
        plain_text_body=(
            f"Hello {full_name},\n\n"
            "Welcome to EcoExchange AI! Please verify your email address using your "
            f"verification token:\n\n{raw_token}\n\n"
            "If you did not create this account, please ignore this email."
        ),
    )


def send_password_reset_email(recipient_email: str, full_name: str, raw_token: str) -> bool:
    """Dispatch password reset instructions."""
    return send_email(
        recipient_email=recipient_email,
        recipient_name=full_name,
        subject="EcoExchange AI Password Reset Request",
        plain_text_body=(
            f"Hello {full_name},\n\n"
            "Use the single-use reset token below to reset your EcoExchange AI password:\n\n"
            f"{raw_token}\n\n"
            "If you did not request a password reset, you can safely ignore this message."
        ),
    )


def send_notification_email(
    *,
    recipient_email: str,
    recipient_name: str,
    title: str,
    message: str,
) -> bool:
    """Send an automated SendGrid email for offers, orders, pickups, verification, or rewards."""
    return send_email(
        recipient_email=recipient_email,
        recipient_name=recipient_name,
        subject=f"EcoExchange AI: {title}",
        plain_text_body=(
            f"Hello {recipient_name},\n\n"
            f"{title}\n"
            f"{'-' * min(60, len(title))}\n"
            f"{message}\n\n"
            "Sign in to your EcoExchange AI dashboard to view full details."
        ),
    )
