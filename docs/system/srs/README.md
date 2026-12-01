# SRS — instancia de Toneleros

Las **convenciones del método** para este nivel están en `_convenciones.md` (generado desde `althlas/`, no editar a mano).

## Áreas funcionales e IDs (`REQ-SYS-{TIPO}-{AREA}-{NNN}`)

| Código `{AREA}` | Carpeta en `docs/system/srs/` | Alcance |
|---|---|---|
| `AUTH` | `autenticacion-usuarios/` | Login JWT, sesión, usuarios, roles y API Keys |
| `EVEN` | `agenda-eventos/` | Actuaciones/eventos, calendario, estados y precios |
| `CLIE` | `gestion-clientes/` | Directorio de clientes/contratantes |
| `FINA` | `finanzas-gastos/` | Ingresos, gastos y balance financiero |
| `DOCS` | `gestion-documental/` | Repositorio y visor de documentos |
| `MEDI` | `galeria-multimedia/` | Galería de fotos y vídeos |
| `VACA` | `gestion-vacaciones/` | Cuadrante y ausencias/vacaciones de integrantes |
| `INTE` | `integraciones-avisos/` | Webhooks salientes (`n8n`) y notificaciones |
| `SYST` | `operacion-sistema/` | Health-check, backups y operación |
