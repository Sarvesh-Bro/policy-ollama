"""
Response Cleaner Engine — Task 3
Normalises raw LLM output into clean, consistently formatted legal text.
"""
import re
from typing import Optional


# ── Preamble / postamble removal ─────────────────────────────────────────────

PREAMBLES = [
    r"^Sure,?\s+here\s+is\b.*?\n",
    r"^Sure!\s+Here\s+is\b.*?\n",
    r"^Here\s+is\s+the\b.*?\n",
    r"^Here'?s\s+the\b.*?\n",
    r"^Certainly[!,]?\s.*?\n",
    r"^Of\s+course[!,]?\s.*?\n",
    r"^Below\s+is\b.*?\n",
    r"^The\s+following\s+is\b.*?\n",
    r"^I('ll|'m going to|will)\s+generate\b.*?\n",
    r"^As\s+requested\b.*?\n",
    r"^I\s+have\s+(prepared|written|created)\b.*?\n",
]

POSTAMBLE_STARTS = [
    "Note:", "Please note:", "I hope", "Feel free to",
    "Let me know", "This completes", "Please review",
    "If you have", "For more information", "This section",
    "Remember to", "You may want", "I recommend",
]

# ── Legal term bold injection ─────────────────────────────────────────────────

LEGAL_TERMS_TO_BOLD = [
    "Personal Data", "Personal Information", "Data Controller", "Data Processor",
    "Data Subject", "Consent", "Legitimate Interests", "Right to Erasure",
    "Right to be Forgotten", "Right to Access", "Right to Portability",
    "Data Portability", "Right to Rectification", "Right to Restriction",
    "Standard Contractual Clauses", "SCCs", "Supervisory Authority",
    "Data Protection Officer", "DPO", "GDPR", "CCPA", "DPDP", "PIPEDA",
    "Privacy Policy", "Terms and Conditions", "Cookie Policy",
    "End User License Agreement", "EULA",
    "Intellectual Property", "Proprietary Rights", "Trade Secret",
    "Confidential Information", "Force Majeure", "Indemnification",
    "Limitation of Liability", "Disclaimer of Warranties", "Governing Law",
    "Dispute Resolution", "Arbitration", "Class Action Waiver",
    "Do Not Sell", "Opt-Out", "Opt-In", "Data Breach", "Security Incident",
    "Retention Period", "Data Minimisation", "Purpose Limitation",
    "Lawful Basis", "Explicit Consent",
]

# Pre-compile bold-injection pattern (whole-word, case-insensitive)
_BOLD_PATTERN = re.compile(
    r'(?<!\*\*)(' + '|'.join(re.escape(t) for t in sorted(LEGAL_TERMS_TO_BOLD, key=len, reverse=True)) + r')(?!\*\*)',
    re.IGNORECASE
)

# Terms that should appear in ALL-CAPS in legal docs
CAPS_TERMS = {"GDPR", "CCPA", "DPDP", "DPO", "SCC", "SCCs", "PIPEDA", "EULA", "IP", "EU", "EEA", "UK", "US", "CA"}


# ── Heading normalisation ─────────────────────────────────────────────────────

def _title_case_heading(match: re.Match) -> str:
    """Convert a markdown heading match to properly Title Cased heading."""
    hashes = match.group(1)
    text   = match.group(2).strip()
    # Keep ALL-CAPS terms uppercased
    words = text.split()
    titled = []
    for w in words:
        upper = w.upper().rstrip('.,;:')
        if upper in CAPS_TERMS:
            titled.append(w.upper())
        else:
            titled.append(w.capitalize())
    return f"{hashes} {' '.join(titled)}"


# ── Main pipeline ─────────────────────────────────────────────────────────────

def clean_response(text: str, inject_bold: bool = True) -> str:
    """
    Full cleaning pipeline:
    1. Strip preambles / postambles
    2. Remove leftover heading tokens (LLM sometimes echoes the section title)
    3. Normalise line breaks
    4. Normalise markdown headings (Title Case)
    5. Convert **markdown** bold that survived to proper bold markers
    6. Inject bold on key legal terms (if inject_bold=True)
    7. Normalise lists
    8. Final whitespace cleanup
    """
    if not text:
        return ""

    text = _strip_preambles(text)
    text = _strip_postambles(text)
    text = _remove_echo_headings(text)
    text = _normalize_line_breaks(text)
    text = _normalize_headings(text)
    text = _fix_inline_markdown(text)
    if inject_bold:
        text = _inject_legal_bold(text)
    text = _normalize_lists(text)
    text = _final_cleanup(text)

    return text.strip()


def _strip_preambles(text: str) -> str:
    for pattern in PREAMBLES:
        text = re.sub(pattern, "", text, count=1, flags=re.IGNORECASE | re.MULTILINE)
    return text.lstrip()


def _strip_postambles(text: str) -> str:
    lines = text.split("\n")
    clean = []
    for line in lines:
        stripped = line.strip()
        if any(stripped.startswith(p) for p in POSTAMBLE_STARTS):
            break
        clean.append(line)
    return "\n".join(clean)


def _remove_echo_headings(text: str) -> str:
    """Remove cases where the LLM echoes the section name as a heading on the first line."""
    # Strip leading # headings only if they are on the very first line
    text = re.sub(r'^#{1,3}\s+.+\n', '', text, count=1).lstrip()
    return text


def _normalize_line_breaks(text: str) -> str:
    # Collapse 3+ blank lines → 2
    text = re.sub(r'\n{3,}', '\n\n', text)
    # Remove trailing whitespace per line
    lines = [l.rstrip() for l in text.split('\n')]
    return '\n'.join(lines)


def _normalize_headings(text: str) -> str:
    # Convert ### heading → Title Case
    text = re.sub(r'^(#{1,3})\s+(.+)$', _title_case_heading, text, flags=re.MULTILINE)
    return text


def _fix_inline_markdown(text: str) -> str:
    # Ensure **bold** markers have no extra spaces inside: ** text ** → **text**
    text = re.sub(r'\*\*\s+(.+?)\s+\*\*', r'**\1**', text)
    # Fix orphaned single asterisks not part of ** — convert *term* → *term* (keep italic)
    return text


def _inject_legal_bold(text: str) -> str:
    """Bold key legal terms that aren't already bolded."""
    def replacer(m: re.Match) -> str:
        original = m.group(1)
        upper = original.upper()
        # Keep ALL-CAPS for known acronyms
        if upper in CAPS_TERMS:
            return f"**{upper}**"
        return f"**{original}**"
    return _BOLD_PATTERN.sub(replacer, text)


def _normalize_lists(text: str) -> str:
    """Ensure numbered lists are consistently formatted: '1.' not '1)'."""
    # Convert "1)" or "1." at start of line with space → consistent "1."
    text = re.sub(r'^(\d+)[.)]\s+', r'\1. ', text, flags=re.MULTILINE)
    # Ensure bullet dash lists have a space after the dash
    text = re.sub(r'^-(?!\s)', '- ', text, flags=re.MULTILINE)
    return text


def _final_cleanup(text: str) -> str:
    # Remove trailing spaces on all lines
    lines = [l.rstrip() for l in text.split('\n')]
    # Remove leading blank lines
    while lines and not lines[0].strip():
        lines.pop(0)
    # Collapse multiple blank lines again (after all transforms)
    result = []
    prev_blank = False
    for line in lines:
        is_blank = not line.strip()
        if is_blank and prev_blank:
            continue
        result.append(line)
        prev_blank = is_blank
    return '\n'.join(result)


# ── Post-generation document-level formatter ─────────────────────────────────

def format_full_document(
    sections: dict,
    policy_type: str,
    company_name: str,
    effective_date: Optional[str] = None
) -> str:
    """
    Merge and format all sections into a clean, structured document.
    Used by export and editor preview.
    """
    from datetime import datetime
    from core.constants import SECTION_LABELS

    date_str = effective_date or datetime.now().strftime("%B %d, %Y")

    POLICY_TITLES = {
        "privacy": "Privacy Policy",
        "terms":   "Terms and Conditions",
        "cookie":  "Cookie Policy",
        "gdpr":    "GDPR Privacy Notice",
        "ccpa":    "California Consumer Privacy Act (CCPA) Notice",
        "eula":    "End User License Agreement",
        "custom":  "Policy Document",
    }

    title = POLICY_TITLES.get(policy_type, f"{policy_type.title()} Policy")
    lines = [
        f"# {title}",
        f"**{company_name}**  |  Effective Date: {date_str}",
        "",
        "---",
        "",
    ]

    for i, (section_key, content) in enumerate(sections.items(), 1):
        label = SECTION_LABELS.get(section_key, section_key.replace("_", " ").title())
        lines.append(f"## {i}. {label}")
        lines.append("")
        cleaned = clean_response(content, inject_bold=True)
        lines.append(cleaned)
        lines.append("")

    return "\n".join(lines)
