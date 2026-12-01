# SAD — instancia de Toneleros

Las **convenciones del método** para este nivel están en `_convenciones.md` (generado desde `althlas/`, no editar a mano).

## Instancia del proyecto

- **Taxonomía oficial de subsistemas** (definida en [`vision-general.md`](vision-general.md)):
  - `API` (`backend-api`) — Servicio FastAPI en `backend/app/`.
  - `WEB` (`frontend-web`) — SPA React + Vite en `frontend/src/`.
  - `INFRA` (`infraestructura`) — Docker Compose, Caddy, SQLite, ficheros `/uploads` y `n8n`.
  - `MOB` (`mobile-app`) — Aplicación móvil futura (`SOLO-DOC` en `DESIGN.md`).
- **Modelo de despliegue y plataforma:** documentado en [`despliegue.md`](despliegue.md).
- **Topología de comunicación e integraciones:** documentada en [`integracion.md`](integracion.md).
