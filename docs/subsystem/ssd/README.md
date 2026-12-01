# SSD — instancia de Toneleros

Las **convenciones del método** para este nivel están en `_convenciones.md` (generado desde `althlas/`, no editar a mano).

## Subsistemas (`docs/subsystem/ssd/{subsistema}/`)

Cada subsistema mantiene sus átomos en `components/`, `data/` e `interfaces/`:

- `backend-api/` (`API`) — Capas FastAPI (`core`, `db`, `models`, `schemas`, `services`, `routes`).
- `frontend-web/` (`WEB`) — Arquitectura SPA React (`context`, `hooks`, `services`, `pages`, `components`, `utils`).
- `infraestructura/` (`INFRA`) — Contenedores Docker, proxy Caddy, volúmenes y motor `n8n`.
