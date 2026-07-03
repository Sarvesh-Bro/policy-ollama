import json
import shutil
from pathlib import Path
from datetime import datetime
from typing import Dict, Any, Optional
from core.config import settings


def _project_path(project_name: str) -> Path:
    return settings.PROJECTS_DIR / project_name


def create_project_dir(project_name: str, policy_type: str, metadata: dict):
    base = _project_path(project_name)
    (base / "inputs").mkdir(parents=True, exist_ok=True)
    (base / "outputs" / policy_type).mkdir(parents=True, exist_ok=True)
    (base / "exports").mkdir(parents=True, exist_ok=True)
    (base / "logs").mkdir(parents=True, exist_ok=True)
    (base / "versions").mkdir(parents=True, exist_ok=True)
    
    config = {
        "project_name": project_name,
        "policy_type": policy_type,
        "created_at": datetime.now().isoformat(),
        "status": "created",
        **metadata
    }
    write_json(base / "config.json", config)
    return config


def save_answers(project_name: str, policy_type: str, answers: dict):
    base = _project_path(project_name)
    path = base / "inputs" / f"{policy_type}_answers.json"
    write_json(path, {"answers": answers, "saved_at": datetime.now().isoformat()})


def load_project_answers(project_name: str, policy_type: str) -> dict:
    path = _project_path(project_name) / "inputs" / f"{policy_type}_answers.json"
    if path.exists():
        data = read_json(path)
        return data.get("answers", {})
    return {}


def save_section(project_name: str, policy_type: str, section: str, content: str):
    path = _project_path(project_name) / "outputs" / policy_type / f"{section}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    write_json(path, {
        "section": section,
        "content": content,
        "generated_at": datetime.now().isoformat()
    })


def save_policy_output(project_name: str, policy_type: str, sections: Dict[str, str], merged: str):
    base = _project_path(project_name) / "outputs" / policy_type
    
    # Save complete JSON
    write_json(base / "complete.json", {
        "sections": sections,
        "merged": merged,
        "generated_at": datetime.now().isoformat()
    })
    
    # Save plain text
    (base / "policy.txt").write_text(merged, encoding="utf-8")
    
    # Update project config status
    config_path = _project_path(project_name) / "config.json"
    if config_path.exists():
        config = read_json(config_path)
        config["status"] = "completed"
        config["completed_at"] = datetime.now().isoformat()
        write_json(config_path, config)
    
    # Version snapshot
    version_dir = _project_path(project_name) / "versions"
    version_num = len(list(version_dir.glob("v*"))) + 1
    v_dir = version_dir / f"v{version_num}"
    v_dir.mkdir(exist_ok=True)
    (v_dir / "policy.txt").write_text(merged, encoding="utf-8")
    write_json(v_dir / "sections.json", sections)


def load_policy_output(project_name: str, policy_type: str) -> Optional[dict]:
    path = _project_path(project_name) / "outputs" / policy_type / "complete.json"
    if path.exists():
        return read_json(path)
    return None


def list_projects() -> list:
    projects = []
    if not settings.PROJECTS_DIR.exists():
        return projects
    for p in settings.PROJECTS_DIR.iterdir():
        if p.is_dir():
            config_path = p / "config.json"
            if config_path.exists():
                config = read_json(config_path)
                projects.append(config)
    return sorted(projects, key=lambda x: x.get("created_at", ""), reverse=True)


def delete_project(project_name: str) -> bool:
    path = _project_path(project_name)
    if path.exists() and path.is_dir():
        shutil.rmtree(path)
        return True
    return False


def get_project_config(project_name: str) -> Optional[dict]:
    path = _project_path(project_name) / "config.json"
    if path.exists():
        return read_json(path)
    return None


def write_json(path: Path, data: dict):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def read_json(path: Path) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)
