import json
from pathlib import Path
from typing import Dict, Any, List

MCQ_DIR = Path(__file__).parent.parent / "mcq" / "questions"


def get_questions(policy_type: str) -> list:
    """Load MCQ questions for a policy type."""
    # Custom policy uses its own wizard — no MCQ file needed
    if policy_type == 'custom':
        return []

    path = MCQ_DIR / f"{policy_type}.json"

    # Fallback to privacy questions if type not found
    if not path.exists():
        path = MCQ_DIR / "privacy.json"

    if not path.exists():
        return []

    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def filter_applicable_questions(questions: list, current_answers: Dict[str, Any]) -> list:
    """Filter questions based on depends_on conditions."""
    result = []
    for q in questions:
        dep = q.get("depends_on")
        if dep:
            answer_key = dep.get("key")
            expected = dep.get("value")
            if current_answers.get(answer_key) != expected:
                continue
        result.append(q)
    return result


def validate_answers(questions: list, answers: Dict[str, Any]) -> Dict[str, Any]:
    """Validate and normalize MCQ answers. Returns {valid: bool, errors: list, normalized: dict}."""
    errors = []
    normalized = {}
    
    for q in questions:
        key = q["key"]
        required = q.get("required", False)
        q_type = q.get("type", "text")
        value = answers.get(key)
        
        # Check depends_on — skip validation if condition not met
        dep = q.get("depends_on")
        if dep:
            dep_val = answers.get(dep["key"])
            if dep_val != dep["value"]:
                continue
        
        # Required check
        if required and (value is None or value == "" or value == []):
            errors.append(f"'{q.get('question', key)}' is required.")
            continue
        
        if value is None:
            continue
        
        # Type normalization
        if q_type == "boolean":
            if isinstance(value, str):
                normalized[key] = value.lower() in ("true", "yes", "1")
            else:
                normalized[key] = bool(value)
        elif q_type == "multi_select":
            if isinstance(value, str):
                normalized[key] = [v.strip() for v in value.split(",") if v.strip()]
            elif isinstance(value, list):
                normalized[key] = value
            else:
                normalized[key] = [str(value)]
            # Format as readable string for prompts
            normalized[f"{key}_str"] = ", ".join(normalized[key])
        else:
            normalized[key] = str(value).strip()
    
    # Copy any extra keys not in questions
    for k, v in answers.items():
        if k not in normalized:
            normalized[k] = v
    
    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "normalized": normalized
    }


def build_context_summary(answers: Dict[str, Any]) -> str:
    """Build a human-readable context summary from answers."""
    lines = []
    for k, v in answers.items():
        if k.startswith("_") or k.endswith("_str"):
            continue
        if v:
            label = k.replace("_", " ").title()
            if isinstance(v, list):
                lines.append(f"{label}: {', '.join(str(i) for i in v)}")
            else:
                lines.append(f"{label}: {v}")
    return "\n".join(lines)
