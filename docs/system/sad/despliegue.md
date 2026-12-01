# Modelo de Despliegue y Plataforma — Toneleros

## 1. Entornos de ejecución

El sistema opera sobre contenedores Docker orquestados mediante Docker Compose en dos perfiles diferenciados:

| Entorno | Fichero de orquestación | Exposición de red | Persistencia |
|---|---|---|---|
| **Desarrollo local** | `docker-compose.yml` | Host directo: `localhost:3000` (Vite HMR) y `localhost:8000` (Uvicorn `--reload`) | Bind mount `./backend:/app` + volumen `backend_data:/data` (`toneleros.db` y `/data/uploads`) |
| **Producción** | `docker-compose.prod.yml` + `Caddyfile` | Caddy en `80/443` (`toneleros.in`); `backend:8000` y `frontend:3000` solo en red interna Docker | Volúmenes nombrados: `backend_data:/data` (`toneleros.db` + `/data/uploads`), `caddy_data`, `caddy_config` |

## 2. Topología de contenedores en producción (`docker-compose.prod.yml`)

1. **`caddy` (`caddy:2-alpine`)**:
   - Terminación TLS automática (Let's Encrypt) en puertos `80` y `443` con compresión `zstd` y `gzip`.
   - Enruta `toneleros.in/api*` y `toneleros.in/uploads*` → `backend:8000`, y el resto de `toneleros.in` → `frontend:3000`.
2. **`backend` (Python 3.11-slim + FastAPI/Uvicorn)**:
   - Ejecuta `python run_prod.py` con **1 worker** (`--workers 1`) para evitar contención de escritura en SQLite y minimizar consumo de RAM.
   - Base de datos SQLite en volumen persistente (`DATABASE_URL=sqlite:////data/toneleros.db`, modo `WAL`).
   - Ficheros subidos persistidos en el mismo volumen (`UPLOAD_DIR=/data/uploads`, servidos en `/uploads`).
3. **`frontend` (Build estático de producción desde `Dockerfile.prod`)**:
   - Compilado con `VITE_API_URL=https://toneleros.in/api`, expuesto internamente en el puerto `3000`.

*(Nota: el contenedor `n8n` y el subdominio `n8n.toneleros.in` fueron retirados en diciembre de 2026 conforme a [ADR-001](../../decisions/ADR-001-pwa-web-push-sin-n8n.md).)*

## 3. Operación y copias de seguridad

- **Backups atómicos:** `GET /api/system/backup` genera una instantánea consistente mediante `sqlite3.Connection.backup()` (segura con `WAL` activo) y borra el temporal tras enviarlo.
- **Health-check:** `GET /api/health` devuelve `{"status": "OK", "app": ...}`.
