from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    # Database
    database_url: str = "sqlite:///./novel_writer.db"
    
    # Application
    app_name: str = "Novel Writer Agentic Team"
    debug: bool = True
    
    # Paths
    exports_dir: Path = Path("exports")
    
    # Default writing settings
    default_chapter_word_count: int = 3000
    default_writing_style: str = "narrative"
    
    # API Key encryption
    encryption_key: str = "novel-writer-secret-key-change-in-prod"
    
    class Config:
        env_file = ".env"


settings = Settings()
