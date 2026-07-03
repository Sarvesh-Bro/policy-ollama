import asyncio
import json
from datetime import datetime
from typing import Dict, Any, List, Optional, AsyncGenerator
from pathlib import Path

from core.constants import TEMPLATE_SECTIONS, SECTION_LABELS
from engines.rule_engine import apply_rules
from engines.prompt_engine import build_prompt, build_merge_prompt
from engines.generation_engine import generate_text, stream_generate
from engines.response_cleaner import clean_response as cleaner_clean_response
from services.storage_service import save_section, save_policy_output, load_project_answers
from services.log_service import log_event


async def generate_policy_streaming(
    project_name: str,
    policy_type: str,
    answers: Dict[str, Any],
    tone: str = "formal",
    length: str = "medium",
    sections: Optional[List[str]] = None
) -> AsyncGenerator[str, None]:
    """
    Master streaming generator. Yields SSE-formatted events.
    Flow: sections -> rule_engine -> prompt_engine -> ollama -> storage
    """
    target_sections = sections or TEMPLATE_SECTIONS.get(policy_type, [])

    # For custom policy type: build sections from answers['custom_sections']
    if policy_type == 'custom' and not sections:
        custom_sec_names = answers.get('custom_sections', ['Introduction', 'Policy Details', 'Contact'])
        target_sections = [s.lower().replace(' ', '_').replace('-', '_') for s in custom_sec_names]
        # Dynamically build SECTION_LABELS mapping for this run
        for key, label in zip(target_sections, custom_sec_names):
            SECTION_LABELS[key] = label
    total = len(target_sections)
    all_sections: Dict[str, str] = {}
    
    # Signal start
    yield _sse_event("start", {
        "project": project_name,
        "policy_type": policy_type,
        "total_sections": total,
        "sections": [SECTION_LABELS.get(s, s) for s in target_sections],
        "sections_keys": target_sections
    })
    
    log_event(project_name, f"Starting {policy_type} generation — {total} sections")
    
    for idx, section in enumerate(target_sections):
        section_label = SECTION_LABELS.get(section, section.replace("_", " ").title())
        
        # Notify frontend which section is starting
        yield _sse_event("section_start", {
            "section": section,
            "label": section_label,
            "index": idx,
            "total": total
        })
        
        try:
            # Apply compliance rules
            enriched_answers = apply_rules(answers, section, policy_type)
            
            # Build prompt
            prompt = build_prompt(section, policy_type, enriched_answers, tone, length)
            
            # Stream tokens for this section
            section_text = ""
            async for token in stream_generate(prompt):
                section_text += token
                yield _sse_event("token", {"token": token, "section": section})
            
            # Clean and save
            # clean_response now comes from response_cleaner
            clean_text = cleaner_clean_response(section_text)
            all_sections[section] = clean_text
            
            # Save to disk
            save_section(project_name, policy_type, section, clean_text)
            
            yield _sse_event("section_done", {
                "section": section,
                "label": section_label,
                "index": idx,
                "content_length": len(clean_text)
            })
            
            log_event(project_name, f"Section '{section}' completed ({len(clean_text)} chars)")
            
        except Exception as e:
            error_msg = str(e)
            yield _sse_event("section_error", {
                "section": section,
                "error": error_msg
            })
            log_event(project_name, f"ERROR in section '{section}': {error_msg}")
            all_sections[section] = f"[Error generating this section: {error_msg}]"
    
    # Generate merged final document
    yield _sse_event("merging", {"message": "Combining all sections..."})
    
    try:
        merged = _merge_sections(all_sections, policy_type, answers.get("company_name", "Company"))
        
        # Save complete output
        save_policy_output(project_name, policy_type, all_sections, merged)
        
        yield _sse_event("complete", {
            "project": project_name,
            "policy_type": policy_type,
            "sections_count": len(all_sections),
            "total_chars": len(merged),
            "completed_at": datetime.now().isoformat()
        })
        
        log_event(project_name, f"Policy generation complete — {len(merged)} chars total")
        
    except Exception as e:
        yield _sse_event("error", {"message": f"Merge failed: {str(e)}"})


def _merge_sections(
    sections: Dict[str, str],
    policy_type: str,
    company_name: str
) -> str:
    """Merge sections into a clean formatted document."""
    lines = []
    policy_title = _get_policy_title(policy_type, company_name)
    lines.append(policy_title)
    lines.append(f"Last Updated: {datetime.now().strftime('%B %d, %Y')}")
    lines.append("")
    
    for i, (section, content) in enumerate(sections.items(), 1):
        label = SECTION_LABELS.get(section, section.replace("_", " ").title())
        lines.append(f"{i}. {label}")
        lines.append("-" * 40)
        lines.append(content.strip())
        lines.append("")
    
    return "\n".join(lines)


def _get_policy_title(policy_type: str, company_name: str) -> str:
    titles = {
        "privacy": f"Privacy Policy — {company_name}",
        "terms": f"Terms and Conditions — {company_name}",
        "cookie": f"Cookie Policy — {company_name}",
        "gdpr": f"GDPR Privacy Notice — {company_name}",
        "ccpa": f"California Consumer Privacy Act (CCPA) Notice — {company_name}",
        "eula": f"End User License Agreement (EULA) — {company_name}",
    }
    return titles.get(policy_type, f"{policy_type.upper()} Policy — {company_name}")


def _sse_event(event_type: str, data: dict) -> str:
    """Format as SSE event."""
    return f"event: {event_type}\ndata: {json.dumps(data)}\n\n"


async def get_policy_analysis(
    project_name: str,
    policy_type: str,
    answers: dict,
    generated_sections: list,
) -> dict:
    """Return GRC analysis: compliance coverage + missing clause suggestions."""
    from engines.rule_engine import (
        detect_compliance_requirements,
        compute_compliance_coverage,
        suggest_missing_clauses,
        classify_data_risk,
    )
    compliance_list = detect_compliance_requirements(answers)
    coverage = compute_compliance_coverage(generated_sections, compliance_list, policy_type)
    suggestions = suggest_missing_clauses(answers, policy_type, compliance_list)
    data_risk = classify_data_risk(answers.get("data_types", []))
    return {
        "compliance_list": compliance_list,
        "coverage": coverage,
        "suggestions": suggestions,
        "data_risk": data_risk,
    }
