# 0001. Dejamos spec-kit y addy por el stack de Matt Pocock

- **Estado**: Aceptada (2026-11-28)

## Contexto

Las funcionalidades se escribían con spec-kit (`specs/NNN-*/` con spec, plan y tareas, una constitución y los skills `speckit-*`), y el plugin de addy (`addyosmani/agent-skills`) aportaba el resto de las skills. Los tres repos (srtomy-ui, srtomy-api y srtomy-agent) seguían ese flujo.

## Decisión

Dejamos spec-kit y addy por el stack de Matt Pocock (el plugin `mattpocock-skills`); el plan y las tareas van a issues de GitHub; los tests dicen lo que la app hace.

- De addy solo quedan las skills que Matt no tiene: `security-and-hardening` y `performance-optimization` en los tres repos, y además `accessibility-engineering` y `frontend-ui-engineering` en srtomy-ui.
- El flujo de cada tipo de cambio está en `AGENTS.md` («How we work»).
- La constitución se repartió: sus reglas están en `AGENTS.md` y su principio de pruebas en el skill `testing` (antes `test-pyramid`).
- Los specs viejos pasan a issues (lo hace otro cambio).

## Motivo

Lo que dio el dueño del producto:

- spec-kit es mucho _overhead_ y gasta muchos tokens.
- La documentación se desactualiza.
- Quiere un repo liviano, con el historial en los issues.
- Un solo stack, fácil de explicar a un dev nuevo.
- Un amigo que usa las skills de Matt puede ayudarle.

## Consecuencias

<!-- check-docs ignore: plan.md, tasks.md (files this ADR says are no longer kept) -->

- Ya no se guardan `plan.md`, `tasks.md` ni specs en el repo: lo que la app hace lo dicen las pruebas `@story` y `@journey`, el porqué los ADRs y la historia los issues.
- Una `@story` cita su issue de GitHub, no un spec.
- Las skills de comando de Matt (`/grill-me`, `/to-spec`, `/to-tickets`, `/implement`) solo corren cuando alguien las escribe; Claude recomienda el flujo antes de empezar.
