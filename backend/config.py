import os
from typing import Optional

class Settings:
    """Application settings"""

    # AI Service Configuration
    # Anthropic Configuration (deprecated)
    ANTHROPIC_API_KEY: Optional[str] = os.getenv("ANTHROPIC_API_KEY")
    
    # Qwen Configuration (recommended)
    QWEN_API_KEY: Optional[str] = os.getenv("QWEN_API_KEY")
    AI_MODEL: str = os.getenv("AI_MODEL", "qwen3-max")
    AI_MAX_TOKENS: int = int(os.getenv("AI_MAX_TOKENS", "8192"))
    AI_TEMPERATURE: float = float(os.getenv("AI_TEMPERATURE", "0.7"))
    
    # API Base URL for Qwen
    QWEN_API_BASE: str = os.getenv("QWEN_API_BASE", "https://dashscope.aliyuncs.com/api/v1")

    # File Upload Configuration
    MAX_UPLOAD_SIZE: int = int(os.getenv("MAX_UPLOAD_SIZE", "10485760"))  # 10MB
    ALLOWED_EXTENSIONS: list = os.getenv("ALLOWED_EXTENSIONS", "docx,pdf,md,mps,lp").split(",")

    # Database Configuration
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./data/app.db")

    # Application Configuration
    DEBUG: bool = os.getenv("DEBUG", "False").lower() == "true"

    @classmethod
    def validate(cls):
        """Validate required settings"""
        if not cls.QWEN_API_KEY and not cls.ANTHROPIC_API_KEY:
            print("Warning: No AI API key set. AI features will not work.")
        elif cls.QWEN_API_KEY:
            print(f"Using Qwen model: {cls.AI_MODEL}")
        else:
            print("Using Anthropic Claude (fallback)")
        return True

settings = Settings()
settings.validate()
