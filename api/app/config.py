from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Empty values count as unset, because Compose passes missing variables as empty strings.
    model_config = SettingsConfigDict(env_file=".env", env_ignore_empty=True, extra="ignore")

    database_url: str

    # Set both of these when the app is behind Cloudflare Access, or dev_user_email when it isn't.
    access_team_domain: str | None = None
    access_aud: str | None = None
    dev_user_email: str | None = None

    # Comma separated. Only needed when the frontend is served from somewhere else, such as Vite's dev server.
    cors_origins: str = ""

    # The built frontend, and the values that are filled into it at startup.
    frontend_dir: str | None = None
    oauth_client_id: str = ""
    allowed_user_emails: str = ""

    # Only used by the calendar job.
    google_credentials_b64: str | None = None
    google_calendar_id: str | None = None

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
