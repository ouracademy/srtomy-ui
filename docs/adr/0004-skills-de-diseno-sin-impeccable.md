# 0004. Skills de diseño copiadas, sin Impeccable

- **Estado**: Propuesta (2026-12-22); la acepta el dueño al unir el PR que la agrega

## Contexto

El rediseño (ouracademy/srtomy-ui#296, donde está la comparación de las candidatas) pide skills de diseño en el repo, y ouracademy/srtomy-ui#297 pide leer todo script que una skill ejecute y no instalar nada global. La licencia de Impeccable (Apache-2.0) permite copiarla, pero sus instrucciones exigen un motor: un binario que su lanzador descarga en `~/.impeccable`, fuera del repo.

## Decisión

- Copiamos `frontend-design` y `web-design-guidelines` a `.claude/skills/`; fuente, commit y licencia en `.claude/skills/NOTICE.md`.
- No copiamos Impeccable, ni siquiera solo su texto.
- No usamos UI UX Pro Max.

## Motivo

- El motor de Impeccable es un binario: no se puede leer y se instalaría fuera del repo.
- Sin el motor, su texto se contradice: sus guías lo piden en los pasos de un rediseño y algunas prohíben seguir sin él.
- UI UX Pro Max, según ouracademy/srtomy-ui#296: la paleta ya está elegida, sus catálogos empujan a estilos prefabricados y su script es una cosa más que revisar.

## Consecuencias

- El rediseño no tiene la skill de pulido que proponía ouracademy/srtomy-ui#296.
- Las copias se actualizan a mano.
