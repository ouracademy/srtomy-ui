## Qué cambia y por qué

<!-- Qué problema resuelve este PR, en una o dos frases. -->
<!-- Ticket: escribe `Closes owner/repo#<n>` si este PR lo termina, o `Part of owner/repo#<n>` si no.
     Nunca pongas close, fix o resolve antes de un número en otro caso, ni para negarlo: GitHub cierra el issue. -->
<!-- Varios tickets chicos en un PR: en lugar de esa línea, una sección `## Tickets de este PR` que dice cuántos avanza a la vez,
     con una línea por ticket: `- Part of owner/repo#<n>: <qué entrega>`. -->

## Cómo se probó

- [ ] `pnpm check` pasa (tipos, lint, arquitectura, formato, pruebas unitarias con cobertura)
- [ ] `pnpm test:smoke` y `pnpm test:e2e` pasan, si toca flujos de usuario
- [ ] Probado a mano en el navegador, si toca la interfaz

## Evidencia

<!-- Si cambia lo que ve el usuario, el job «capturas» del CI comenta una o dos capturas de las pruebas
     @story o @journey de este PR, o, sin ellas, de las pantallas que toca; marca con `@captura` la prueba que muestra lo principal
     (scripts/evidence.mts). Para una función nueva, esa prueba muestra el flujo: adjunta la pantalla
     con el control antes de la acción como `captura: <qué muestra>`. Si no, escribe
     `Sin evidencia visual: <motivo>`. -->

## Revisión

- [ ] El título sigue Conventional Commits (`tipo: asunto` en minúsculas)
- [ ] Textos de la interfaz en español; identificadores y comentarios en inglés
- [ ] Las llamadas nuevas a la API usan lo generado en `app/(api)/generated/` y tienen prueba
- [ ] Hay estados de carga y de error donde se leen datos
- [ ] No hay secretos, `console.log` ni código comentado
- [ ] Documentación actualizada (`README.md` o `docs/architecture.md`) si cambia algo de lo que cuentan
