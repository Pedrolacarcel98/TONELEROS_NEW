<!-- ai-doc-system:import -->
# Instrucciones del proyecto

El **método** de documentación técnica asistida por IA vive en el submódulo
`althlas/` y se importa entero aquí abajo. No lo copies: edítalo en el
submódulo y propaga con `git submodule update --remote`.

@althlas/CLAUDE.md

---

## Específico de este proyecto

Lo que solo aplica aquí va debajo de esta línea. La taxonomía de componentes
se declara en `docs/system/sad/vision-general.md`, no aquí.

- **Fuentes de contexto inicial ya pobladas:**
  - Taxonomía y arquitectura: `docs/system/sad/vision-general.md`, `docs/system/sad/despliegue.md`, `docs/system/sad/integracion.md`.
  - Inventario real de código (19 módulos medidos): `docs/inputs/index/code-inventory.md` y `docs/inputs/index/code-index.json`.
  - Catálogo y vigencia de docs previos en raíz: `docs/inputs/index/sources.md`.
- **Retroalimentación continua ante cambios en código:**
  - Si un módulo aún no tiene extracción/átomos y vas a trabajar sobre él, extráelo primero (`code-inventory-agent` modo EXTRACT → `docs/inputs/extracted/code/code-{modulo}.md`) para sembrar su contexto real.
  - Tras cambios directos en `backend/`, `frontend/` o infraestructura, ejecuta reconciliación (`$reconcile` / `/reconcile`) o actualiza los átomos afectados, regenera índices (`python scripts/gen_index.py <carpeta>`) y trazabilidad (`python scripts/gen_rtm.py`), y pon al día `project-status.json`.

