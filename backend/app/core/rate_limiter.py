"""In-memory sliding-window rate limiter for authentication and AI endpoints."""

from collections import defaultdict, deque
import math
import threading
import time
from typing import Deque, Dict

from app.core.exceptions import TooManyRequestsException


class SlidingWindowRateLimiter:
    """
    Thread-safe sliding-window limiter.
    Designed behind a small interface so a Redis store can replace it in multi-worker prod.
    """

    def __init__(self, action_label: str = "login") -> None:
        self._lock = threading.Lock()
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._action_label = action_label

    def _prune(self, bucket: Deque[float], now: float, window_seconds: int) -> None:
        cutoff = now - window_seconds
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

    def ensure_within_limit(
        self,
        key: str,
        max_attempts: int,
        window_seconds: int,
        *,
        consume: bool = False,
    ) -> None:
        """Raise TooManyRequestsException if key has reached max_attempts within window."""
        now = time.monotonic()
        with self._lock:
            bucket = self._buckets[key]
            self._prune(bucket, now, window_seconds)
            if len(bucket) >= max_attempts:
                retry_after = max(1, math.ceil(window_seconds - (now - bucket[0])))
                raise TooManyRequestsException(
                    message=(
                        f"Too many {self._action_label} requests. Please wait {retry_after} "
                        "seconds before trying again."
                    ),
                    retry_after_seconds=retry_after,
                )
            if consume:
                bucket.append(now)

    def record_attempt(self, key: str, window_seconds: int) -> None:
        """Record an attempt timestamp for the specified rate-limit key."""
        now = time.monotonic()
        with self._lock:
            bucket = self._buckets[key]
            self._prune(bucket, now, window_seconds)
            bucket.append(now)

    def reset(self, key: str) -> None:
        """Clear recorded attempts for a key (e.g., after a successful login)."""
        with self._lock:
            self._buckets.pop(key, None)

    def clear(self) -> None:
        """Reset all buckets (intended for test isolation)."""
        with self._lock:
            self._buckets.clear()


login_rate_limiter = SlidingWindowRateLimiter(action_label="login")
ai_rate_limiter = SlidingWindowRateLimiter(action_label="AI")
