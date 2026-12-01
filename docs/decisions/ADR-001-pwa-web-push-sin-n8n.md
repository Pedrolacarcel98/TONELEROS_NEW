# ADR-001 — Retirada completa de n8n y adopción de PWA con Web Push nativo (VAPID)

- **Estado:** aceptada
- **Fecha:** 2026-12-01
- **Nivel:** SAD
- **Afecta a:** `API` (`api-events`, `api-integrations` → `api-push`), `WEB` (`web-shell`, `web-integrations`), `INFRA` (`infra-deploy`), `MOB`
- **Tipo:** técnica y funcional

## Contexto

Toneleros utilizaba actualmente un contenedor adicional de `n8n` (`n8n.toneleros.in`) acoplado a webhooks salientes desde FastAPI (`events.py` y `webhook_service.py`) para enviar avisos por correo ante nuevos eventos confirmados o reparto de señales. En la práctica, el equipo consulta y opera la herramienta principalmente desde el teléfono móvil y requiere avisos inmediatos nativos en el dispositivo sin mantener infraestructura pesada adicional (`n8n`) ni dos bases de código separadas (web + app móvil nativa).

## Alternativas evaluadas

### Alternativa A — PWA instalable + Web Push estándar (VAPID en FastAPI) sin n8n   ✅ ELEGIDA
- **Descripción:** Eliminar el servicio `n8n`, webhooks y API Keys. Convertir el frontend React en una Progressive Web App (`manifest.webmanifest`, iconos, `sw.js`, guía de instalación iOS/Android, navegación móvil optimizada) e implementar notificaciones push nativas directamente desde FastAPI con `pywebpush` + claves VAPID almacenando suscripciones en SQLite (`push_subscriptions`).
- **Impacto:** ↑ Simplifica SAD (`INFRA` y `integracion.md`) y cubre la necesidad móvil inmediata antes prevista para `MOB` / ↓ Elimina `api-integrations` y `web-integrations`, añade `api-push` y Service Worker en `web-shell`.
- **Pros:** Cero servicios externos ni costes (no requiere Firebase ni n8n); libera ~300–500 MB de RAM en el VPS; instalación en 1 paso en Android e iOS 16.4+; una sola base de código React; deep-linking directo a la ficha del bolo desde la notificación.
- **Contras:** En iPhone (iOS 16.4+) el usuario debe añadir la web a la pantalla de inicio antes de poder activar notificaciones push (requiere guía clara en la UI).
- **Coste · Riesgo · Reversibilidad:** Coste bajo (~1 jornada) · Riesgo bajo · Reversibilidad alta.

### Alternativa B — Mantener n8n + webhooks para notificaciones (Email / Telegram)   ❌ descartada
- **Descripción:** Conservar `docker.n8n.io/n8nio/n8n` en `docker-compose.prod.yml` y consolidar `webhook_service.py` corrigiendo timeouts y seguridad.
- **Pros:** Permite flujos externos sin tocar código.
- **Contras:** Consumo elevado de RAM en el VPS para un caso de uso mínimo; mayor superficie de ataque (`n8n.toneleros.in`); no ofrece notificaciones nativas enlazadas a la app móvil.
- **Razón del descarte:** Decisión explícita de negocio/producto: `n8n` desaparece por completo en favor de notificaciones push nativas integradas en la propia PWA.

### Alternativa C — App móvil nativa independiente (React Native / Flutter + Firebase FCM)   ❌ descartada (por ahora)
- **Descripción:** Construir el subsistema `MOB` descrito en `DESIGN.md` como aplicación separada distribuida por tiendas o APK/TestFlight.
- **Pros:** Acceso a APIs nativas avanzadas (biometría, cámara/OCR offline).
- **Contras:** Multiplica el coste de desarrollo y mantenimiento (dos clientes, cuentas de Apple Developer / Google Play, despliegues por tienda) cuando una PWA bien diseñada resuelve el 95 % del uso diario de la agrupación.
- **Razón del descarte:** Desproporcionado frente a convertir la web React actual en una PWA cuidada con Web Push nativo.

## Decisión

Se aprueba la **Alternativa A**: retirar `n8n`, el módulo `integrations` (webhooks + API keys) y su infraestructura asociada, y convertir la aplicación web de Toneleros en una **PWA instalable con Web Push nativo (VAPID)** priorizando una experiencia móvil de primer nivel.

## Consecuencias

- En la **Fase 1** de ejecución se eliminarán `n8n` de `docker-compose.prod.yml` y `Caddyfile`, `routes/integrations.py`, `services/webhook_service.py`, `models/webhook.py`, `models/api_key.py`, `schemas/integration_schema.py`, `pages/Integrations.jsx` y `httpx` de `requirements.txt`.
- La seguridad de la API se simplifica a autenticación JWT pura (`Depends(get_current_user)`) con caducidad ampliada para comodidad en móvil.
- Al implementar la retirada y el nuevo módulo `api-push`, deberán actualizarse `docs/system/sad/vision-general.md`, `despliegue.md`, `integracion.md` y `docs/inputs/index/code-index.json`.
