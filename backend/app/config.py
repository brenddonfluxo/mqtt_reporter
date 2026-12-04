from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    mqtt_host: str = "193.126.59.110"
    mqtt_port: int = 31883
    mqtt_user: str | None = None
    mqtt_pass: str | None = None
    mqtt_subscribe_topic: str = "#"

    # Prefixos COM a barra inicial, separados por vírgula
    monitored_prefixes: str = (
        "/microprocessador_qavac_norteshopping,/microprocessador_utan_norteshopping,"
        "/microprocessador_ve_norteshopping,/microprocessador_meter_norteshopping"
    )

    stale_after_s: int = 120
    flush_interval_s: float = 2.0
    reset_on_start: bool = False
    report_timezone: str = "America/Bahia"
    db_path: str = "./data/mqtt_manager.db"

    @property
    def prefixes(self) -> list[str]:
        return [p.strip() for p in self.monitored_prefixes.split(",") if p.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
