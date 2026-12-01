# Inventario de Código — Toneleros

- **Fecha de indexación (medida):** `2026-11-29`
- **Lenguajes y stack:** Python 3.11 (FastAPI 0.104, SQLAlchemy 2.0, Pydantic 2.5, SQLite, httpx) + JavaScript/JSX (React 18.2, Vite 5.0, Axios 1.6, date-fns 2.30, CSS Modules)
- **Infraestructura y despliegue:** Docker Compose (`dev` y `prod`), Caddy 2 Reverse Proxy, `n8n`
- **Tamaño medido en aplicación:**
  - `backend/app/`: 41 ficheros Python (~1.693 líneas)
  - `frontend/src/`: 52 ficheros JSX/JS/CSS (~9.927 líneas)

## Módulos detectados

### Subsistema `API` (`backend/app/`)

| ID | Módulo (`swdd`) | Ficheros clave | Líneas medidas | Propósito e interfaces |
|---|---|---|---|---|
| `MOD-API-CORE` | `api-core` | `main.py`, `core/*`, `db/*` | ~243 | Bootstrap FastAPI, configuración `.env`, seguridad JWT/bcrypt, dependencias `get_db`/`X-API-Key` y sesión SQLite |
| `MOD-API-AUTH` | `api-auth` | `models/user.py`, `schemas/user_schema.py`, `services/auth_service.py`, `routes/auth.py` | ~85 | Autenticación JWT (`/api/auth/login`, `/api/auth/me`) y modelo `User` |
| `MOD-API-EVENTS` | `api-events` | `models/event.py`, `schemas/event_schema.py`, `routes/events.py` | ~355 | CRUD de actuaciones/eventos (`/api/events/*`), estados, vinculación con clientes y disparo de webhooks |
| `MOD-API-CLIENTS` | `api-clients` | `models/client.py`, `schemas/client_schema.py`, `routes/clients.py` | ~109 | Directorio de clientes/contratantes (`/api/clients/*`) |
| `MOD-API-FINANCE` | `api-finance` | `models/expense.py`, `schemas/finance_schema.py`, `routes/finance.py` | ~125 | Gestión de gastos y resumen económico (`/api/finance/*`) |
| `MOD-API-DOCS` | `api-documents` | `models/document.py`, `schemas/document_schema.py`, `routes/documents.py` | ~147 | Subida multipart, metadatos y gestión documental (`/api/documents/*` + `/uploads`) |
| `MOD-API-MEDIA` | `api-media` | `models/media.py`, `schemas/media_schema.py`, `routes/media.py` | ~159 | Subida y catálogo de fotos y vídeos (`/api/media/*` + `/uploads`) |
| `MOD-API-VACATIONS` | `api-vacations` | `models/vacation.py`, `schemas/vacation_schema.py`, `routes/vacations.py` | ~246 | Gestión de periodos de vacaciones/ausencias de miembros (`/api/vacations/*`) |
| `MOD-API-INTEGRATIONS` | `api-integrations` | `models/webhook.py`, `models/api_key.py`, `schemas/integration_schema.py`, `services/webhook_service.py`, `routes/integrations.py` | ~188 | Gestión de Webhooks salientes (`n8n`) y API Keys SHA-256 (`/api/integrations/*`) |
| `MOD-API-SYSTEM` | `api-system` | `routes/system.py` (+ `/api/health` en `main.py`) | ~26 | Descarga de backup SQLite (`/api/system/backup`) y health-check |

### Subsistema `WEB` (`frontend/src/`)

| ID | Módulo (`swdd`) | Ficheros clave | Líneas medidas | Propósito |
|---|---|---|---|---|
| `MOD-WEB-SHELL` | `web-shell` | `App.jsx`, `main.jsx`, `context/AuthContext.jsx`, `hooks/useAuth.js`, `components/auth/*`, `components/common/Header*`, `pages/Dashboard*`, `services/apiClient.js`, `services/authService.js`, `styles/globals.css` | ~1.699 | Shell SPA, navegación autenticada, Login, Header, Dashboard e interceptor Axios |
| `MOD-WEB-EVENTS` | `web-events` | `pages/Events*`, `components/events/*`, `services/eventsService.js`, `utils/dateUtils.js`, `utils/pricingUtils.js` | ~2.789 | Vista de calendario, listado, modales de detalle, formulario de actuación y cálculo de precios |
| `MOD-WEB-CLIENTS` | `web-clients` | `pages/Clients*`, `components/clients/*`, `services/clientsService.js` | ~644 | Gestión de clientes y formulario de alta/edición |
| `MOD-WEB-FINANCE` | `web-finance` | `pages/Finance*`, `components/finance/*`, `services/financeService.js` | ~1.756 | Panel financiero, resumen de balance, listado y alta de gastos |
| `MOD-WEB-DOCS` | `web-documents` | `pages/Documents*`, `pages/DocumentViewer*`, `services/documentsService.js` | ~856 | Repositorio de documentos, subida y visor integrado |
| `MOD-WEB-MEDIA` | `web-media` | `pages/Media*`, `services/mediaService.js` | ~602 | Galería multimedia (fotos/vídeos) y subida |
| `MOD-WEB-VACATIONS` | `web-vacations` | `pages/Vacations*`, `services/vacationsService.js`, `utils/vacationUtils.js` | ~1.314 | Calendario y gestión de vacaciones/disponibilidad |
| `MOD-WEB-INTEGRATIONS` | `web-integrations` | `pages/Integrations*` | ~292 | Administración de Webhooks y generación de API Keys desde UI |

### Subsistema `INFRA` (Raíz)

| ID | Módulo (`swdd`) | Ficheros clave | Líneas medidas | Propósito |
|---|---|---|---|---|
| `MOD-INFRA-DEPLOY` | `infra-deploy` | `docker-compose.yml`, `docker-compose.prod.yml`, `Caddyfile`, `backend/Dockerfile`, `frontend/Dockerfile*` | ~180 | Orquestación de contenedores local/producción, TLS en Caddy y servicio `n8n` |

## Dependencias entre módulos

```
MOD-WEB-* ──(REST /api/* + Bearer JWT)──► MOD-API-* ──► MOD-API-CORE (SQLite + Auth)
MOD-API-EVENTS ──(FK client_id)──► MOD-API-CLIENTS
MOD-API-EVENTS ──(BackgroundTasks)──► MOD-API-INTEGRATIONS (webhook_service → n8n)
MOD-API-FINANCE ──(Ingresos de eventos + Gastos)──► MOD-API-EVENTS
MOD-INFRA-DEPLOY ──(Orquesta y enruta)──► WEB + API + n8n
```
