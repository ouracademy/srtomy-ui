---
name: testing
description: El estándar de pruebas de la casa en srtomy-ui (niveles y etiquetas, cómo escribir cada prueba y los dobles). Complementa a la skill `tdd` de Matt Pocock (el ciclo rojo→verde); si se contradicen, gana esta. Usar siempre que escribas, cambies, muevas o revises pruebas (Vitest, Testing Library, Playwright) o un doble de prueba, y al corregir un bug. Dice en qué nivel de la pirámide va cada prueba (unit, component, smoke, e2e @story o @journey), cómo se marca para que el CI la corra en su etapa, cómo se escribe aquí (consultas por rol, user-event) y cuándo usar y verificar un doble de prueba.
---

# Estándar de pruebas de srtomy-ui (Next.js, React)

Este skill es **el** estándar de pruebas de la casa: la única fuente de los niveles, las etiquetas, los nombres, los dobles, las herramientas y cómo escribir cada prueba. `AGENTS.md`, `README.md`, `docs/architecture.md` y `docs/code-style.md` solo apuntan aquí.

## Común a los tres repos

> Este bloque es **idéntico** en srtomy-api, srtomy-ui y srtomy-agent. Si lo cambias, cámbialo en los tres en el mismo momento. Lo propio de cada repo va en «En este repo», más abajo.

### Con la skill `tdd`

`tdd` (de Matt Pocock) dice _cuándo_ escribir la prueba: el ciclo rojo→verde→refactor. Este skill dice _cuál_ escribir y _cómo_: en qué nivel, con qué etiqueta, con qué dobles. Se usan juntas; si se contradicen, gana este, porque es el específico de la casa.

### La regla y su porqué

Cada prueba va en el nivel más bajo de la pirámide que detecta la falla, y su nombre o su etiqueta dice ese nivel, para que el CI corra primero lo rápido y los checks lo comprueben. Un e2e es un criterio de aceptación de un issue (`@story`) o un recorrido por varias funciones (`@journey`); una validación, un mensaje de error o un estado de carga nunca es e2e. **La corrección de un bug trae una prueba que falla sin ella.**

Por qué: el producto guarda datos personales y la asistencia de los miembros de una iglesia, así que una regresión cuesta cara; una prueba más arriba de lo necesario es lenta y frágil, y fallar primero en las rápidas ahorra minutos y apunta a dónde está el error.

### Lo que la app hace lo dicen las pruebas

Cada `@story` cita su issue, se agrupa por «Módulo › Funcionalidad» (por ejemplo «Eventos › Inscripción») y cada caso es un escenario escrito en español, que se lee como el criterio de aceptación que prueba.

### Los niveles

De abajo hacia arriba: muchas pruebas abajo, pocas arriba. El CI los corre en este orden y se detiene en el primero que falla, así un error se ve en segundos y no después de los e2e.

| Nivel              | Qué prueba                                                                                                                                    | Cuántas    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| **unit**           | Lógica pura: una función, una regla de negocio, una validación. Sin framework, sin red, sin base de datos.                                    | La mayoría |
| **component**      | Un módulo con sus bordes reemplazados por dobles: un controlador, una pantalla, una ruta HTTP.                                                | Muchas     |
| **integration**    | Con infraestructura real: Postgres, el contexto completo, la cadena de seguridad, las migraciones.                                            | Pocas      |
| **smoke**          | Que lo compilado arranca y responde lo básico. Menos de un minuto entre todas.                                                                | Un puñado  |
| **e2e `@story`**   | Una historia de usuario: un criterio de aceptación de su issue de GitHub, en una pantalla, desde un estado preparado.                         | Pocas      |
| **e2e `@journey`** | El recorrido de una persona por varias funciones, de principio a fin («la iglesia crea un evento, alguien se inscribe, se marca su ingreso»). | Muy pocas  |

Las pruebas de **contrato** entre repos son trabajo futuro (lista de deuda técnica de srtomy-ui).

### Cómo elegir el nivel

1. **Todo cambio de lógica trae su prueba**, junto al archivo que prueba; el hook Stop de Claude Code la pide si falta.
2. **Pregúntate qué se rompería** y escribe la prueba en el nivel más bajo que lo detecta. Una regla de negocio se rompe en una función: unit. Un mapeo HTTP se rompe en el controlador: component. Una consulta SQL se rompe contra Postgres: integration.
3. **Una validación, un mensaje de error, un estado de carga o un permiso sobre un botón nunca son e2e.** Son unit o component.
4. **No repitas arriba lo que ya prueba abajo.** El nivel de arriba prueba que las piezas se conectan (el camino feliz y un caso de error), no cada variante de la regla.
5. **Un e2e es `@story` o `@journey`**, y lo dice en su etiqueta. Una `@story` cita su issue de GitHub. Antes de agregar un e2e, comprueba que no basta con uno de component.
6. **Un bug se reproduce en el nivel más bajo posible**, con una prueba que falla sin la corrección.
7. **Cada prueba dice su nivel** en el nombre del archivo o en su etiqueta (ver «En este repo»). El CI y los hooks lo usan para correrla en su etapa, y lo comprueban.
8. **Prueba comportamiento, no implementación**, y sin red: lo que está fuera del repo se reemplaza por un doble.

### Dobles de prueba

Un **doble** es cualquier sustituto de una dependencia en una prueba. Se usa la API del framework (Mockito, `vi.fn`, `vi.mock`) tal cual, sin discutir si es stub, spy o mock; la referencia del vocabulario es _xUnit Test Patterns_ (<http://xunitpatterns.com/Test%20Double%20Patterns.html>).

1. **Verifica resultados o estado antes que llamadas.** Verifica una llamada (`verify`, `toHaveBeenCalledWith`) solo cuando esa interacción es el requisito: se envía un correo, se publica un evento, se llama a una API externa.
2. **No verifiques llamadas cuyo único fin es devolver un valor** que ya se refleja en el resultado.
3. **Nunca reemplaces partes del código bajo prueba**: evita `spy()` o `spyOn` sobre él. Solo se reemplazan sus dependencias.
4. **Para almacenamiento con mucha interacción, prefiere un fake en memoria** a encadenar muchos stubs.
5. **Cada dependencia sustituida por un doble tiene al menos una prueba con la implementación real** (normalmente de integración).

### Al bajar una prueba de nivel

Muévela en vez de borrarla: escribe la prueba nueva abajo, comprueba que falla si rompes lo que prueba, y recién entonces quita la de arriba. Si arriba quedaba algo que solo ella probaba (la conexión entre piezas), deja un caso que lo cubra.

## En este repo

| Nivel              | Herramienta                                                                                                      | Dónde y cómo se marca                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **unit**           | Vitest: lógica pura, hooks, las transformaciones de `app/(api)/` (como `person.ts`) y el mutator de `client.ts`. | `foo.test.ts` junto a `foo.ts`                       |
| **component**      | Vitest + Testing Library + `@testing-library/user-event`, con `@/app/(api)/generated` simulado.                  | `Foo.test.tsx` junto a `Foo.tsx`                     |
| **integration**    | No hay en este repo: la UI no tiene infraestructura propia. La conexión con la API se prueba en la API.          | —                                                    |
| **smoke**          | Playwright: la app compila, arranca y las rutas principales cargan (login, portal, una pantalla).                | `tests/*.spec.ts` con la etiqueta `@smoke`           |
| **e2e `@story`**   | Playwright, con la API interceptada (`page.route`): un criterio de aceptación de un issue.                       | `tests/*.spec.ts` con `@story` y la anotación `issue` |
| **e2e `@journey`** | Playwright, con la API interceptada: un recorrido por varias pantallas.                                          | `tests/*.spec.ts` con `@journey`                     |

Las etiquetas son las de Playwright, en el `describe` o en cada `test`. Cuando un archivo mezcla niveles, la etiqueta puede ir al final del título (`test("… @journey", …)`), que Playwright también lee.

Una `@story` va en un `describe` titulado «Módulo › Funcionalidad», lleva la anotación `issue` con el número de su issue (`#N`, el que guarda su historia) y cada `test` es un escenario en español que se lee como comportamiento. Varios archivos pueden ser de la misma funcionalidad: repiten el título y el issue. Un `@journey` lleva un título que cuenta el recorrido. Los módulos son pocos y salen de las secciones del portal y del `GLOSSARY.md`; la lista es `MODULES` en `scripts/test-levels.mts`, la misma que usa srtomy-api, y un módulo nuevo se agrega en los dos repos. `pnpm check:tests` falla si una prueba no tiene exactamente un nivel, o si una `@story` no tiene el título, un módulo de la lista o el issue. `pnpm features` muestra el catálogo que sale de todo esto:

```ts
test.describe(
  "Eventos › Inscripción",
  {
    tag: "@story",
    annotation: { type: "issue", description: "#123" },
  },
  () => {
    test("al agotarse los lugares la página lo dice y no deja inscribirse", async ({
      page,
    }) => {
      /* … */
    });
  },
);

test(
  "la iglesia crea un evento, alguien se inscribe y se marca su ingreso",
  { tag: "@journey" },
  async ({ page }) => {
    /* … */
  },
);
```

`tests/a11y.spec.ts` (axe) lleva `@story`: cada caso es el criterio «esta pantalla no tiene violaciones graves».

Cambiar o borrar un `@story` o un `@journey` es cambiar lo que la app hace para sus usuarios. Por eso `scripts/story-changes.mts` lo avisa: el hook Stop de Claude Code se lo dice al agente una vez por cambio, para que lo confirme con la persona, y el CI deja un comentario en el PR con las pruebas tocadas. Solo avisa; no bloquea.

El CI también comenta en cada PR capturas de lo que cambia, sin que quien lo abre haga nada: de sus propias pruebas `@story` o `@journey` nuevas o cambiadas (la que muestra lo principal se marca con `@captura`), o, si el PR solo cambia código de `app/`, de las pruebas que ya existen y abren las pantallas que toca. No agregues un e2e solo para tener capturas: un detalle de una pantalla sigue yendo a component. Cuáles se toman y cómo adjuntar los pasos de un flujo: la cabecera de `scripts/evidence.mts`.

- **Al component, no al e2e**: un mensaje de validación de un formulario, lo que se ve u oculta según un permiso, los estados de carga, «No encontrado» y error (`Loading`, `ResourceError`), el formato de una fecha o un número.
- **Al e2e `@story`**: lo que solo se ve con el router, el login simulado y varias peticiones juntas, y que un issue pide como criterio de aceptación.
- **Al e2e `@journey`**: muy pocos, los recorridos que el negocio no puede perder (alta de iglesia, evento con inscripción y asistencia). Corren al final porque son los más lentos.
- Un e2e que solo revisa un detalle de una pantalla es una prueba de component mal ubicada: bájala.

### Cómo escribirlas aquí

- **Consulta los elementos por lo que ve la persona**: `getByRole`, `getByLabelText`, `getByText`. Los _test ids_ solo cuando nada más sirve.
- **`@testing-library/user-event` primero** para lo que hace una persona: `user.type` dispara `pointerdown`, `focus`, `keydown`, `keypress`, `input` y `keyup`, y `user.click` respeta los elementos deshabilitados y el foco. Siempre con `await`.
- `fireEvent.change` dispara un solo evento `input`/`change`, así que no reproduce el tipeo: no lo uses para probar tipeo. Usa `fireEvent` solo cuando `user-event` no puede:
  - la interacción o el evento no existe en `user-event`;
  - hay que disparar el evento directo sobre un componente interno o compuesto, adonde `user-event` no llega o no propaga el evento como hace falta;
  - basta con comprobar que un evento se dispara (un `dispatchEvent` directo), sin repetir la cadena del navegador.
- No mezcles los dos en la misma interacción. La elección depende de la interacción, no del nivel: unit y component usan `user-event` igual.
- **Ninguna prueba llama a la red.** Si un componente llama a la API, reemplaza `@/app/(api)/generated` con `vi.mock`. Para la capa HTTP se reemplaza el _adapter_ de axios (ver `client.test.ts`). El código generado no se prueba; sí el mutator de `client.ts`.
- **Los e2e** corren contra el servidor de desarrollo: `tests/fixtures.ts` simula el login de Auth0 y cada prueba intercepta las llamadas a la API con `page.route`. `tests/a11y.spec.ts` corre axe (WCAG A y AA, impacto serio o crítico); si agregas una pantalla de formulario, agrégala allí. Si cambia un endpoint, cambian la especificación (`pnpm api:sync`) y los `page.route` que lo simulan.

- **Evita duplicar entre pruebas** (SonarCloud exige ≤ 3 % de duplicación en código nuevo, y cuenta también las pruebas). Antes de copiar un archivo de prueba de otra pantalla, busca la hermana (`PeopleExportButton.test.tsx` para `AttendanceExportButton.test.tsx`, `people-export.spec.ts` para `attendance-export.spec.ts`) y saca lo común a un helper: `*.test-utils.ts(x)` para Vitest (ver `app/(components)/trackDownloads.test-utils.ts`) o un módulo en `tests/` para Playwright (ver `tests/excel-export.ts`). Se comparte el montaje (`beforeEach`/`afterEach`), los casos que todas las pantallas repiten y los pasos del flujo; los datos y las aserciones propias de cada pantalla se quedan en su prueba. Los helpers de prueba deben llamarse `.test-utils.ts`: así la regla de dependency-cruiser los trata como código de prueba.

### Comandos

```sh
pnpm test:unit                              # unit y component (Vitest); test:coverage, con cobertura
pnpm exec vitest run app/portal/foo         # solo una carpeta
pnpm test:smoke                             # solo los @smoke
pnpm test:e2e                               # @story y @journey; con --grep @story, solo historias
pnpm test                                   # todos los niveles, en orden
pnpm features                               # lo que hace la app: módulo → funcionalidad → escenarios, y los recorridos (--md, en Markdown)
pnpm check:fast                             # lo rápido: estáticos + unit, mientras trabajas
pnpm check                                  # estáticos + unit con cobertura, como el CI (lo corre el pre-push)
```
