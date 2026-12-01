import logging
import threading
from datetime import date, datetime, time, timedelta
from typing import Dict, List, Optional, Tuple
from zoneinfo import ZoneInfo

from app.core.config import settings
from app.db.database import SessionLocal
from app.models.event import Event
from app.models.push_subscription import PushReminderLog
from app.services.push_service import send_push_to_all

logger = logging.getLogger("toneleros.reminders")

_stop_event = threading.Event()
_scheduler_thread: Optional[threading.Thread] = None


def _get_tz() -> ZoneInfo:
    try:
        return ZoneInfo(settings.APP_TIMEZONE)
    except Exception:
        return ZoneInfo("UTC")


def _parse_hhmm(raw: Optional[str]) -> Optional[time]:
    if not raw or not isinstance(raw, str):
        return None
    try:
        parts = raw.strip().split(":")
        h, m = int(parts[0]), int(parts[1])
        if 0 <= h <= 23 and 0 <= m <= 59:
            return time(hour=h, minute=m)
    except Exception:
        return None
    return None


def _resolve_event_arrival_dt(ev: Event, tz: ZoneInfo) -> Tuple[datetime, str, str]:
    """Devuelve (event_datetime_tz, hora_llegada_display, target_key)."""
    ev_date = ev.fecha.date() if isinstance(ev.fecha, datetime) else ev.fecha
    t_llegada = _parse_hhmm(ev.hora_llegada)
    t_comienzo = _parse_hhmm(ev.hora_comienzo)

    # Si hora_llegada es válida y distinta de 00:00 (o comienzo también es 00:00), la usamos como referencia
    if t_llegada and (t_llegada != time(0, 0) or not t_comienzo or t_comienzo == time(0, 0)):
        chosen_time = t_llegada
    elif t_comienzo:
        chosen_time = t_comienzo
    else:
        chosen_time = time(12, 0)

    dt_local = datetime.combine(ev_date, chosen_time, tzinfo=tz)
    hora_label = chosen_time.strftime("%H:%M")
    target_key = dt_local.strftime("%Y-%m-%d %H:%M")
    return dt_local, hora_label, target_key


def _already_sent(db, event_id: int, reminder_type: str, target_key: str) -> bool:
    return (
        db.query(PushReminderLog)
        .filter(
            PushReminderLog.event_id == event_id,
            PushReminderLog.reminder_type == reminder_type,
            PushReminderLog.target_datetime == target_key,
        )
        .first()
        is not None
    )


def _mark_sent(db, event_id: int, reminder_type: str, target_key: str):
    log_entry = PushReminderLog(
        event_id=event_id,
        reminder_type=reminder_type,
        target_datetime=target_key,
    )
    db.add(log_entry)
    db.commit()


def check_and_send_reminders(now_local: Optional[datetime] = None) -> List[Dict]:
    """Comprueba eventos confirmados y envía avisos del día anterior y 2 horas antes."""
    tz = _get_tz()
    now = now_local.astimezone(tz) if now_local else datetime.now(tz)
    sent_events: List[Dict] = []

    db = SessionLocal()
    try:
        # Solo eventos confirmados y no archivados de hoy o futuro próximo
        today_start = datetime.combine(now.date(), time.min)
        upcoming = (
            db.query(Event)
            .filter(
                Event.estado == "CONFIRMADO",
                Event.archivado == False,
                Event.fecha >= today_start,
            )
            .all()
        )

        for ev in upcoming:
            ev_dt, hora_llegada_label, target_key = _resolve_event_arrival_dt(ev, tz)
            delta = ev_dt - now
            delta_minutes = delta.total_seconds() / 60.0
            url = f"/#/events?eventId={ev.id}"
            lugar = ev.direccion or "ubicación por confirmar"
            sonido = "🔊 Llevamos nuestro sonido" if ev.equipo else "🏠 Sonido del cliente"

            # 1) Aviso el DÍA ANTERIOR (desde las 10:00 del día previo al bolo)
            is_day_before = (ev_dt.date() - now.date()) == timedelta(days=1) and now.hour >= 10
            if is_day_before and not _already_sent(db, ev.id, "DAY_BEFORE", target_key):
                title = f"📅 Mañana hay bolo: {ev.tipo}"
                body = (
                    f"Mañana a las {hora_llegada_label} (llegada) en {lugar}. "
                    f"{sonido}. ¡A preparar todo!"
                )
                send_push_to_all(
                    title=title,
                    body=body,
                    url=url,
                    tag=f"reminder-day-{ev.id}",
                    extra_data={"event_id": ev.id, "kind": "reminder_day_before"},
                )
                _mark_sent(db, ev.id, "DAY_BEFORE", target_key)
                sent_events.append({"event_id": ev.id, "type": "DAY_BEFORE", "title": title})

            # 2) Aviso 2 HORAS ANTES de la hora de llegada (ventana 0 < min <= 125)
            if 0 < delta_minutes <= 125 and not _already_sent(db, ev.id, "TWO_HOURS_BEFORE", target_key):
                title = "🕺 ¡Ve vistiéndote que llegas tarde!!"
                body = (
                    f"En menos de 2h toca llegar a {lugar} "
                    f"(llegada {hora_llegada_label} · comienzo {ev.hora_comienzo or '--:--'}) — {ev.tipo} 🎸"
                )
                send_push_to_all(
                    title=title,
                    body=body,
                    url=url,
                    tag=f"reminder-2h-{ev.id}",
                    extra_data={"event_id": ev.id, "kind": "reminder_two_hours"},
                )
                _mark_sent(db, ev.id, "TWO_HOURS_BEFORE", target_key)
                sent_events.append({"event_id": ev.id, "type": "TWO_HOURS_BEFORE", "title": title})
    except Exception as e:
        logger.warning("Error comprobando recordatorios automáticos: %s", e)
    finally:
        db.close()

    return sent_events


def _loop(interval_seconds: int = 60):
    logger.info("Planificador de recordatorios Push iniciado (cada %ss).", interval_seconds)
    while not _stop_event.is_set():
        check_and_send_reminders()
        _stop_event.wait(interval_seconds)


def start_reminder_scheduler(interval_seconds: int = 60):
    global _scheduler_thread
    if _scheduler_thread and _scheduler_thread.is_alive():
        return
    _stop_event.clear()
    _scheduler_thread = threading.Thread(
        target=_loop, args=(interval_seconds,), name="toneleros-push-reminders", daemon=True
    )
    _scheduler_thread.start()


def stop_reminder_scheduler():
    _stop_event.set()
