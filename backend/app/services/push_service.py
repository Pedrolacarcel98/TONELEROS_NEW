import base64
import json
import logging
import os
from datetime import date, datetime
from typing import Dict, Optional, Tuple

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from app.core.config import get_data_dir, settings
from app.db.database import SessionLocal
from app.models.push_subscription import PushSubscription

logger = logging.getLogger("toneleros.push")

try:
    from pywebpush import WebPushException, webpush
except ImportError:  # pragma: no cover - entornos locales sin pywebpush instalado
    WebPushException = Exception
    webpush = None

_VAPID_CACHE: Optional[Tuple[str, str]] = None

MESES_ES = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic",
]


def _format_fecha_es(fecha_val) -> str:
    if isinstance(fecha_val, datetime):
        d = fecha_val.date()
    elif isinstance(fecha_val, date):
        d = fecha_val
    elif isinstance(fecha_val, str) and len(fecha_val) >= 10:
        try:
            d = date.fromisoformat(fecha_val[:10])
        except ValueError:
            return fecha_val
    else:
        return str(fecha_val)
    return f"{d.day:02d} {MESES_ES[d.month - 1]} {d.year}"


def _generate_vapid_keypair() -> Tuple[str, str]:
    """Genera un par de claves ECDSA P-256 en formato URL-safe Base64 (estándar VAPID)."""
    private_key = ec.generate_private_key(ec.SECP256R1())
    raw_pub = private_key.public_key().public_bytes(
        encoding=serialization.Encoding.X962,
        format=serialization.PublicFormat.UncompressedPoint,
    )
    raw_priv = private_key.private_numbers().private_value.to_bytes(32, "big")
    pub_b64 = base64.urlsafe_b64encode(raw_pub).rstrip(b"=").decode("ascii")
    priv_b64 = base64.urlsafe_b64encode(raw_priv).rstrip(b"=").decode("ascii")
    return pub_b64, priv_b64


def get_or_create_vapid_keys() -> Tuple[str, str]:
    """Devuelve (public_key, private_key). Usa variables de entorno o persiste en <data_dir>/vapid_keys.json."""
    global _VAPID_CACHE
    if settings.VAPID_PUBLIC_KEY.strip() and settings.VAPID_PRIVATE_KEY.strip():
        return settings.VAPID_PUBLIC_KEY.strip(), settings.VAPID_PRIVATE_KEY.strip()

    if _VAPID_CACHE is not None:
        return _VAPID_CACHE

    key_file = os.path.join(get_data_dir(), "vapid_keys.json")
    if os.path.isfile(key_file):
        try:
            with open(key_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            if data.get("public_key") and data.get("private_key"):
                _VAPID_CACHE = (data["public_key"], data["private_key"])
                return _VAPID_CACHE
        except Exception as e:
            logger.warning("No se pudo leer %s (%s); se regenerarán claves VAPID.", key_file, e)

    pub_b64, priv_b64 = _generate_vapid_keypair()
    try:
        os.makedirs(os.path.dirname(key_file), exist_ok=True)
        with open(key_file, "w", encoding="utf-8") as f:
            json.dump(
                {
                    "public_key": pub_b64,
                    "private_key": priv_b64,
                    "created_at": datetime.utcnow().isoformat(),
                },
                f,
                indent=2,
            )
    except OSError as e:
        logger.warning("No se pudo guardar %s: %s", key_file, e)

    _VAPID_CACHE = (pub_b64, priv_b64)
    return _VAPID_CACHE


def reset_vapid_cache():
    """Limpia la caché en memoria (útil en tests)."""
    global _VAPID_CACHE
    _VAPID_CACHE = None


def send_push_to_all(
    title: str,
    body: str,
    url: str = "/#/events",
    tag: Optional[str] = None,
    extra_data: Optional[Dict] = None,
    only_endpoint: Optional[str] = None,
) -> Dict[str, int]:
    """Envía una notificación Web Push a todas las suscripciones activas (o a un endpoint concreto)."""
    if webpush is None:
        logger.warning("pywebpush no está instalado; notificación omitida: %s", title)
        return {"sent": 0, "failed": 0, "removed": 0}

    _, priv_key = get_or_create_vapid_keys()
    claim_email = settings.VAPID_CLAIM_EMAIL or "mailto:admin@toneleros.in"
    if not claim_email.startswith("mailto:"):
        claim_email = f"mailto:{claim_email}"

    payload = json.dumps(
        {
            "title": title,
            "body": body,
            "icon": "/icons/icon-192.png",
            "badge": "/icons/badge-72.png",
            "url": url,
            "tag": tag or f"toneleros-{int(datetime.utcnow().timestamp())}",
            "data": extra_data or {},
        },
        ensure_ascii=False,
    )

    sent = 0
    failed = 0
    removed = 0

    db = SessionLocal()
    try:
        query = db.query(PushSubscription)
        if only_endpoint:
            query = query.filter(PushSubscription.endpoint == only_endpoint)
        subs = query.all()
        if not subs:
            return {"sent": 0, "failed": 0, "removed": 0}

        stale_ids = []
        for sub in subs:
            sub_info = {
                "endpoint": sub.endpoint,
                "keys": {"p256dh": sub.p256dh, "auth": sub.auth},
            }
            try:
                webpush(
                    subscription_info=sub_info,
                    data=payload,
                    vapid_private_key=priv_key,
                    vapid_claims={"sub": claim_email},
                    ttl=86400,
                )
                sent += 1
            except WebPushException as exc:
                status_code = getattr(getattr(exc, "response", None), "status_code", None)
                if status_code in (404, 410):
                    stale_ids.append(sub.id)
                    removed += 1
                else:
                    failed += 1
                    logger.warning("Error WebPush (%s) hacia %s: %s", status_code, sub.endpoint[:48], exc)
            except Exception as exc:
                failed += 1
                logger.warning("Error inesperado enviando WebPush: %s", exc)

        if stale_ids:
            db.query(PushSubscription).filter(PushSubscription.id.in_(stale_ids)).delete(
                synchronize_session=False
            )
            db.commit()
    finally:
        db.close()

    return {"sent": sent, "failed": failed, "removed": removed}


def build_event_snapshot(ev) -> Dict:
    """Extrae un dict plano del evento ORM para pasarlo seguro a BackgroundTasks tras cerrar la sesión."""
    return {
        "id": ev.id,
        "tipo": ev.tipo,
        "fecha": ev.fecha,
        "hora_comienzo": ev.hora_comienzo,
        "hora_llegada": ev.hora_llegada,
        "direccion": ev.direccion,
        "pContacto": ev.pContacto,
        "presupuesto": ev.presupuesto,
        "senal": ev.senal,
        "senal_repartida": bool(ev.senal_repartida),
        "cobrador": ev.cobrador,
        "equipo": bool(ev.equipo),
        "estado": ev.estado,
    }


def notify_event_created(ev_data: Dict):
    """Notifica al crear un evento (tanto en NEGOCIACION como CONFIRMADO)."""
    fecha_es = _format_fecha_es(ev_data["fecha"])
    url = f"/#/events?eventId={ev_data['id']}"
    hora = ev_data.get("hora_comienzo") or "--:--"
    lugar = ev_data.get("direccion") or "Sin dirección"
    ppto = ev_data.get("presupuesto") or 0

    if ev_data.get("estado") == "NEGOCIACION":
        send_push_to_all(
            title="🤝 Nuevo evento en negociación",
            body=f"{ev_data['tipo']} · {fecha_es} ({hora}) en {lugar} — {ppto} €",
            url=url,
            tag=f"event-neg-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "event_negotiation"},
        )
    else:
        send_push_to_all(
            title="🎸 ¡Nuevo bolo confirmado!",
            body=f"{ev_data['tipo']} · {fecha_es} ({hora}) en {lugar} — {ppto} €",
            url=url,
            tag=f"event-conf-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "event_confirmed"},
        )

    if ev_data.get("senal_repartida"):
        send_push_to_all(
            title="💸 Señal repartida",
            body=f"Señal de {ev_data.get('senal', 0)} € repartida ({ev_data['tipo']} · {fecha_es}) — Cobrador: {ev_data.get('cobrador') or 'Grupo'}",
            url=url,
            tag=f"event-senal-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "senal_repartida"},
        )


def notify_event_updated(ev_data: Dict, confirmed_now: bool, senal_repartida_now: bool):
    """Notifica confirmación, reparto de señal o edición general de un evento."""
    fecha_es = _format_fecha_es(ev_data["fecha"])
    url = f"/#/events?eventId={ev_data['id']}"
    lugar = ev_data.get("direccion") or "Sin dirección"
    ppto = ev_data.get("presupuesto") or 0

    if confirmed_now:
        send_push_to_all(
            title="✅ ¡Bolo confirmado!",
            body=f"{ev_data['tipo']} · {fecha_es} en {lugar} ya está CONFIRMADO ({ppto} €)",
            url=url,
            tag=f"event-conf-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "event_confirmed"},
        )

    if senal_repartida_now:
        send_push_to_all(
            title="💸 Señal repartida",
            body=f"Señal de {ev_data.get('senal', 0)} € repartida ({ev_data['tipo']} · {fecha_es}) — Cobrador: {ev_data.get('cobrador') or 'Grupo'}",
            url=url,
            tag=f"event-senal-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "senal_repartida"},
        )

    if not confirmed_now and not senal_repartida_now:
        send_push_to_all(
            title="✏️ Evento editado",
            body=f"Se ha actualizado {ev_data['tipo']} ({fecha_es} · {lugar})",
            url=url,
            tag=f"event-edit-{ev_data['id']}",
            extra_data={"event_id": ev_data["id"], "kind": "event_edited"},
        )
