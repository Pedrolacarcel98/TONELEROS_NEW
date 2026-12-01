# Catálogo de Fuentes — Toneleros

Fecha de indexación: `2026-11-29`

## 1. Código fuente (Fuente de verdad primaria)

| Fuente | Ubicación | Stack | Estado |
|---|---|---|---|
| Backend API | `backend/` | Python 3.11, FastAPI 0.104, SQLAlchemy 2.0, Pydantic 2.5, SQLite, httpx | **VIGENTE** (`code-index.json`) |
| Frontend Web | `frontend/` | React 18.2, Vite 5.0, Axios 1.6, date-fns 2.30, CSS Modules | **VIGENTE** (`code-index.json`) |
| Infraestructura | `docker-compose.yml`, `docker-compose.prod.yml`, `Caddyfile` | Docker Compose, Caddy 2, n8n | **VIGENTE** (`code-index.json`) |

## 2. Documentación previa en raíz del repositorio

| Fichero | Fecha aprox. | Clasificación | Notas para extracción / reconciliación |
|---|---|---|---|
| `README.md`, `QUICK_START.md`, `DEVELOPER_DOCUMENTATION.md`, `USER_DOCUMENTATION.md` | Abr–Jul 2026 | **PARCIAL / DIVERGENTE** | Útiles para contexto operativo; varios listan aún alcance MVP reducido. |
| `ARQUITECTURA.md`, `MVP_STATUS.md`, `RESUMEN_MVP.md` | Abr 2026 | **OBSOLETO (parcial)** | Reflejan solo el MVP inicial (`auth` + tabla `agenda`); superados por los 9 módulos actuales en código. |
| `GUIA_N8N_NOTIFICACIONES.md` | Jun 2026 | **VIGENTE / REFERENCIA** | Explica el flujo funcional de notificaciones hacia `n8n` (en código evolucionado a tabla `webhooks` + `webhook_service.py`). |
| `DESIGN.md` | Ago 2026 | **SOLO-DOC** | Especificación conceptual para una futura App Móvil (`MOB`); asume erróneamente que Finanzas/Docs/Media siguen solo planificados en backend. |
| `FIXES.md`, `TROUBLESHOOTING.md`, `WORKFLOW.md`, `REEADME_CAMBIOS_EN_CALIENTE.txt` | Abr–Ago 2026 | **HISTÓRICO** | Notas operativas y de resolución de incidencias durante el desarrollo. |
