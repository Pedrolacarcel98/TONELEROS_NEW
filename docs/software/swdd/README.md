# SWDD — instancia de Toneleros

Las **convenciones del método** para este nivel están en `_convenciones.md` (generado desde `althlas/`, no editar a mano).

## Módulos de software (`docs/software/swdd/{modulo}/`)

Cada módulo mantiene átomos en `domain/`, `services/` y `handlers/` (adaptados a Python/FastAPI en `API` y a estado-tipos / servicios-utils / componentes-páginas en `WEB`):

- **Backend (`backend/app/`):** `api-core`, `api-auth`, `api-events`, `api-clients`, `api-finance`, `api-documents`, `api-media`, `api-vacations`, `api-integrations`, `api-system`.
- **Frontend (`frontend/src/`):** `web-shell`, `web-events`, `web-clients`, `web-finance`, `web-documents`, `web-media`, `web-vacations`, `web-integrations`.
- **Infraestructura (raíz):** `infra-deploy`.
