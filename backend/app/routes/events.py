from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.db.database import get_db
from app.models.event import Event
from app.schemas.event_schema import EventCreate, EventResponse
from app.services.push_service import (
    build_event_snapshot,
    notify_event_created,
    notify_event_updated,
)

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("/", response_model=List[EventResponse])
def list_events(history: bool = False, all_events: bool = False, db: Session = Depends(get_db)):
    if all_events:
        return db.query(Event).order_by(Event.fecha.asc()).all()
    """
    Return events.
    - If history=False (default): Returns upcoming events (fecha >= today) and not archived.
    - If history=True: Returns past events (fecha < today) or already archived ones.
    """
    now = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)

    if history:
        events = db.query(Event).filter(
            (Event.fecha < now) | (Event.archivado == True)
        ).order_by(Event.fecha.desc()).all()
    else:
        events = db.query(Event).filter(
            Event.fecha >= now,
            Event.archivado == False
        ).order_by(Event.fecha.asc()).all()

    return events


@router.post("/", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(payload: EventCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Create a new event and notify subscribers via Web Push."""
    if payload.estado == "NEGOCIACION" and payload.senal > 0:
        raise HTTPException(status_code=400, detail="Un evento en negociación nunca debe tener señal.")

    try:
        ev = Event(
            tipo=payload.tipo,
            fecha=payload.fecha,
            hora_comienzo=payload.hora_comienzo,
            hora_llegada=payload.hora_llegada,
            direccion=payload.direccion,
            pContacto=payload.pContacto,
            tlf=payload.tlf,
            presupuesto=payload.presupuesto,
            senal=payload.senal,
            senal_repartida=payload.senal_repartida,
            cobrador=payload.cobrador,
            observaciones=payload.observaciones,
            equipo=payload.equipo,
            estado=payload.estado,
        )
        db.add(ev)
        db.commit()
        db.refresh(ev)

        background_tasks.add_task(notify_event_created, build_event_snapshot(ev))
        return ev
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Update an existing event, stamp updated_at, and send Web Push notification."""
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    if payload.estado == "NEGOCIACION" and payload.senal > 0:
        raise HTTPException(status_code=400, detail="Un evento en negociación nunca debe tener señal.")

    estado_anterior = ev.estado
    repartida_anterior = bool(ev.senal_repartida)

    try:
        ev.tipo = payload.tipo
        ev.fecha = payload.fecha
        ev.hora_comienzo = payload.hora_comienzo
        ev.hora_llegada = payload.hora_llegada
        ev.direccion = payload.direccion
        ev.pContacto = payload.pContacto
        ev.tlf = payload.tlf
        ev.presupuesto = payload.presupuesto
        ev.senal = payload.senal
        ev.senal_repartida = payload.senal_repartida
        ev.cobrador = payload.cobrador
        ev.observaciones = payload.observaciones
        ev.equipo = payload.equipo
        ev.estado = payload.estado
        ev.updated_at = datetime.utcnow()

        db.commit()
        db.refresh(ev)

        confirmed_now = estado_anterior != "CONFIRMADO" and payload.estado == "CONFIRMADO"
        senal_repartida_now = (not repartida_anterior) and bool(payload.senal_repartida)
        background_tasks.add_task(
            notify_event_updated,
            build_event_snapshot(ev),
            confirmed_now,
            senal_repartida_now,
        )
        return ev
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    """Delete an event"""
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    try:
        db.delete(ev)
        db.commit()
        return
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
