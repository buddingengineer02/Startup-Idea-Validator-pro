import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    ENV: str = "development"
    DATABASE_URL: str = "sqlite+aiosqlite:///./startup_validator.db"
    OPENROUTER_API_KEY: Optional[str] = None
    DEFAULT_MODEL: str = "deepseek/deepseek-chat:free"
    LANGCHAIN_API_KEY: Optional[str] = None
    JWT_SECRET: str = "supersecretjwtsecretkey123!startupvalidatorprointernship"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    
    # Storage Directories
    UPLOAD_DIR: str = "uploads"
    REPORT_DIR: str = "reports"
    CHROMA_DB_DIR: str = "chroma_db"
    LOGS_DIR: str = "logs"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
