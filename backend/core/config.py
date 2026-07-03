from pydantic_settings import BaseSettings
from pathlib import Path
import os


class Settings(BaseSettings):
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    APP_NAME: str = "Policy Ollama"
    ENV: str = "development"

    OLLAMA_URL: str = "http://localhost:11434"
    DEFAULT_MODEL: str = "qwen2.5:7b"
    OLLAMA_TIMEOUT: int = 600  # 10 min — needed for full policy doc generation
    OLLAMA_RETRIES: int = 3

    BASE_DIR: Path = Path(__file__).parent.parent
    PROJECTS_DIR: Path = Path(__file__).parent.parent / "projects"
    LOGS_DIR: Path = Path(__file__).parent.parent / "logs"

    class Config:
        env_file = ".env"


settings = Settings()

# Ensure dirs exist
settings.PROJECTS_DIR.mkdir(exist_ok=True)
settings.LOGS_DIR.mkdir(exist_ok=True)