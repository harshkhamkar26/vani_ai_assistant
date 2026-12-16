"""
Clause-aware Hinglish (SOV) -> English (SVO) & Imperative -> Polite Modal Rewriter.
Replaces naive word-by-word swapping with structured slot extraction
(salutation, time expression, action verb frame, object noun phrase, reason clause)
so offline/fallback outputs always form grammatical sentences.
"""
from __future__ import annotations

import re

TIME_PATTERNS: tuple[tuple[str, str], ...] = (
    (r"\bby\s+\d+(?::\d+)?\s*(?:am|pm)?\b", ""),
    (r"\bat\s+\d+(?::\d+)?\s*(?:am|pm)?\b", ""),
    (r"\b\d+\s*(?:baje)\b", ""),
    (r"\bparso\b", "the day after tomorrow"),
    (r"\bkal\b|\btomorrow\b", "tomorrow"),
    (r"\baaj\b|\btoday\b", "today"),
    (r"\babhi\b", "right now"),
    (r"\bthodi der mein\b|\bshortly\b", "shortly"),
    (r"\bsubah\b", "this morning"),
    (r"\bshaam\s*(?:ko)?\b", "this evening"),
    (r"\braat\s*(?:ko)?\b", "tonight"),
    (r"\bthis\s+evening\b|\btonight\b|\bthis\s+morning\b", ""),
    (r"\b(?:on\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b", ""),
)

LEXICAL_CLEANUP: tuple[tuple[str, str], ...] = (
    (r"\bu\b", "you"),
    (r"\bur\b", "your"),
    (r"\br\b", "are"),
    (r"\bplz\b|\bpls\b", "please"),
    (r"\bthx\b|\btysm\b", "thank you"),
    (r"\bim\b", "I'm"),
    (r"\bcant\b", "cannot"),
    (r"\bdont\b", "don't"),
    (r"\bwont\b", "won't"),
    (r"\bidk\b", "I am not sure"),
    (r"\btmrw\b|\btommorow\b", "tomorrow"),
    (r"\bmsg\b", "message"),
    (r"\bmera\b|\bmeri\b|\bmere\b", "my"),
    (r"\bapna\b|\bapni\b|\bapne\b", "my"),
    (r"\baapka\b|\baapki\b|\baapke\b|\btumhara\b", "your"),
    (r"\bmujhe\b|\bmujhko\b", "I"),
    (r"\bhum\b|\bhumlog\b", "we"),
    (r"\baap\b|\btum\b", "you"),
    (r"\btabiyat\s+thodi\s+kharab\s+hai\b|\btabiyat\s+kharab\s+hai\b", "I am feeling unwell"),
    (r"\bghar\s+(?:ka|ke|mein)\s+(?:urgent\s+)?kaam\s+hai\b", "an urgent family commitment"),
    (r"\bthoda\s+kaam\s+hai\b|\bkaam\s+hai\b|\bkaam\s+pending\s+hai\b", "some urgent work pending"),
    (r"\btraffic\s+bahut\s+hai\b|\btraffic\s+hai\b", "heavy traffic"),
    (r"\bviral\s+fever\b", "a viral fever"),
    (r"\bfever\s+tha\b|\bfever\s+hai\b", "a fever"),
    (r"\bpaise\b|\bpaisa\b", "payment"),
    (r"\bchutti\b", "leave"),
    (r"\bmadad\b", "help"),
    (r"\bsamay\b", "time"),
    (r"\bdin\b", "days"),
    (r"\bghar\b", "home"),
    (r"\bdikkat\b|\bpareshani\b", "issue"),
    (r"\bmaaf\s+(?:karna|kijiyega)\b", "apologies"),
    (r"\bsorry\s+yaar\b", "I'm sorry"),
    (r"\bkripya\b", "kindly"),
    (r"\bbahut\b", "very"),
    (r"\bthoda\b|\bthodi\b", "a little"),
    (r"\bzaroor\b", "definitely"),
    (r"\bshayad\b", "perhaps"),
    (r"\bhaan\b", "yes"),
    (r"\bnhi\b|\bnahi\b", "not"),
    (r"\bchahiye\b|\bhoga\b|\bhai\b|\bhain\b|\btha\b|\bthi\b|\bthe\b", ""),
)

NOISE_TOKENS = re.compile(
    r"\b(?:sir|ma'?am|madam|bhai|yaar|dost|boss|please|kindly|plz|pls|fast|jaldi|bahut jaldi|turant|abhi ke abhi|ko|ka|ki|ke|mein|pe|par|se|aur|bhi|toh|na)\b",
    re.I,
)


def _cap(s: str) -> str:
    s = re.sub(r"\s{2,}", " ", s).strip()
    return (s[0].upper() + s[1:]) if s else ""


def _extract_time(text: str) -> tuple[str, str]:
    """Return (time_phrase, remaining_text)."""
    work = text
    found: list[str] = []
    for pat, mapped in TIME_PATTERNS:
        m = re.search(pat, work, re.I)
        if m:
            raw = m.group(0).strip()
            if "baje" in raw.lower():
                num = re.search(r"\d+", raw)
                phrase = f"at {num.group(0)}" if num else ""
            else:
                phrase = mapped if mapped else raw
            if phrase and phrase.lower() not in [f.lower() for f in found]:
                found.append(phrase)
            work = (work[:m.start()] + " " + work[m.end():]).strip()
    time_str = " ".join(found)
    return re.sub(r"\s{2,}", " ", time_str).strip(), re.sub(r"\s{2,}", " ", work).strip()


def _clean_object_phrase(raw: str) -> str:
    cleaned = re.sub(r"^(?:me|us|him|her)\s+", "", raw.strip(), flags=re.I)
    cleaned = NOISE_TOKENS.sub(" ", cleaned)
    for pat, rep in LEXICAL_CLEANUP:
        cleaned = re.sub(pat, rep, cleaned, flags=re.I)
    cleaned = re.sub(r"^the\s+", "", cleaned.strip(), flags=re.I)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip(" ,.-?!")
    return cleaned or "details"


def _translate_reason_clause(reason_raw: str) -> str:
    out = reason_raw.strip()
    for pat, rep in LEXICAL_CLEANUP:
        out = re.sub(pat, rep, out, flags=re.I)
    out = re.sub(r"\bi\b", "I", out)
    out = re.sub(r"\s{2,}", " ", out).strip(" ,.")
    if out.lower().startswith("because "):
        out = out[8:].strip()
    return out


def _compose_modal(
    verb_base: str,
    obj: str,
    time_phrase: str,
    reason: str,
    outcome: str,
    context: str,
    urgent: bool,
    salutation: str,
) -> str:
    t_mod = f" {time_phrase}" if time_phrase else ""
    r_mod = f" because {reason}" if reason else ""
    is_casual = context in ("friend", "best_friend")
    end_punct = "" if is_casual else "."

    def _finish(body: str) -> str:
        text = f"{salutation}{body}".strip()
        text = re.sub(r"\s+([,.?!])", r"\1", text)
        if not text.endswith((".", "?", "!")):
            text += end_punct
        return _cap(text)

    if verb_base == "send":
        target_np = f"the {obj}" if not obj.startswith(("my ", "your ", "this ", "that ", "all ")) else obj
        if is_casual:
            if outcome == "softer":
                return _finish(f"could you send {target_np}{t_mod} whenever you get a sec?")
            if outcome == "firmer":
                return _finish(f"need {target_np}{t_mod or ' asap'}, please send it over")
            return _finish(f"hey can you share {target_np}{t_mod} when free?")

        if outcome == "softer":
            return _finish(f"whenever it is convenient, could you please share {target_np}{t_mod}?")
        if outcome == "warmer":
            return _finish(f"hope you're having a good day! Would you mind sharing {target_np}{t_mod}? Thank you!")
        if outcome in ("firmer", "more_assertive"):
            urg = " promptly" if urgent and not time_phrase else ""
            return _finish(f"please share {target_np}{t_mod}{urg} so we can stay on schedule.")
        if outcome == "more_confident":
            return _finish(f"please send over {target_np}{t_mod}—I'll review it right away and keep things moving.")
        if outcome == "more_diplomatic":
            return _finish(f"to keep our timeline aligned for everyone, could we have {target_np} shared{t_mod}?")
        if outcome == "more_empathetic":
            return _finish(f"I know you have a lot on your plate—whenever possible, could you share {target_np}{t_mod}?")
        if outcome == "shorter":
            return _finish(f"please share {target_np}{t_mod}.")
        if outcome == "simpler":
            return _finish(f"please send {target_np}{t_mod}.")
        # Default: more_polite / say_it_better
        return _finish(f"could you please share {target_np}{t_mod} at your earliest convenience? Thank you.")

    if verb_base == "absence":
        if is_casual:
            return _finish(f"won't be able to make it{t_mod}{r_mod or ''}")
        if outcome == "softer":
            return _finish(f"I wanted to let you know gently that I may not be able to attend{t_mod}{r_mod}. I hope that is alright.")
        if outcome == "warmer":
            return _finish(f"thank you for understanding—I won't be able to join{t_mod}{r_mod}, and I'll catch up right away.")
        if outcome in ("firmer", "more_assertive"):
            return _finish(f"I will be unavailable{t_mod}{r_mod} and will resume on the next working day.")
        if outcome == "shorter":
            return _finish(f"I won't be able to attend{t_mod}{r_mod}.")
        return _finish(f"I won't be able to attend{t_mod}{r_mod}. Thank you for understanding.")

    if verb_base == "delay":
        target_np = f"the {obj}" if obj != "details" else "this"
        if outcome == "softer":
            return _finish(f"I wanted to request a little extra time to complete {target_np}{t_mod}{r_mod}.")
        if outcome == "firmer":
            return _finish(f"I need additional time to complete {target_np}{t_mod}{r_mod} and will share the finished update soon.")
        if outcome == "shorter":
            return _finish(f"Could I please have extra time to finish {target_np}?")
        return _finish(f"I won't be able to finish {target_np}{t_mod}{r_mod}. Could I please have a short extension?")

    if verb_base == "late":
        if outcome == "softer":
            return _finish(f"I'm running a little late{r_mod} and appreciate your patience—I will be there shortly.")
        if outcome == "shorter":
            return _finish(f"Running a little late{r_mod}; joining shortly.")
        return _finish(f"I am running slightly behind schedule{r_mod} and will join as soon as possible.")

    if verb_base == "review":
        target_np = f"the {obj}" if not obj.startswith(("my ", "your ")) else obj
        if outcome == "softer":
            return _finish(f"whenever you have a brief moment, would you mind taking a look at {target_np}{t_mod}?")
        if outcome == "shorter":
            return _finish(f"Please review {target_np}{t_mod}.")
        return _finish(f"could you please review {target_np}{t_mod} and share your feedback? Thank you.")

    if verb_base == "call":
        if outcome == "softer":
            return _finish(f"would it be alright if we connected on a quick call{t_mod}?")
        if outcome == "shorter":
            return _finish(f"Let's connect on a quick call{t_mod}.")
        return _finish(f"could we schedule a brief call{t_mod} to discuss this?")

    if verb_base == "apology":
        if outcome == "softer":
            return _finish(f"I truly apologize for the oversight{r_mod} and am fixing it right away.")
        return _finish(f"I sincerely apologize for the inconvenience{r_mod}—I'll resolve this promptly.")

    if verb_base == "update":
        target_np = f"the {obj}" if not obj.startswith(("my ", "your ")) else obj
        if outcome == "softer":
            return _finish(f"just checking in gently for an update on {target_np}{t_mod} when convenient.")
        if outcome == "shorter":
            return _finish(f"Could you share an update on {target_np}{t_mod}?")
        return _finish(f"could you please let me know the status of {target_np}{t_mod}? Thank you.")

    return ""


def rewrite_clause_to_english(
    raw_text: str,
    outcome: str,
    context: str,
    salutation: str,
) -> str | None:
    """
    Attempt structured SOV/Imperative grammatical rewrite into fluent SVO English.
    Returns None if no high-confidence intent frame applies (caller handles generic fallback).
    """
    text = raw_text.strip()
    if not text:
        return None

    # Split reason clause on 'because' / 'kyunki'
    reason = ""
    main_part = text
    reason_split = re.split(r"\b(?:because|kyunki|kyuki)\b", text, maxsplit=1, flags=re.I)
    if len(reason_split) == 2:
        main_part = reason_split[0].strip()
        reason = _translate_reason_clause(reason_split[1])

    urgent = bool(re.search(r"\b(?:fast|jaldi|bahut jaldi|turant|asap|urgent)\b", main_part, re.I))
    time_phrase, body_wo_time = _extract_time(main_part)
    low = body_wo_time.lower()

    # Pattern 1: Send / Share imperatives (Hinglish SOV or bare English imperative)
    send_match = re.search(
        r"(?:\b(?:bhej\s+do|bhej\s+dijiye|bhej\s+dena|bhejo|send\s+karo|send\s+kar\s+do|share\s+karo)\b|^(?:plz|pls|please)?\s*(?:send|share|give)\s+(?:me\s+)?)",
        body_wo_time,
        re.I,
    )
    if send_match:
        stripped = (body_wo_time[:send_match.start()] + " " + body_wo_time[send_match.end():]).strip()
        obj = _clean_object_phrase(stripped)
        return _compose_modal("send", obj, time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 2: Absence / Unable to attend / Leave request
    if re.search(r"\b(?:nahi aa paunga|nahi aa paungi|nahi aa sakta|leave chahiye|chutti chahiye|can't come|cant come|unable to attend|won't be able to come|need leave)\b", low):
        return _compose_modal("absence", "", time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 3: Unable to finish / Delay / Extension
    delay_match = re.search(
        r"\b(?:nahi kar paunga|nahi kar paungi|nahi ho payega|nahi ho paega|nahi bhej paunga|cant finish|can't finish|unable to complete)\b",
        low,
    )
    if delay_match:
        obj = _clean_object_phrase(body_wo_time[:delay_match.start()])
        return _compose_modal("delay", obj, time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 4: Running late
    if re.search(r"\b(?:late ho gaya|late aaunga|late pahuchunga|thoda late|running late)\b", low):
        return _compose_modal("late", "", time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 5: Review / Check
    rev_match = re.search(r"\b(?:dekh lo|dekh lijiye|check kar lo|check karo|review karo|please review|review my|check my)\b", low)
    if rev_match:
        obj_src = (body_wo_time[:rev_match.start()] + " " + body_wo_time[rev_match.end():]).strip()
        obj = _clean_object_phrase(obj_src)
        return _compose_modal("review", obj, time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 6: Call / Connect
    if re.search(r"\b(?:call karo|call karunga|phone karo|baat karni hai|quick call|call me)\b", low):
        return _compose_modal("call", "", time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 7: Apology / Mistake
    if re.search(r"\b(?:sorry|maaf|galti se|my mistake|apologize)\b", low):
        return _compose_modal("apology", "", time_phrase, reason, outcome, context, urgent, salutation)

    # Pattern 8: Status / Update query
    upd_match = re.search(r"\b(?:bata do|batao|bata dijiye|kab aayega|kab milega|status kya hai|any update|update on|tell me)\b", low)
    if upd_match:
        obj_src = (body_wo_time[:upd_match.start()] + " " + body_wo_time[upd_match.end():]).strip()
        obj = _clean_object_phrase(obj_src)
        return _compose_modal("update", obj, time_phrase, reason, outcome, context, urgent, salutation)

    return None
