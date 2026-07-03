import subprocess
import httpx
import asyncio
import json
from typing import Optional
from core.config import settings


async def is_ollama_running() -> bool:
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            r = await client.get(f"{settings.OLLAMA_URL}/api/tags")
            return r.status_code == 200
    except Exception:
        return False


def is_ollama_installed() -> bool:
    try:
        result = subprocess.run(
            ["ollama", "--version"],
            capture_output=True, text=True, timeout=5
        )
        return result.returncode == 0
    except Exception:
        return False


async def list_models() -> list[str]:
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(f"{settings.OLLAMA_URL}/api/tags")
            if r.status_code == 200:
                data = r.json()
                return [m["name"] for m in data.get("models", [])]
    except Exception:
        pass
    return []


async def is_model_available(model_name: Optional[str] = None) -> bool:
    model = model_name or settings.DEFAULT_MODEL
    models = await list_models()
    # Check exact or prefix match (e.g. "qwen2.5:7b" matches "qwen2.5:7b")
    return any(m == model or m.startswith(model.split(":")[0]) for m in models)


async def pull_model(model_name: Optional[str] = None) -> dict:
    model = model_name or settings.DEFAULT_MODEL
    try:
        proc = await asyncio.create_subprocess_exec(
            "ollama", "pull", model,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE
        )
        stdout, stderr = await proc.communicate()
        if proc.returncode == 0:
            return {"success": True, "message": f"Model {model} pulled successfully"}
        return {"success": False, "message": stderr.decode()}
    except Exception as e:
        return {"success": False, "message": str(e)}


async def get_status() -> dict:
    installed = is_ollama_installed()
    running = await is_ollama_running() if installed else False
    models = await list_models() if running else []
    model_ready = await is_model_available() if running else False

    if not installed:
        status = "NOT_INSTALLED"
        color = "red"
    elif not running:
        status = "NOT_RUNNING"
        color = "yellow"
    elif not model_ready:
        status = "MODEL_MISSING"
        color = "yellow"
    else:
        status = "READY"
        color = "green"

    return {
        "status": status,
        "color": color,
        "installed": installed,
        "running": running,
        "models": models,
        "default_model": settings.DEFAULT_MODEL,
        "model_ready": model_ready
    }
