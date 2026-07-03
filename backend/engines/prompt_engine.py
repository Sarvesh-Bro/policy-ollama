"""
Prompt Engine — Tasks 2, 11
Upgraded with strict formatting enforcement, instruction-following rules,
and enterprise-grade section instructions.
"""
from pathlib import Path
from typing import Dict, Any
from engines.rule_engine import get_tone_instruction, get_length_instruction
from core.constants import SECTION_LABELS

BASE_DIR = Path(__file__).parent.parent


# ── Section Instructions (enterprise-grade, Task 1 + 2) ──────────────────────

SECTION_INSTRUCTIONS = {
    # ── PRIVACY ──────────────────────────────────────────────────────────────
    "introduction": (
        "Write a professional introduction for this document. "
        "IMPORTANT: Use the EXACT policy type stated in your task — do NOT call it a Privacy Policy "
        "if it is Terms and Conditions, Cookie Policy, GDPR Notice, or any other type. "
        "State: (1) the full legal entity name '{company_name}' and its operating website; "
        "(2) a one-sentence description of what THIS specific document covers (match the policy type exactly); "
        "(3) the effective date 'Effective Date: [Current Date]'; "
        "(4) a brief commitment sentence appropriate to this document type. "
        "Do NOT include data collection details here. Do NOT use the words 'Privacy Policy' if this is not a privacy policy."
    ),
    "data_collection": (
        "List every category of personal data collected from users: {data_types}. "
        "For each category state: (a) what the data is; (b) how it is collected (account forms, cookies, analytics, etc.). "
        "Group related items. Use numbered sub-lists. Do NOT discuss how the data is used."
    ),
    "data_usage": (
        "Explain the specific legal purposes for processing each data type. "
        "Organise by purpose: service delivery, account management, payments, marketing communications, "
        "legal compliance, fraud prevention, personalisation, analytics. "
        "Where relevant, state the lawful basis for each purpose. "
        "Do NOT repeat the list of data types from the Data Collection section."
    ),
    "cookies": (
        "Describe cookie usage only. Structure as: "
        "(1) brief definition of cookies; "
        "(2) table or numbered list of cookie categories (Strictly Necessary, Functional, Analytics, Marketing) "
        "with examples and retention periods; "
        "(3) how users can manage or withdraw cookie consent. "
        "Reference browser settings and any cookie preference centre."
    ),
    "third_party_sharing": (
        "List categories of third parties that receive personal data: payment processors, analytics providers, "
        "cloud hosting, email platforms, advertising networks, fraud prevention services. "
        "For each: state the purpose and whether a Data Processing Agreement is in place. "
        "Explicitly state whether personal data is sold or not. "
        "Do NOT introduce new data types here."
    ),
    "user_rights": (
        "Enumerate every data subject right applicable to {company_name}'s users. "
        "For each right state: (a) the right by name; (b) what it means in plain language; "
        "(c) how to exercise it (email address, form, or in-app setting); "
        "(d) the response timeframe (typically 30 days). "
        "Rights to cover: Access, Rectification, Erasure, Restriction, Portability, Objection, "
        "Withdraw Consent, Lodge Complaint."
    ),
    "data_security": (
        "Describe the technical and organisational measures used to protect personal data. "
        "Cover: encryption in transit (TLS/SSL) and at rest; access controls and role-based permissions; "
        "regular security audits and penetration testing; employee training; "
        "breach notification procedure and timeframe (72 hours for GDPR). "
        "Do NOT make absolute security guarantees."
    ),
    "data_retention": (
        "State specific retention periods for each data category (or the criteria used to determine them). "
        "Cover: account data, transaction records, communications, cookies, user-generated content. "
        "State what happens after the retention period: deletion, anonymisation, or archival. "
        "Reference relevant legal obligations driving longer retention."
    ),
    "contact": (
        "Provide complete contact information for privacy inquiries. "
        "Include: (1) {company_name} legal entity name; (2) registered address (or placeholder); "
        "(3) dedicated privacy email address; (4) Data Protection Officer details if applicable; "
        "(5) response timeframe (e.g., within 30 days); "
        "(6) right to lodge a complaint with the relevant supervisory authority."
    ),

    # ── TERMS ────────────────────────────────────────────────────────────────
    "acceptance": (
        "State that accessing or using {company_name}'s services constitutes acceptance of these Terms. "
        "Include: (1) age requirement (e.g., 18+ or 13+ with parental consent); "
        "(2) capacity to enter binding contracts; "
        "(3) statement that users who disagree must discontinue use. "
        "Keep concise — one tight paragraph."
    ),
    "usage_rules": (
        "Define acceptable and prohibited uses of the service in clear, enforceable terms. "
        "Prohibited uses should include: illegal activity, spam, scraping without authorisation, "
        "reverse engineering, impersonation, distribution of malware, and copyright infringement. "
        "Format as two groups: 'Permitted Use' and 'Prohibited Conduct' with numbered sub-lists."
    ),
    "intellectual_property": (
        "Assert that all content, software, trademarks, and trade names are owned by or licensed to {company_name}. "
        "State the limited, non-exclusive, non-transferable licence granted to users. "
        "Clarify what happens to user-generated content (licence grant back to company). "
        "Include DMCA / takedown notice procedure reference."
    ),
    "disclaimers": (
        "State that the service is provided 'AS IS' and 'AS AVAILABLE' without warranties of any kind. "
        "Disclaim: fitness for a particular purpose, merchantability, accuracy of content, "
        "uninterrupted availability. Use CAPITALISED disclaimer language where required by law."
    ),
    "liabilities": (
        "Limit {company_name}'s total aggregate liability to the greater of: "
        "(a) amounts paid in the 12 months preceding the claim; or (b) [a specified amount]. "
        "Exclude: indirect, consequential, incidental, punitive, or special damages. "
        "Note that some jurisdictions do not allow exclusion of implied warranties — add standard caveat."
    ),
    "termination": (
        "State the rights of both parties to terminate the agreement. "
        "{company_name} may suspend or terminate for: breach of terms, non-payment, illegal activity, "
        "inactivity. User may terminate by deleting their account. "
        "State the effect of termination: cessation of access, data handling per Privacy Policy, "
        "survival of key clauses."
    ),
    "governing_law": (
        "State the governing law and jurisdiction. "
        "Include: (1) choice of law clause specifying the governing jurisdiction; "
        "(2) exclusive jurisdiction of courts or mandatory arbitration clause; "
        "(3) class action / jury trial waiver if applicable; "
        "(4) brief dispute resolution escalation path (negotiation → mediation → arbitration/litigation)."
    ),

    # ── COOKIE ───────────────────────────────────────────────────────────────
    "what_are_cookies": (
        "Explain what cookies, web beacons, pixels, and local storage are in plain language. "
        "Clarify the difference between session and persistent cookies. "
        "Explain that similar technologies (pixels, fingerprinting) may also be used."
    ),
    "types_of_cookies": (
        "Categorise all cookies used. For each category provide: name, purpose, retention period, provider. "
        "Categories: Strictly Necessary; Functional/Preference; Analytics/Performance; Marketing/Advertising."
    ),
    "cookie_usage": (
        "Explain specifically why {company_name} uses each cookie category on its website/app. "
        "Tie each category to a business purpose: authentication, shopping cart, A/B testing, retargeting, etc."
    ),
    "third_party_cookies": (
        "Name the third-party services that set cookies (e.g., Google Analytics, Meta Pixel, Stripe, Intercom). "
        "For each, state the purpose and link to their own cookie/privacy policy. "
        "Note that {company_name} does not control third-party cookies."
    ),
    "managing_cookies": (
        "Explain how to accept, reject, or delete cookies via: "
        "(1) browser settings with links to major browser guides; "
        "(2) {company_name}'s own cookie preference centre / consent banner (if applicable); "
        "(3) industry opt-out tools (NAI, DAA, YourOnlineChoices). "
        "State the consequence of disabling certain cookies (e.g., degraded functionality)."
    ),

    # ── GDPR ─────────────────────────────────────────────────────────────────
    "data_controller": (
        "Identify {company_name} as the Data Controller. "
        "Provide: (1) full legal entity name and registered address; "
        "(2) ICO / supervisory authority registration number if available; "
        "(3) Data Protection Officer name and contact email (or state if DPO not required); "
        "(4) EU Representative details if applicable (Article 27 GDPR)."
    ),
    "lawful_basis": (
        "Map each processing activity to a lawful basis under Article 6 GDPR. "
        "Present as a structured table or numbered list: "
        "Processing Purpose | Data Categories | Lawful Basis | Retention. "
        "Bases to consider: Contract performance, Legal obligation, Legitimate interests, Consent, Vital interests."
    ),
    "data_subject_rights": (
        "Cover all eight GDPR data subject rights: Right to be Informed, Right of Access (Article 15), "
        "Right to Rectification (Article 16), Right to Erasure (Article 17), "
        "Right to Restriction (Article 18), Right to Data Portability (Article 20), "
        "Right to Object (Article 21), Rights related to automated decision-making (Article 22). "
        "For each: meaning, how to exercise, timeframe (1 month, extendable to 3), and any exceptions."
    ),
    "data_transfers": (
        "Describe international data transfers outside the EEA. "
        "For each transfer state: destination country, transfer mechanism "
        "(Standard Contractual Clauses Article 46(2)(c), Adequacy Decision, Binding Corporate Rules). "
        "How individuals can obtain copies of safeguards (contact DPO). "
        "Reference countries with EU adequacy decisions if applicable."
    ),
    "retention_periods": (
        "Provide a retention schedule. Structure as a list or table: "
        "Data Category | Retention Period | Legal Basis for Retention | Deletion Method. "
        "Cover: account data, transaction records, marketing consents, support communications, audit logs. "
        "State the criteria used when a specific period cannot be given."
    ),
    "supervisory_authority": (
        "State the right to lodge a complaint with the lead Data Protection Authority. "
        "For UK/EU entities: provide the ICO / relevant national DPA contact details. "
        "State that this right does not affect the right to seek a judicial remedy. "
        "Encourage users to contact {company_name} first to resolve concerns."
    ),

    # ── CCPA ─────────────────────────────────────────────────────────────────
    "personal_information": (
        "List all CCPA categories of personal information collected in the past 12 months. "
        "Categories per CCPA §1798.140: Identifiers, Customer Records, Protected Classifications, "
        "Commercial Information, Biometric Information, Internet/Network Activity, "
        "Geolocation, Sensory Data, Professional/Employment Information, Education Information, Inferences. "
        "For each applicable category: state the types collected and business purpose."
    ),
    "rights_california_residents": (
        "Detail the full CCPA/CPRA rights package for California residents: "
        "(1) Right to Know (categories and specific pieces of PI collected); "
        "(2) Right to Delete; (3) Right to Correct; (4) Right to Opt-Out of Sale/Sharing; "
        "(5) Right to Limit Use of Sensitive PI; (6) Right to Non-Discrimination. "
        "For each: how to submit a Verifiable Consumer Request (VCR), response timeframe (45 days, extendable), "
        "and verification process."
    ),
    "data_collection_disclosure": (
        "Disclose categories of PI collected from consumers in the past 12 months "
        "and the business or commercial purposes for which they were collected. "
        "Also disclose categories of third parties with whom PI is shared. "
        "Note whether {company_name} sells or shares PI for cross-context behavioural advertising."
    ),
    "opt_out": (
        "Explain clearly how California residents can opt out of the sale or sharing of their personal information. "
        "Provide: (1) 'Do Not Sell or Share My Personal Information' mechanism (link or in-app setting); "
        "(2) Global Privacy Control (GPC) signal support; "
        "(3) cookie opt-out instructions; "
        "(4) how to submit a written request. "
        "State that opt-out does not affect prior sales."
    ),
    "non_discrimination": (
        "State that {company_name} will not discriminate against consumers who exercise their CCPA rights. "
        "Clarify this means: no denial of goods/services, no different pricing, no different quality. "
        "Note any financial incentive programmes that may involve a different price/quality tier, "
        "and the process to opt into/out of such programmes, if applicable."
    ),

    # ── EULA ─────────────────────────────────────────────────────────────────
    "license_grant": (
        "Grant a limited, non-exclusive, non-transferable, revocable licence to use the software. "
        "Specify: permitted platforms/devices, number of users (single user or multi-seat), "
        "geographic restrictions if any, and the licence term (perpetual or subscription). "
        "Clarify: no source code access, no sub-licensing rights."
    ),
    "restrictions": (
        "List prohibited actions in numbered form: "
        "(1) reverse engineering, decompiling, disassembling; "
        "(2) creating derivative works; "
        "(3) redistributing, reselling, sublicensing; "
        "(4) removing copyright or proprietary notices; "
        "(5) using for competitive benchmarking or analysis; "
        "(6) accessing beyond licence scope. "
        "State that breach results in immediate licence termination."
    ),
    "ownership": (
        "Assert that {company_name} retains all title, ownership, and intellectual property rights in the software, "
        "including all updates, modifications, and derivative works. "
        "State that the licence does not transfer any ownership rights. "
        "Address user-generated data: {company_name} does not claim ownership of user data."
    ),
    "disclaimer": (
        "Provide a full warranty disclaimer in CAPITALISED language as required by law. "
        "Disclaim all implied warranties including merchantability, fitness for a particular purpose, "
        "title, and non-infringement. "
        "State the software is provided 'AS IS'. "
        "Note applicability may vary by jurisdiction."
    ),
    "limitation_of_liability": (
        "Cap total liability at the fees paid in the 12 months preceding the claim "
        "OR a specified fixed amount, whichever is greater. "
        "Exclude: loss of profits, revenue, data, goodwill; indirect, incidental, consequential, "
        "special, exemplary, or punitive damages. "
        "Use CAPITALISED language per standard practice. "
        "Include jurisdictional savings clause."
    ),
}


# ── Strict formatting system prompt (Task 2) ─────────────────────────────────

FORMATTING_RULES = """
OUTPUT FORMAT RULES (MANDATORY — do NOT deviate):
1. Write ONLY the section content — no section title, no preamble, no meta-commentary
2. Use proper paragraph breaks (blank line between paragraphs)
3. Use numbered lists (1. 2. 3.) for multi-item enumerations
4. Use bullet points (- item) for shorter lists where order does not matter
5. Bold key legal terms using **Term** markdown syntax
6. Do NOT use ### or # headings inside the section — the system adds those
7. First sentence MUST begin the actual content (no "This section covers...")
8. Sentences must be complete and grammatically correct
9. Do NOT use ALL CAPS for entire sentences — only for defined terms where legally required
10. Paragraphs: 3-6 sentences each; vary sentence length for readability
"""

# ── Build prompt ─────────────────────────────────────────────────────────────

def build_prompt(
    section: str,
    policy_type: str,
    answers: Dict[str, Any],
    tone: str = "formal",
    length: str = "medium"
) -> str:
    """Build a fully structured, instruction-enforcing prompt."""

    company_name = answers.get("company_name", "the Company")
    website      = answers.get("website", "our website")
    section_label = SECTION_LABELS.get(section, section.replace("_", " ").title())

    # Custom policy type
    if policy_type == 'custom':
        policy_title   = answers.get('policy_title', 'Custom Policy')
        policy_purpose = answers.get('policy_purpose', '')
        purpose_hint   = f" The purpose of this policy: {policy_purpose}." if policy_purpose else ""
        section_instruction = (
            f"Write the \"{section_label}\" section for the \"{policy_title}\" policy.{purpose_hint} "
            f"Make it professional, clear, and legally appropriate for {company_name}."
        )
    else:
        raw_instr = SECTION_INSTRUCTIONS.get(
            section,
            f"Write the {section_label} section for this {policy_type} policy. Be thorough and professional."
        )
        section_instruction = raw_instr.format(
            policy_type=policy_type,
            data_types=(
                ", ".join(str(i) for i in answers["data_types"])
                if isinstance(answers.get("data_types"), list)
                else answers.get("data_types", "various personal information")
            ),
            company_name=company_name
        )

    tone_instruction       = get_tone_instruction(tone)
    length_instruction     = get_length_instruction(length)
    compliance_rules       = answers.get("_compliance_rules", "")

    # Compact context (skip internal keys and empty values)
    skip_keys = {"_compliance_rules", "_compliance_list", "_section",
                 "custom_sections", "policy_title", "policy_purpose"}
    context_items = []
    for k, v in answers.items():
        if k in skip_keys or not v:
            continue
        label = k.replace("_", " ").title()
        if isinstance(v, list):
            v = ", ".join(str(i) for i in v)
        context_items.append(f"  - {label}: {v}")
    context_str = "\n".join(context_items) if context_items else "  (no additional context provided)"

    # Build mandatory substitution fields — these MUST appear verbatim in the output
    contact_email   = answers.get("contact_email", "")
    company_address = answers.get("company_address", "")
    dpo_name        = answers.get("dpo_name", "")
    jurisdiction    = answers.get("governing_law_jurisdiction", "")
    liability_cap   = answers.get("liability_cap", "")
    dispute_res     = answers.get("dispute_resolution", "")
    refund_policy   = answers.get("refund_policy", "")
    min_age         = answers.get("minimum_age", "18 years")
    service_type    = answers.get("service_type", "")

    mandatory_lines = []
    if contact_email:
        mandatory_lines.append(f"  ★ Contact / Legal Email: {contact_email}  ← USE THIS EXACT EMAIL, no placeholders")
    if company_address:
        mandatory_lines.append(f"  ★ Registered Address: {company_address}  ← USE THIS EXACT ADDRESS, no placeholders")
    if dpo_name:
        mandatory_lines.append(f"  ★ DPO Name: {dpo_name}  ← USE THIS EXACT NAME, no placeholders")
    if jurisdiction:
        mandatory_lines.append(f"  ★ Governing Jurisdiction: {jurisdiction}  ← USE THIS EXACT JURISDICTION, do NOT invent one")
    if liability_cap:
        mandatory_lines.append(f"  ★ Liability Cap: {liability_cap}")
    if dispute_res:
        mandatory_lines.append(f"  ★ Dispute Resolution Method: {dispute_res}")
    if refund_policy:
        mandatory_lines.append(f"  ★ Refund Policy: {refund_policy}")
    if min_age:
        mandatory_lines.append(f"  ★ Minimum Age: {min_age}")
    if service_type:
        mandatory_lines.append(f"  ★ Service Type: {service_type}")
    if website and website != "our website":
        mandatory_lines.append(f"  ★ Website URL: {website}  ← USE THIS EXACT URL, not '[Website URL]'")

    mandatory_block = (
        "\n══════════════════════\nMANDATORY FIELD VALUES (use verbatim — never use placeholders)\n══════════════════════\n"
        + "\n".join(mandatory_lines)
    ) if mandatory_lines else ""

    prompt = (
        f"You are a senior legal document drafter specialising in {policy_type.upper()} policies.\n"
        f"Your task: write ONLY the \"{section_label}\" section of a {policy_type.upper()} policy for {company_name}.\n\n"
        "══════════════════════════════════════════\n"
        "INSTRUCTION-FOLLOWING CONTRACT (CRITICAL)\n"
        "══════════════════════════════════════════\n"
        "• You MUST follow the Section Instruction EXACTLY as written.\n"
        "• You MUST follow the Output Format Rules EXACTLY.\n"
        f"• This is a {policy_type.upper()} document — do NOT call it by any other policy name.\n"
        "• Use EVERY mandatory field value exactly as given — NEVER output placeholder text like\n"
        "  [insert email], [Website URL], [registered address], Ms. Jane Doe, or similar.\n"
        "• Do NOT add commentary, preamble, or sign-off.\n"
        "• Do NOT reference other sections of the document.\n"
        "• Start the output with the actual policy text — first word, no delay.\n\n"
        f"{FORMATTING_RULES}\n"
        f"{mandatory_block}\n\n"
        "══════════════════════\n"
        "COMPANY CONTEXT\n"
        "══════════════════════\n"
        f"  - Company: {company_name}\n"
        f"  - Website / Service: {website}\n"
        f"{context_str}\n\n"
        "══════════════════════\n"
        "SECTION INSTRUCTION\n"
        "══════════════════════\n"
        f"{section_instruction}\n\n"
        "══════════════════════\n"
        "STYLE & LENGTH\n"
        "══════════════════════\n"
        f"Tone:   {tone_instruction}\n"
        f"Length: {length_instruction}\n"
        + (f"Compliance Requirements:\n{compliance_rules}\n" if compliance_rules.strip() else "")
        + f"\nBEGIN {section_label.upper()} CONTENT NOW:"
    )

    return prompt


def build_merge_prompt(sections: Dict[str, str], policy_type: str, company_name: str) -> str:
    """Build a prompt for the final document merge step."""
    sections_text = "\n\n---\n\n".join(
        f"[{k.upper()}]\n{v}" for k, v in sections.items()
    )
    return f"""You are a legal document formatter.
Combine these {policy_type.upper()} policy sections for {company_name} into a polished final document.
RULES:
- Add numbered section headings: 1. Introduction, 2. Data Collection, etc.
- Do NOT change the substance of any section
- Ensure smooth, professional transitions
- Output ONLY the final formatted document (no meta-commentary)

SECTIONS:
{sections_text}

OUTPUT THE COMPLETE {policy_type.upper()} POLICY DOCUMENT:"""