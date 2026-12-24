from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Inclusive Accessibility Companion API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Add API keys here if you choose to integrate with real LLM APIs later.
    # OPENAI_API_KEY: str | None = None
    # GEMINI_API_KEY: str | None = None

    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
