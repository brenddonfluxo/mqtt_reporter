from datetime import UTC, datetime

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse, Response

from app.mqtt_service import utc_iso
from app.reports import build_csv, build_pdf
from app.schemas import DevicesDTO, HealthDTO

router = APIRouter(prefix="/api")


@router.get("/ping")
def ping() -> dict:
    """Liveness da API (healthcheck do Docker); não depende do broker MQTT."""
    return {"ok": True}


@router.get("/health", response_model=HealthDTO)
def health(request: Request) -> JSONResponse:
    """200 = conectado ao broker; 503 = sem conexão (o corpo é o mesmo)."""
    h = request.app.state.mqtt.health()
    return JSONResponse(h.model_dump(), status_code=200 if h.connected else 503)


@router.get("/devices", response_model=DevicesDTO)
def devices(request: Request, q: str = Query("", description="filtra por ID, tópico ou payload")) -> DevicesDTO:
    s, repo = request.app.state.settings, request.app.state.repo
    groups = repo.list_devices(s.prefixes, q)
    return DevicesDTO(version=repo.stats(s.prefixes)[0], generated_at=utc_iso(), groups=groups)


def _report(request: Request, q: str, fmt: str) -> Response:
    s, repo = request.app.state.settings, request.app.state.repo
    groups = repo.list_devices(s.prefixes, q)
    generated = utc_iso()
    if fmt == "csv":
        body, media = build_csv(groups, s.report_timezone, generated, q), "text/csv"
    else:
        body, media = build_pdf(groups, s.report_timezone, generated, q), "application/pdf"
    name = f"relatorio_devices_{datetime.now(UTC):%Y%m%d_%H%M%S}.{fmt}"
    return Response(body, media_type=media, headers={"Content-Disposition": f'attachment; filename="{name}"'})


@router.get("/report/csv")
def report_csv(request: Request, q: str = "") -> Response:
    return _report(request, q, "csv")


@router.get("/report/pdf")
def report_pdf(request: Request, q: str = "") -> Response:
    return _report(request, q, "pdf")
