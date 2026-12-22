# 0004. Skills de diseño copiadas, sin el motor de Impeccable

- **Estado**: Propuesta (2026-12-22); la acepta el dueño al unir el PR que la agrega

## Contexto

El rediseño (ouracademy/srtomy-ui#296, donde está la comparación de las candidatas) pide skills de diseño en el repo. La skill Impeccable trae además un lanzador que descarga un binario en la carpeta personal del usuario (`~/.impeccable`), y ouracademy/srtomy-ui#297 pide leer todo script que una skill ejecute y no instalar nada global.

## Decisión

- Copiamos `frontend-design`, `web-design-guidelines` e `impeccable` a `.claude/skills/`; fuente, commit y licencia en `.claude/skills/NOTICE.md`.
- De `impeccable` copiamos solo el texto: ni el lanzador, ni el binario, ni sus hooks.
- No usamos UI UX Pro Max.

## Motivo

- El binario no se puede leer y se instalaría fuera del repo.
- UI UX Pro Max, según ouracademy/srtomy-ui#296: la paleta ya está elegida, sus catálogos empujan a estilos prefabricados y su script es una cosa más que revisar.

## Consecuencias

- De Impeccable no funcionan los comandos que necesitan el motor (su `SKILL.md` los nombra).
- Las copias se actualizan a mano.
