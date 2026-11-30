# 0002. «Registrar otra iglesia» queda oculto

- **Estado**: Aceptada (2026-11-30)

## Contexto

Un usuario que ya tiene una iglesia podía registrar otra desde el selector de nodos y desde Mi espacio, con el botón «Registrar otra iglesia», que abre `/portal?nueva=1`. El commit da79826 (`feat: hide registrar otra iglesia`) ocultó el botón en los dos lugares, sin decir por qué.

## Decisión

El botón sigue oculto. `/portal?nueva=1` todavía muestra el formulario, pero nada enlaza a esa dirección. Los escenarios que lo pedían (#159 US1.3, #163 US1.4 y US2.4) se dieron por descartados.

## Motivo

Lo que dio el dueño del producto: por ahora no se necesita registrar otra iglesia.

## Consecuencias

- Quien quiera una segunda iglesia no tiene un camino en la interfaz.
- Si vuelve a hacer falta, el botón y sus pruebas están comentados en `app/portal/OrganizationPicker.tsx`, `app/portal/me/page.tsx` y sus tests.
