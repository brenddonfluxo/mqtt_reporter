import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.mqtt_service import MqttService
from app.repository import Repository
from app.routes import router

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s [%(name)s] %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    repo = Repository(settings.db_path, reset=settings.reset_on_start)
    mqtt = MqttService(settings, repo)
    app.state.settings, app.state.repo, app.state.mqtt = settings, repo, mqtt
    mqtt.start()
    yield
    mqtt.stop()
    repo.close()


app = FastAPI(
    title="MQTT Manager API",
    version="0.1.0",
    description="Escuta o broker MQTT (somente leitura), guarda o estado atual no SQLite e gera relatórios.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)
