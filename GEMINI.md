# Contexto Vivo del Proyecto — Toneleros

> **Nota sobre fuente de verdad:** El sistema de producción y retroalimentación de conocimiento **Althlas** está instalado en `althlas/` y materializado automáticamente en la raíz (`AGENTS.md`, `.agents/skills/*`, `.claude/*`, `.codex/*`, `scripts/` y `docs/`). El método completo ya se inyecta desde `AGENTS.md`; este fichero aporta únicamente el contexto operativo real del repositorio.

## 1. Estado Real de la Plataforma (Código = Verdad)

Aplicación full-stack en producción (`toneleros.in`) para gestión integral de la agrupación **Toneleros** (en evolución hacia PWA instalable con Web Push nativo VAPID según `docs/decisions/ADR-001-pwa-web-push-sin-n8n.md`):

- **Backend (`backend/` — Python 3.11 + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + SQLite WAL):**
  - Routers activos en `backend/app/main.py`: `auth`, `events` (con `updated_at` y disparadores Web Push), `clients`, `finance`, `documents`, `media`, `vacations`, `push` (VAPID + recordatorios automáticos día anterior y 2 h antes en `reminder_scheduler.py`), `system` (`/api/system/backup` atómico con `sqlite3.backup()`) y `/api/health`.
  - Ficheros subidos persistidos mediante `get_upload_dir()` (`UPLOAD_DIR=/data/uploads` en Docker) y servidos en `/uploads`; claves VAPID persistidas en `/data/vapid_keys.json`.
  - `n8n`, webhooks y API Keys eliminados por completo.
- **Frontend (`frontend/` — React 18 + Vite 5 + Axios + date-fns + CSS Modules + PWA Mobile-First):**
  - PWA instalable (`manifest.webmanifest`, `public/sw.js`, iconos en `public/icons/`, botón universal iOS/Android/PC en `PwaControls.jsx`, deep-link `#/events?eventId=X`).
  - Experiencia móvil unificada en tema oscuro (`100dvh`, `safe-area-inset`, `BottomTabBar` fija de 5 accesos, `LoginForm` y `DocumentViewer` en dark-slate, tarjeta "Próximo Bolo" en `Dashboard`, acciones 1-toque Llamar/WhatsApp/Maps/Compartir en `EventDetailModal`, *swipe* mensual en `EventCalendar`, autocompletado de clientes + `inputMode` en formularios, buscador en `Clients`, reparto `2×2` en `Finance`, visor PDF multipágina con `pdf.js` + lazy thumbnails en `Documents`, y galería 2 columnas + lightbox safe-area en `Media`).
- **Infraestructura y Despliegue:**
  - Desarrollo local (`docker-compose.yml`): Frontend en `http://localhost:3000`, Backend/Swagger en `http://localhost:8000/docs`, volumen `backend_data:/data`.
  - Producción (`docker-compose.prod.yml` + `Caddyfile`): Caddy 2 TLS (`80/443`) enrutando `toneleros.in` (`frontend:3000`, `/api*` y `/uploads*` → `backend:8000`), Uvicorn con 1 worker y volumen `backend_data:/data`.
- **Usuarios locales de prueba (`backend/init_db.py`):**
  - `pedro@toneleros.com` / `Pedro123?` (Usuario)
  - `admin@toneleros.com` / `Admin123?` (Admin)

## 2. Cómo Navegar y Retroalimentar el Conocimiento (Althlas)

1. **Dónde consultar antes de tocar código:**
   - Estado global y progreso: `project-status.json`.
   - Decisiones arquitectónicas (ADRs): `docs/decisions/` (p. ej. `ADR-001-pwa-web-push-sin-n8n.md`).
   - Taxonomía oficial de subsistemas (`API`, `WEB`, `INFRA`), despliegue e integración: `docs/system/sad/vision-general.md`, `despliegue.md`, `integracion.md`.
   - Mapa de módulos de código: `docs/inputs/index/code-inventory.md` y `docs/inputs/index/code-index.json`.
   - Átomos de requisitos y diseño (`docs/system/srs/`, `docs/subsystem/`, `docs/software/swdd/`): **carga siempre primero `_index.md`**, nunca carpetas enteras.
2. **Cómo mantener el contexto actualizado en cada tarea:**
   - **Nuevos requisitos o propuestas:** usa las skills de `.agents/skills/` (`intake`, `capture`, `decision`, `design`, `propose`, `assess`, `research`). Toda elección entre ≥2 alternativas viables se registra antes como ADR en `docs/decisions/`.
   - **Cambios en código existente:** sincroniza el conocimiento hacia arriba con la skill `reconcile`, regenera índices (`python scripts/gen_index.py <carpeta>`) y trazabilidad (`python scripts/gen_rtm.py`), y actualiza `project-status.json`.
   - **Sincronización del motor Althlas:** el hook `SessionStart` (`.agents/hooks.json`, `.claude/settings.json`, `.codex/hooks.json`) ejecuta `althlas/scripts/sync.py` automáticamente al iniciar sesión. Si editas agentes, comandos o convenciones, hazlo **siempre dentro de `althlas/`**, nunca en las copias materializadas.
