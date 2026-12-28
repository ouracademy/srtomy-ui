# Code style

How to write code in this repo. Where code goes is [architecture.md](architecture.md); what a tool can enforce is in its config.

## What the tools enforce

Prettier, TypeScript (`tsconfig.json`) and ESLint (`eslint.config.mjs`) enforce what they can. Two consequences to keep in mind:

- With `noUncheckedIndexedAccess`, `list[i]` and `map[key]` are `T | undefined`: handle it.
- A rule that gives a false positive gets a narrow exception in `eslint.config.mjs`, with a comment that explains it; never a comment that silences it in the code.

## Language

- What the user sees (labels, messages, validations, `alt`, `aria-label`) is written in Spanish directly in the component: there is no translation library.
- Commit messages and PR titles are in English, lowercase and imperative (`fix: send person ids in attendance`).

## TypeScript

- Prefer `type` to `interface`, unless you need to extend an existing declaration.
- `unknown` instead of `any`. To read something `unknown`, narrow it (`isAxiosError(error)`, a zod schema).
- Do not use `!` (the non-null assertion) to silence a possible `undefined`: handle the case.
- The API types come from `app/(api)/generated/`; do not write them by hand or copy them elsewhere. A form's types come from its schema (`z.infer`).
- Import with `@/` across folders and with a relative path inside the same folder.
- The id of any srtomy-api entity (person, organization, location, group, event, position) is always a `string` (UUID), never a `number`. Do not convert it with `Number(...)` or `parseInt(...)`, validate it with `z.number()`, or type it `number | string` "just in case". This applies to the frontend types, the zod schemas that validate ids chosen in a form (positions, speakers, members, leaders) and the `params` of an `[id]` or `[nodeId]` route.
- A page or layout of a dynamic route types its props with `RouteProps<"nodeId" | "id">` (`app/(components)/routeParams.ts`), which types every param as text, as Next passes it; it never declares its own `params` shape. A param needed as another type is converted with a named helper next to that file, with its test.

## Components

- A page is the `default` export of its `page.tsx`. Shared components use named exports.
- Props are typed with `Readonly<...>` (SonarCloud asks for it).
- Put `"use client"` only where it is needed: hooks, events or browser APIs.
- **Do not define a component inside another** (for example with `styled(...)` inside the render): it is recreated on every render and loses its state. Move it to the module level.
- A component past ~200 lines is usually doing two things: extract the part with a name of its own **next to it** (see `UserMenu` and `OrganizationPicker` next to `MenuDrawer`).
- No numeric suffixes or typos in names (`MenuDrawer2`, `ToogleButton`): if there are two versions, one is extra.

## State and effects

- **Derive instead of syncing.** If a value is computed from another, compute it during the render (`useMemo` if it is costly); do not copy it into a `useState` from a `useEffect`. Example: the attendance selection is "what the user chose, or what the API saved".
- Do not read or write `ref.current` during the render.
- Do not mutate data that comes from SWR, from props or from module constants: copy first.
- **A flow with steps is a union, not several flags.** If a screen's state is "editing, sending, done or failed", keep it as one value (`type Phase = { kind: "editing" } | { kind: "sending" } | …`) with `useReducer`, not as loose `sending`, `submitted`, `done` and `cancelled`: flags allow impossible combinations. Flags that do not depend on each other (a menu open, a field touched) stay `useState`.
- **Exclusive dialogs share one value.** If two dialogs of the same screen cannot be open at once (rename, delete, confirm), they do not get a nullable `useState` each: they live in one `dialog` that says which is open and with what.
- **"Request in flight" comes from `isMutating`.** A button that only fires a write uses the generated hook (`usePost…`, `usePut…`, `useDelete…`: `trigger` and `isMutating`), not a `useState` around the call. See [the `api-submit-button` skill](../.claude/skills/api-submit-button/SKILL.md).
- No state machine libraries (`xstate`, `zag`): unions and `useReducer` are enough at these sizes. Any other library is agreed with the product owner first.

## Comments and logs

- Comment the **why**, not the what. If the code needs a comment to be understood, it may need a better name.
- Do not leave commented-out code: it is in git. No `TODO` in the code either: open an issue.
- `console.warn` and `console.error` are allowed, `console.log` is not (`eslint.config.mjs`). Never log tokens or personal data.

## Interface and accessibility

- Text contrast of at least 4.5:1 (WCAG AA). `tests/a11y.spec.ts` checks it with axe on the main screens; if you add a form screen, add it there.
- Do not nest interactive elements (a `<button>` inside an `<a>`): use `<Button component={NextLink} href=...>`.
- Images with `next/image`, not `<img>`.
- Styles with MUI's `sx`. The design tokens are the colors of `app/src/palette.ts` and, in `app/src/theme.ts`, type, radii and the look of MUI's components: use them instead of loose values, and change the theme rather than restyle one screen.

## Tests

The testing standard is the `testing` skill (`.claude/skills/testing/SKILL.md`).

## Dependencies

Before adding a library, check that MUI, SWR, react-hook-form, zod or date-fns do not solve the problem already, and justify the new one in the PR.
