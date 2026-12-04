from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    mqtt_host: str = "193.126.59.110"
    mqtt_port: int = 31883
    mqtt_user: str | None = None
    mqtt_pass: str | None = None
    mqtt_subscribe_topic: str = "#"

    # Prefixos monitorados, separados por vírgula; cada um vira um grupo exibido na tela.
    # Não precisam começar com "/" — o prefixo é comparado literalmente contra o tópico recebido.
    monitored_prefixes: str = (
        "/microprocessador_qavac_norteshopping,/microprocessador_utan_norteshopping,"
        "/microprocessador_ve_norteshopping,/microprocessador_meter_norteshopping,pge/tunel_vento"
    )

    stale_after_s: int = 120
    flush_interval_s: float = 2.0
    reset_on_start: bool = False
    report_timezone: str = "America/Sao_Paulo"
    db_path: str = "./data/mqtt_manager.db"

    @property
    def prefixes(self) -> list[str]:
        return [p.strip() for p in self.monitored_prefixes.split(",") if p.strip()]

    @field_validator("report_timezone")
    @classmethod
    def _validate_timezone(cls, v: str) -> str:
        try:
            ZoneInfo(v)
        except ZoneInfoNotFoundError as e:
            raise ValueError(f"REPORT_TIMEZONE inválido: {v!r} não é um fuso IANA conhecido (ex.: America/Sao_Paulo)") from e
        return v


@lru_cache
def get_settings() -> Settings:
    return Settings()
