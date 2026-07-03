from pathlib import Path
from datetime import datetime
from core.config import settings


def log_event(project_name: str, message: str, level: str = "INFO"):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{timestamp}] [{level}] [{project_name}] {message}\n"
    
    # App-level log
    app_log = settings.LOGS_DIR / "app.log"
    with open(app_log, "a", encoding="utf-8") as f:
        f.write(line)
    
    # Project-level log
    proj_log = settings.PROJECTS_DIR / project_name / "logs" / "activity.log"
    if proj_log.parent.exists():
        with open(proj_log, "a", encoding="utf-8") as f:
            f.write(line)


def get_logs(project_name: str = None, lines: int = 100) -> list:
    if project_name:
        log_path = settings.PROJECTS_DIR / project_name / "logs" / "activity.log"
    else:
        log_path = settings.LOGS_DIR / "app.log"
    
    if not log_path.exists():
        return []
    
    with open(log_path, "r", encoding="utf-8") as f:
        all_lines = f.readlines()
    
    return [l.strip() for l in all_lines[-lines:]]
