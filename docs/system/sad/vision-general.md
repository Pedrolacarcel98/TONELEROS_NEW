# Visión General y Taxonomía de Componentes — Toneleros

## 1. Propósito del sistema

**Toneleros** es la plataforma integral de gestión interna de la agrupación musical Toneleros (agenda de actuaciones, clientes, finanzas y gastos, gestión documental, galería multimedia, cuadrante de vacaciones y evolución hacia PWA instalable con notificaciones Web Push nativas según [ADR-001](../../decisions/ADR-001-pwa-web-push-sin-n8n.md)).

## 2. Taxonomía de componentes (Fuente de verdad)

Todos los niveles inferiores (`SSRS`, `SSD`, `SWDD`) se organizan estrictamente según las siguientes **categorías/subsistemas**:

| Código Subsistema (`{SS}`) | Carpeta en `ssrs/` y `ssd/` | Naturaleza | Alcance y módulos SWDD asociados (`docs/software/swdd/{modulo}/`) | Estado |
|---|---|---|---|---|
| **`API`** | `backend-api` | Servicio Backend REST (`backend/app/`) | `api-core`, `api-auth`, `api-events`, `api-clients`, `api-finance`, `api-documents`, `api-media`, `api-vacations`, `api-system` *(próximo: `api-push`)* | **VIGENTE** (en producción) |
| **`WEB`** | `frontend-web` | Aplicación Web SPA / PWA (`frontend/src/`) | `web-shell`, `web-events`, `web-clients`, `web-finance`, `web-documents`, `web-media`, `web-vacations` | **VIGENTE** (en producción) |
| **`INFRA`** | `infraestructura` | Proxy, contenedores y persistencia | `infra-deploy` (`docker-compose*.yml`, `Caddyfile`, volumen `backend_data:/data` con SQLite + `/data/uploads`) | **VIGENTE** (en producción) |
| **`MOB`** | `mobile-app` | Cliente móvil nativo planificado históricamente (`DESIGN.md`) | Cubierto a corto plazo mediante evolución PWA de `WEB` ([ADR-001](../../decisions/ADR-001-pwa-web-push-sin-n8n.md)) | **PAUSADO** |

### Áreas funcionales del negocio (para el SRS: `REQ-SYS-{TIPO}-{AREA}-{NNN}`)

| Código Área (`{AREA}`) | Carpeta en `docs/system/srs/` | Descripción funcional |
|---|---|---|
| `AUTH` | `autenticacion-usuarios` | Inicio de sesión, sesiones JWT y usuarios |
| `EVEN` | `agenda-eventos` | Gestión de actuaciones/eventos, calendario, estados y precios |
| `CLIE` | `gestion-clientes` | Directorio de clientes/contratantes vinculado a actuaciones |
| `FINA` | `finanzas-gastos` | Registro de gastos, ingresos confirmados y balance económico |
| `DOCS` | `gestion-documental` | Subida, visualización y descarga de documentos |
| `MEDI` | `galeria-multimedia` | Subida y visualización de fotos, vídeos y audios |
| `VACA` | `gestion-vacaciones` | Solicitud, calendario y disponibilidad de vacaciones de miembros |
| `PUSH` | `notificaciones-push` | PWA instalable, suscripciones Web Push VAPID y recordatorios automáticos de bolos |
| `SYST` | `operacion-sistema` | Health-check, copias de seguridad atómicas de base de datos y despliegue |

## 3. Diagrama de arquitectura de alto nivel

```mermaid
flowchart LR
    subgraph Actores["Actores"]
        U["Integrantes / Admin (Móvil PWA / Escritorio)"]
    end

    subgraph INFRA["Subsistema INFRA (Docker + Caddy)"]
        CADDY["Caddy 2 Reverse Proxy (TLS 80/443)"]
        DB[("SQLite (/data/toneleros.db)")]
        FS[("Uploads persistentes (/data/uploads)")]
    end

    subgraph WEB["Subsistema WEB (React 18 + Vite)"]
        SPA["Frontend SPA / PWA (:3000)"]
    end

    subgraph API["Subsistema API (FastAPI Python 3.11)"]
        FASTAPI["Backend API REST (:8000)"]
    end

    U -->|"HTTPS (toneleros.in)"| CADDY
    CADDY -->|"HTTP /*"| SPA
    CADDY -->|"HTTP /api* y /uploads*"| FASTAPI
    SPA -->|"REST JSON / Multipart + Bearer JWT"| FASTAPI
    FASTAPI -->|"SQLAlchemy 2.0 ORM (WAL)"| DB
    FASTAPI -->|"Lectura / Escritura persistente"| FS
```
