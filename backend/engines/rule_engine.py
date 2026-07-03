"""
Rule Engine — Task 4
GRC automation: compliance auto-detection, data classification, risk tagging,
missing clause suggestions, and compliance coverage scoring.
"""
from core.constants import COMPLIANCE_FLAGS
from typing import Dict, Any, List


# ── Compliance detection ──────────────────────────────────────────────────────

def detect_compliance_requirements(answers: Dict[str, Any]) -> List[str]:
    """Auto-detect required compliance frameworks from user answers."""
    rules = []
    region_raw = answers.get("region", "")

    # region may be a list (multi_select) or a string
    if isinstance(region_raw, list):
        region = " ".join(str(r) for r in region_raw).lower()
    else:
        region = str(region_raw).lower()

    for compliance, keywords in COMPLIANCE_FLAGS.items():
        if any(kw in region for kw in keywords):
            if compliance not in rules:
                rules.append(compliance)

    # Explicit user flags override region detection
    if answers.get("gdpr_required") or answers.get("eu_users"):
        if "gdpr" not in rules:
            rules.append("gdpr")
    if answers.get("ccpa_required") or answers.get("california_users"):
        if "ccpa" not in rules:
            rules.append("ccpa")

    return rules


# ── Data classification ───────────────────────────────────────────────────────

DATA_RISK_TIERS = {
    "tier_3_critical": [
        "Health / Medical data", "Biometric data", "Government ID / Passport",
        "Bank account details", "Payment card details", "Financial information",
        "Sexual orientation", "Religious beliefs", "Political opinions",
        "Criminal records", "Genetic data",
    ],
    "tier_2_sensitive": [
        "Date of birth", "Phone number", "Physical address", "Location / GPS data",
        "IP address", "Device identifiers", "Social media profiles",
    ],
    "tier_1_standard": [
        "Full name", "Email address", "Browser / Usage data",
        "Photos / Videos", "User-generated content",
    ],
}

def classify_data_risk(data_types) -> Dict[str, Any]:
    """Classify collected data types into risk tiers."""
    if isinstance(data_types, str):
        data_types = [d.strip() for d in data_types.split(",")]
    if not isinstance(data_types, list):
        data_types = []

    classification = {"tier_3_critical": [], "tier_2_sensitive": [], "tier_1_standard": [], "unclassified": []}
    for dt in data_types:
        found = False
        for tier, items in DATA_RISK_TIERS.items():
            if any(dt.lower() in item.lower() or item.lower() in dt.lower() for item in items):
                classification[tier].append(dt)
                found = True
                break
        if not found:
            classification["unclassified"].append(dt)

    # Overall risk level
    if classification["tier_3_critical"]:
        risk_level = "HIGH"
    elif classification["tier_2_sensitive"]:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {"classification": classification, "overall_risk": risk_level}


# ── Missing clause suggestions ────────────────────────────────────────────────

def suggest_missing_clauses(answers: Dict[str, Any], policy_type: str, compliance_list: List[str]) -> List[Dict]:
    """Return a list of suggested missing clauses based on answers + detected compliance."""
    suggestions = []

    data_types_raw = answers.get("data_types", [])
    if isinstance(data_types_raw, str):
        data_types = [d.strip().lower() for d in data_types_raw.split(",")]
    else:
        data_types = [str(d).lower() for d in (data_types_raw or [])]

    # Cookie suggestion
    uses_cookies = answers.get("uses_cookies") or any("cookie" in d for d in data_types)
    if uses_cookies and policy_type == "privacy":
        suggestions.append({
            "clause": "Cookie Policy",
            "reason": "You collect cookies/tracking data. A dedicated Cookie Policy is best practice.",
            "severity": "medium",
        })

    # GDPR DPO suggestion
    if "gdpr" in compliance_list:
        has_special = any(
            st in " ".join(data_types)
            for st in ["health", "biometric", "political", "religious", "criminal", "genetic"]
        )
        if has_special:
            suggestions.append({
                "clause": "Data Protection Officer (DPO) Appointment",
                "reason": "Processing special category data under GDPR likely requires a DPO.",
                "severity": "high",
            })
        suggestions.append({
            "clause": "Data Processing Agreement (DPA) Template",
            "reason": "GDPR Article 28 requires written DPAs with all data processors.",
            "severity": "medium",
        })

    # CCPA opt-out
    if "ccpa" in compliance_list and policy_type in ("privacy", "ccpa"):
        if not answers.get("do_not_sell_link"):
            suggestions.append({
                "clause": '"Do Not Sell or Share My Personal Information" Link',
                "reason": "CCPA §1798.120 requires a prominent opt-out link for CA residents.",
                "severity": "high",
            })

    # Breach notification
    if policy_type in ("privacy", "gdpr") and "gdpr" in compliance_list:
        suggestions.append({
            "clause": "Data Breach Notification Procedure",
            "reason": "GDPR Article 33 requires notification of DPA within 72 hours of a breach.",
            "severity": "high",
        })

    # Children's data
    if answers.get("children_data") or answers.get("coppa_required"):
        suggestions.append({
            "clause": "Children's Privacy (COPPA Compliance)",
            "reason": "If you collect data from children under 13, COPPA compliance is mandatory in the US.",
            "severity": "high",
        })

    return suggestions


# ── Compliance coverage score ─────────────────────────────────────────────────

REQUIRED_SECTIONS_BY_FRAMEWORK = {
    "gdpr": {
        "privacy": ["introduction", "data_collection", "data_usage", "user_rights", "data_security", "data_retention", "contact", "data_transfers"],
        "gdpr":    ["data_controller", "lawful_basis", "data_subject_rights", "data_transfers", "retention_periods", "supervisory_authority"],
    },
    "ccpa": {
        "privacy": ["introduction", "data_collection", "data_usage", "user_rights", "contact"],
        "ccpa":    ["personal_information", "rights_california_residents", "data_collection_disclosure", "opt_out", "non_discrimination"],
    },
    "dpdp": {
        "privacy": ["introduction", "data_collection", "data_usage", "user_rights", "contact"],
    },
}

def compute_compliance_coverage(
    generated_sections: List[str],
    compliance_list: List[str],
    policy_type: str,
) -> Dict[str, Any]:
    """
    Returns a compliance coverage score 0-100 and per-framework breakdown.
    """
    results = {}
    total_required = 0
    total_covered  = 0

    for framework in compliance_list:
        fw_map = REQUIRED_SECTIONS_BY_FRAMEWORK.get(framework, {})
        required = fw_map.get(policy_type, fw_map.get("privacy", []))
        covered  = [s for s in required if s in generated_sections]
        pct = int(100 * len(covered) / len(required)) if required else 100
        results[framework.upper()] = {
            "required": required,
            "covered":  covered,
            "missing":  [s for s in required if s not in generated_sections],
            "coverage": pct,
        }
        total_required += len(required)
        total_covered  += len(covered)

    overall = int(100 * total_covered / total_required) if total_required else 100

    return {
        "overall_coverage": overall,
        "frameworks": results,
        "status": "excellent" if overall >= 90 else "good" if overall >= 70 else "needs_improvement",
    }


# ── Compliance clauses injected into prompts ─────────────────────────────────

COMPLIANCE_CLAUSES = {
    "gdpr": """
GDPR COMPLIANCE REQUIREMENTS (Mandatory — include where applicable):
- State the lawful basis for each processing activity (Article 6 GDPR)
- Reference the right to erasure (Article 17 GDPR)
- Reference the right to data portability (Article 20 GDPR)
- State that EEA transfers use Standard Contractual Clauses or adequacy decisions
- Include the right to lodge a complaint with the relevant supervisory authority
- Identify the Data Controller and provide contact details
""",
    "ccpa": """
CCPA / CPRA COMPLIANCE REQUIREMENTS (Mandatory — include where applicable):
- Disclose categories of personal information collected in the past 12 months
- State the rights to know, delete, correct, and opt-out of sale/sharing
- Confirm no discrimination for exercising CCPA rights
- Reference the "Do Not Sell or Share My Personal Information" mechanism
- Specify the method for submitting Verifiable Consumer Requests
""",
    "dpdp": """
DPDP COMPLIANCE REQUIREMENTS (India — mandatory if applicable):
- Obtain explicit, informed consent before processing personal data
- State the purpose limitation principle
- Include right to correction and erasure of personal data
- Specify Consent Manager information if applicable
- Include grievance officer contact details with response timeframe
""",
    "pipeda": """
PIPEDA COMPLIANCE (Canada — mandatory if applicable):
- Identify the purpose for collecting personal information before or at time of collection
- Obtain meaningful consent (express or implied as appropriate)
- Allow individuals to access and correct their personal information
- Include a Privacy Officer contact and process for complaints
""",
}


# ── Section-to-compliance mapping ────────────────────────────────────────────

SECTION_COMPLIANCE_MAP = {
    "introduction":            ["gdpr", "ccpa"],
    "data_collection":         ["gdpr", "ccpa", "dpdp", "pipeda"],
    "data_usage":              ["gdpr", "ccpa", "dpdp"],
    "cookies":                 ["gdpr"],
    "third_party_sharing":     ["gdpr", "ccpa"],
    "user_rights":             ["gdpr", "ccpa", "dpdp", "pipeda"],
    "data_security":           ["gdpr"],
    "data_retention":          ["gdpr"],
    "contact":                 ["gdpr", "dpdp"],
    "data_controller":         ["gdpr"],
    "lawful_basis":            ["gdpr"],
    "data_subject_rights":     ["gdpr"],
    "data_transfers":          ["gdpr"],
    "retention_periods":       ["gdpr"],
    "supervisory_authority":   ["gdpr"],
    "personal_information":    ["ccpa"],
    "rights_california_residents": ["ccpa"],
    "data_collection_disclosure":  ["ccpa"],
    "opt_out":                 ["ccpa"],
    "non_discrimination":      ["ccpa"],
}


def apply_rules(answers: Dict[str, Any], section: str, policy_type: str) -> Dict[str, Any]:
    """Enrich user answers with compliance rules relevant to this section."""
    enriched = dict(answers)
    compliance_list = detect_compliance_requirements(answers)
    applicable = SECTION_COMPLIANCE_MAP.get(section, [])

    relevant_clauses = []
    for rule in compliance_list:
        if rule in applicable and rule in COMPLIANCE_CLAUSES:
            relevant_clauses.append(COMPLIANCE_CLAUSES[rule])

    enriched["_compliance_rules"] = "\n".join(relevant_clauses)
    enriched["_compliance_list"]  = compliance_list
    enriched["_section"]          = section

    # Attach data classification summary for high-risk sections
    if section in ("data_collection", "data_usage", "data_security"):
        risk = classify_data_risk(answers.get("data_types", []))
        enriched["_data_risk"] = risk["overall_risk"]

    return enriched


# ── Tone / length helpers (unchanged) ────────────────────────────────────────

def get_tone_instruction(tone: str) -> str:
    return {
        "formal":       "Professional formal legal tone. Authoritative, precise language. No contractions.",
        "simplified":   "Plain English accessible to non-lawyers. Short sentences. Avoid jargon. Define any technical terms.",
        "strict_legal": "Strictly formal legal terminology. Cite relevant legal references. Defined terms in CAPITALS on first use.",
    }.get(tone, "Professional formal legal tone.")


def get_length_instruction(length: str) -> str:
    return {
        "short":    "Concise: 2-3 focused paragraphs. Cover only the essential points. No repetition.",
        "medium":   "Standard: 3-5 paragraphs. Cover all key points thoroughly but efficiently.",
        "detailed": "Comprehensive: 5-8 paragraphs. Cover all aspects, edge cases, and legal nuances in depth.",
    }.get(length, "Standard: 3-5 paragraphs.")
