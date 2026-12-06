"""Email notification adapter for verification and password-reset flows."""

import logging

logger = logging.getLogger(__name__)


def send_verification_email(recipient_email: str, full_name: str, _raw_token: str) -> None:
    """
    Placeholder email sender for account verification links.
    Replace with SMTP / SES / SendGrid provider when mail delivery is connected.
    """
    logger.info(
        "Queued email verification dispatch for %s (%s).",
        recipient_email,
        full_name,
    )


def send_password_reset_email(recipient_email: str, full_name: str, _raw_token: str) -> None:
    """
    Placeholder email sender for password reset links.
    Replace with SMTP / SES / SendGrid provider when mail delivery is connected.
    """
    logger.info(
        "Queued password reset dispatch for %s (%s).",
        recipient_email,
        full_name,
    )
