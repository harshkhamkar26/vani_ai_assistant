import re

FACT_PATTERN = re.compile(
    r"(?:\b\d+(?::\d+)?(?:\s*(?:am|pm|hrs?|hours?|days?|mins?|st|nd|rd|th))?\b|[$₹€£]\s*\d+(?:[.,]\d+)?)",
    re.I,
)


def verify_semantic_preservation(source: str, rewritten: str, action: str) -> tuple[bool, list[str]]:
    """
    Ensure key factual tokens (numbers, clock times, currency amounts, percentages)
    are not silently dropped or mutated during rewriting.
    Skipped for 'explain' or 'generate_reply' which respond to an incoming prompt rather than rewording facts.
    """
    if action in ("explain", "generate_reply"):
        return True, []

    src_digits = set(re.findall(r"\b\d+(?::\d+)?\b", source))
    if not src_digits:
        return True, []

    out_digits = set(re.findall(r"\b\d+(?::\d+)?\b", rewritten))
    missing = sorted(src_digits - out_digits)
    return (len(missing) == 0), missing
