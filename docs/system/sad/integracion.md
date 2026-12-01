# Integración y Contratos de Alto Nivel — Toneleros

## 1. Comunicación Frontend (`WEB`) ↔ Backend (`API`)

- **Protocolo:** HTTP/1.1 / HTTPS con payloads JSON (`application/json`) para operaciones de negocio y `multipart/form-data` para subida de documentos y multimedia (timeouts ampliados en cliente: 120 s para documentos y 180 s para multimedia).
- **Prefijo base:** Todos los routers de negocio cuelgan de `/api/*` (`auth`, `events`, `clients`, `finance`, `documents`, `media`, `vacations`, `system`), más `/api/health`.
- **Entrega de ficheros estáticos:** El backend expone `/uploads/*` mediante `StaticFiles` desde `get_upload_dir()` (`UPLOAD_DIR=/data/uploads` en Docker) y Caddy enruta `/uploads*` hacia `backend:8000`.
- **Autenticación:** Token JWT (`HS256`) emitido en `POST /api/auth/login`, almacenado en `localStorage` y enviado por el interceptor Axios (`frontend/src/services/apiClient.js`) en la cabecera `Authorization: Bearer <token>`.

## 2. Notificaciones Push Nativas (PWA + VAPID — ADR-001)

- **Backend (`backend/app/routes/push.py`, `services/push_service.py`, `services/reminder_scheduler.py`):**
  - Endpoints `/api/push/vapid-public-key`, `/api/push/subscribe`, `/api/push/status`, `/api/push/test`.
  - Claves VAPID ECDSA P-256 configurables por `.env` o autogeneradas y persistidas en `/data/vapid_keys.json`.
  - Suscripciones en SQLite (`push_subscriptions`) con limpieza automática de endpoints `404`/`410`.
  - Disparadores en tiempo real (`BackgroundTasks` desde `events.py`): nuevo evento en negociación, nuevo evento confirmado, evento editado (con timestamp `updated_at` visible en ficha), bolo confirmado y señal repartida.
  - Recordatorios automáticos en segundo plano (`reminder_scheduler.py`, `Europe/Madrid`, deduplicados en `push_reminder_logs`): día anterior (desde las 10:00) y 2 horas antes de la hora de llegada (*"🕺 ¡Ve vistiéndote que llegas tarde!!"*).
- **Frontend (`public/sw.js`, `manifest.webmanifest`, `hooks/usePWA.js`, `components/common/PwaControls.jsx`):**
  - PWA instalable con botón universal y guía adaptada a iOS, Android y PC, más deep-link `/#/events?eventId={id}` al tocar una notificación.
