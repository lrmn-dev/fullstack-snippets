import random
import time
from functools import wraps
from typing import Callable, Tuple, Type


def retry_backoff(
    max_attempts: int = 3,
    base_delay: float = 0.5,
    max_delay: float = 10.0,
    exceptions: Tuple[Type[BaseException], ...] = (Exception,),
) -> Callable:
    """Retry a function with exponential backoff and full jitter."""
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == max_attempts:
                        raise
                    cap = min(max_delay, base_delay * (2 ** (attempt - 1)))
                    time.sleep(random.uniform(0, cap))
        return wrapper
    return decorator
