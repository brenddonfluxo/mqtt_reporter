"""Exportação do relatório de devices em CSV e PDF (fpdf2)."""

import csv
import json
from datetime import datetime
from io import StringIO
from zoneinfo import ZoneInfo

from fpdf import FPDF

from app.schemas import DeviceGroupDTO

HEADERS = ["ID", "Grupo", "Tópico", "Último payload", "Comunicações", "Última comunicação"]

# Prefixos cujo nome de exibição não segue o padrão "microprocessador_X_...".
_GROUP_LABEL_OVERRIDES = {"pge/tunel_vento": "TÚNEL VENTO"}


def group_label(prefix: str) -> str:
    """'/microprocessador_qavac_norteshopping' -> 'QAVAC'"""
    if prefix in _GROUP_LABEL_OVERRIDES:
        return _GROUP_LABEL_OVERRIDES[prefix]
    parts = prefix.strip("/").split("_")
    return (parts[1] if len(parts) > 2 else prefix.strip("/")).upper()


def local_dt(iso: str, tz: str) -> str:
    return datetime.fromisoformat(iso).astimezone(ZoneInfo(tz)).strftime("%Y-%m-%d %H:%M:%S")


def compact(payload: str) -> str:
    try:
        return json.dumps(json.loads(payload), ensure_ascii=False)
    except ValueError:
        return payload


def build_csv(groups: list[DeviceGroupDTO], tz: str, generated_at: str, q: str) -> bytes:
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow([f"Relatório de devices - MQTT Manager - Gerado em {local_dt(generated_at, tz)} - Filtro: {q or '(nenhum)'}"])
    writer.writerow(HEADERS)
    for g in groups:
        for d in g.devices:
            writer.writerow([d.id, group_label(g.prefix), d.topic, compact(d.payload), d.count, local_dt(d.last_seen, tz)])
    return buf.getvalue().encode("utf-8-sig")  # BOM: acentos corretos ao abrir no Excel


def _latin1(text: str) -> str:
    """Fontes core do PDF só suportam Latin-1 (cobre os acentos do português)."""
    return text.encode("latin-1", "replace").decode("latin-1")


def build_pdf(groups: list[DeviceGroupDTO], tz: str, generated_at: str, q: str) -> bytes:
    pdf = FPDF(orientation="L", format="A4")
    pdf.set_auto_page_break(True, margin=12)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 15)
    pdf.cell(text=_latin1("MQTT Manager - Relatório de devices"), new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", size=9)
    pdf.cell(
        text=_latin1(f"Gerado em {local_dt(generated_at, tz)}  |  Filtro: {q or '(nenhum)'}"),
        new_x="LMARGIN",
        new_y="NEXT",
    )
    pdf.ln(3)

    for g in groups:
        pdf.set_font("Helvetica", "B", 11)
        title = f"{group_label(g.prefix)}  ({len(g.devices)} devices)  {g.prefix}"
        pdf.cell(text=_latin1(title), new_x="LMARGIN", new_y="NEXT")
        pdf.set_font("Helvetica", size=8)
        if not g.devices:
            pdf.cell(text="Nenhum device.", new_x="LMARGIN", new_y="NEXT")
            pdf.ln(3)
            continue
        with pdf.table(
            col_widths=(40, 95, 82, 20, 40),
            text_align=("LEFT", "LEFT", "LEFT", "RIGHT", "LEFT"),
            line_height=4.5,
        ) as table:
            head = table.row()
            for h in ("ID", "Tópico", "Último payload", "Comunic.", "Última comunicação"):
                head.cell(_latin1(h))
            for d in g.devices:
                row = table.row()
                row.cell(_latin1(d.id))
                row.cell(_latin1(d.topic))
                row.cell(_latin1(compact(d.payload)[:140]))
                row.cell(str(d.count))
                row.cell(local_dt(d.last_seen, tz))
        pdf.ln(4)

    return bytes(pdf.output())
