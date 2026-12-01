from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.push_subscription import PushSubscription
from app.schemas.push_schema import (
    PushSubscribeRequest,
    PushSubscriptionResponse,
    PushTestRequest,
    PushUnsubscribeRequest,
)
from app.services.push_service import get_or_create_vapid_keys, send_push_to_all

router = APIRouter(prefix="/api/push", tags=["push"])


@router.get("/vapid-public-key")
def get_vapid_public_key():
    """Devuelve la clave pública VAPID para suscribir dispositivos desde el Service Worker."""
    public_key, _ = get_or_create_vapid_keys()
    return {"public_key": public_key}


@router.get("/status")
def get_push_status(db: Session = Depends(get_db)):
    """Devuelve el número de dispositivos actualmente suscritos."""
    count = db.query(PushSubscription).count()
    return {"subscriptions_count": count}


@router.post("/subscribe", response_model=PushSubscriptionResponse, status_code=status.HTTP_201_CREATED)
def subscribe_push(payload: PushSubscribeRequest, db: Session = Depends(get_db)):
    """Registra o actualiza una suscripción Web Push de un dispositivo."""
    existing = db.query(PushSubscription).filter(PushSubscription.endpoint == payload.endpoint).first()
    if existing:
        existing.p256dh = payload.keys.p256dh
        existing.auth = payload.keys.auth
        existing.device_label = payload.device_label or existing.device_label
        if payload.user_id is not None:
            existing.user_id = payload.user_id
        existing.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        return existing

    sub = PushSubscription(
        user_id=payload.user_id,
        endpoint=payload.endpoint,
        p256dh=payload.keys.p256dh,
        auth=payload.keys.auth,
        device_label=payload.device_label,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub


@router.delete("/subscribe", status_code=status.HTTP_204_NO_CONTENT)
def unsubscribe_push(payload: PushUnsubscribeRequest, db: Session = Depends(get_db)):
    """Elimina la suscripción Web Push de un dispositivo."""
    existing = db.query(PushSubscription).filter(PushSubscription.endpoint == payload.endpoint).first()
    if existing:
        db.delete(existing)
        db.commit()
    return


@router.post("/test")
def send_test_notification(payload: PushTestRequest = PushTestRequest()):
    """Envía una notificación push de prueba para comprobar el dispositivo."""
    result = send_push_to_all(
        title="🎸 ¡Toneleros listo para sonar!",
        body="Las notificaciones push funcionan perfectamente en este dispositivo.",
        url="/#/events",
        tag="toneleros-test",
        only_endpoint=payload.endpoint,
    )
    if result["sent"] == 0 and result["failed"] > 0:
        raise HTTPException(status_code=502, detail="No se pudo entregar la notificación de prueba.")
    return result
