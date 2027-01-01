# Architecture

<!-- check-docs ignore: features/, utils/, lib/ (folders this doc forbids) -->

For whoever is going to touch the code: where each thing goes, and why. If something here stops being true, fix this doc in the same PR. How to write the code is in [code-style.md](code-style.md).

> The API layer is code generated from the OpenAPI spec of srtomy-api (`app/(api)/generated/`). `person.ts` and `date.ts` are the only hand-written code that transforms responses.

## Principle: closeness

Code lives **next to what uses it**. The screen's route is the context.

- A component or hook that only one screen uses goes **in that screen's folder**, next to its `page.tsx`.
- A component or hook that two or more screens use goes in a global folder named by its kind: `app/(components)/` or `app/(hooks)/`. It moves there when the **second** screen uses it; until then it stays next to the first. No `utils/`, `features/` or `lib/`.
- `app/(api)/` is the exception: everything that talks to srtomy-api lives there, because it is generated from the spec and screens must not know each other. A missing endpoint is not written by hand: ask srtomy-api for it and sync the spec again. Business logic does not go in `(api)/`.
- A unit test goes **next to** the file it tests (`date.ts` and `date.test.ts`).

```
app/
  (api)/                       Everything that talks to srtomy-api
    openapi/srtomy-api.json    The versioned OpenAPI spec (the source of the API)
    generated/                 NOT versioned or edited: types, functions and SWR hooks (orval)
    client.ts                  The axios mutator: token and interceptors (by hand)
    AuthTokenBridge.tsx        Hands Auth0's token to the client
    date.ts                    Turns the ISO dates of responses into Date
    person.ts                  The zod schema of a person (birth date as Date)
    planLimit.ts               A 402 of the API is a limit of the plan: `client.ts` announces it, `PlanLimitDialog` (portal) shows it
  (components)/                Shared by 2+ screens: Loading, ErrorMessage,
                               NotFoundMessage, ResourceError, SaveButton, ...
                               and the pieces a screen is made of: PageHeader,
                               FormSection, ListCard, StatStrip, SegmentedFilter,
                               SearchField, StatusTag, EmptyState
    organizationTree.ts        The user's tree of nodes (GET /me/organizations): path, church, first node
  (hooks)/                     Shared UI hooks: useDebounce, usePagination, ...
  landing/                     Public landing (/): sections, content (`content.ts`), the plans read from srtomy-api by the server page (`planCatalog.ts`, `app/(api)/publicPlans.ts`) and the portal theme with bigger buttons (`theme.ts`); `LandingPage` is its client boundary; `LegalLayout` and `LandingFooter` also frame the terms, the privacy policy and the complaints book (whose text lives in each page's `content.ts`)
  e/[slug]/                    The page of an event's or course's link (see it and sign up)
  g/[slug]/                    The public page of a node (church, location, group or ministry)
  invitacion/[token]/          The public page of an invitation (accept it); returnTo.ts decides where to go back after login
  portal/                      The signed-in area
    me/                        "Mi espacio" (/portal/me): my events and courses, my groups, shared with me and invitations
    layout.tsx                 Server component: evaluates the feature flags, then PortalProviders (SWR, dates in Spanish, RequireAuth)
    flags/                     Feature flags: `registry.ts` (the one list), `flagValues.ts` (server evaluation), `FlagsProvider` / `useFlag` / `FlagGate` (client)
    MenuDrawer.tsx             The frame: side menu (bottom bar on phones), top bar and content, which it centers and limits in width
    OrganizationPicker.tsx     Switch church, location or group (MenuDrawer uses it)
    CreateChurchForm.tsx       Create a church with its first location, its positions with their level and the user's own position (page /portal)
    UserMenu.tsx               Mi espacio, profile, plan and sign out (the top bar uses it)
    [nodeId]/                  A node: church, location, group or ministry (nestable)
      person/ location/ event/ positions/ whatsapp/ billing/
                               One folder per section, with its components, forms and tables

  error.tsx global-error.tsx not-found.tsx    Next's error boundaries
```

The parentheses of `(api)`, `(components)` and `(hooks)` are Next _route groups_: they group files without making a route.

### Where do I put...

| I want to add...                      | It goes in...                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A new srtomy-api endpoint             | Add it in the API, then `pnpm api:sync` regenerates the hook and the type in `app/(api)/generated/` |
| A screen                              | `app/portal/[nodeId]/<section>/page.tsx`                                                            |
| A component of one screen             | Next to its `page.tsx`                                                                              |
| A component two or more screens use   | `app/(components)/`                                                                                 |
| A UI hook two or more use             | `app/(hooks)/`                                                                                      |
| Pure logic (calculations, transforms) | A `.ts` next to whoever uses it, with its `.test.ts`                                                |
| Turning a form into a request body    | Next to the form, which knows its fields                                                            |
| An environment variable               | `app/env.ts` (schema and explicit read) and `.env.example`                                          |

## Data: how it is read and written

The rule: **components do not build URLs or use axios**. They read and write with what `app/(api)/generated/` generates from the spec.

### Generation

`app/(api)/openapi/srtomy-api.json` is the source. Each OpenAPI tag makes a file in `app/(api)/generated/` (`people`, `events`, `organizations`, `complaints`), with its types, functions and SWR hooks.

- `pnpm api:sync` downloads the API's spec locally (or from `API_DOCS_URL`, with `API_DOCS_TOKEN` if needed) and saves it in the repo. Run it when the API changes; the change travels in the PR.
- `pnpm api:generate` regenerates `generated/`. `pnpm install`, `dev`, `build`, `typecheck`, `test` and `lint` run it; there is no need to run it by hand.
- `generated/` is never edited: it is outside the repo (`.gitignore`) and rebuilt on every run.

### Reads with SWR

SWR identifies each read by a _key_. In the generated code the key is the endpoint's URL (with its parameters), so two screens that ask for the same thing share the cache and one request. To hold a read until a value is known, the hook takes `null` as the key, as SWR does.

The hooks return what SWR does (`data`, `error`, `isLoading`, `mutate`), and the response type comes from the spec.

### Writes

They are generated async functions on the same client, not hooks. The screen calls them, tells the user, and revalidates the read that showed the data:

```ts
await updatePerson(id, toPersonPayload(formValues, nodeId));
mutatePerson();
alert.showMessage("Guardado exitosamente");
```

Turning a form into a body (for example `toPersonPayload`) lives next to the form, which knows its fields.

When the screen only needs to fire the write and know whether it is still in flight, it uses the mutation hook `orval` generates for each operation (`usePutPositionsById(id)`: `trigger` and `isMutating`). The route's `id` is set when the hook is created, so a row of a list that writes to its own `id` is a component with its own hook. Flows with several steps or several writes still call the generated functions.

### The HTTP client

`app/(api)/client.ts` creates **one** axios client, the mutator the generated code uses:

- `baseURL` = `NEXT_PUBLIC_API_URL` (only the origin). The spec's paths already include `/v1`.
- A request interceptor adds `Authorization: Bearer <token>`. Without a token (an anonymous visitor, as in the complaints book) the request goes without it and the API decides.
- A response interceptor turns ISO dates with a time into `Date` (`date.ts`). Dates without a time (`yyyy-MM-dd`) stay text; the person schema reads them.

## Loading, empty and error

Every screen that reads data handles the three states:

```tsx
const { data, error, isLoading } = useEvent(id);

if (isLoading) return <Loading />;
if (!data) return <ResourceError error={error} />;
```

- `ResourceError` shows «No encontrado» if the API answered 404 and, for any other failure, a message with a **Reintentar** button (it revalidates every SWR key).
- `PortalProviders` also sets a global `onError`: a failed read shows «No se pudo cargar la información», except a 402 that the dialog of a limit of the plan explains (below).
- Render errors are caught by `app/error.tsx`, `app/portal/error.tsx` and `app/global-error.tsx`; routes that do not exist, by `app/not-found.tsx`.

**A limit of the plan.** Any 402 of the API opens `PlanLimitDialog` (mounted in `PortalProviders`, behind the flag of plans and payments): the API's `detail`, the plan that solves its `code` (`planThatSolves`) with the price from `GET /billing`, and «Ver planes» for whoever has `billing.manage`. Plan, permission and link are those of the church, also from a location or a group (`churchToBill`); outside a node, those of the person's only church, and with several there is no link. A 402 from accepting an invitation shows only the reason, because the limit is of the church that invites; who cannot see the church of their node is told to ask an administrator. A screen that shows its own error message stays quiet for what the dialog shows (`useIsShownByPlanDialog`; a component of `app/(components)/` takes it as a prop). Whoever makes the API answer 402 on another endpoint quiets that screen's message in the same ticket.

## Feature flags

All new behaviour ships behind a flag that is off. Flags are declared in one place, `app/portal/flags/registry.ts` (key `<type>_<feature>`, type, default off, ticket and, for `release`, expiry and cleanup ticket); `pnpm check:flags` enforces the rules written there.

The portal layout (a server component) evaluates them with the Vercel Flags SDK and the PostHog adapter and hands the values to client components through `FlagsProvider`; read them with `useFlag(key)` or `<FlagGate flag="...">`. The SDK does not evaluate in the browser, and no PostHog script loads there. The landing reads no flag: its plans are always the ones srtomy-api answers.

- Evaluation is remote, global and uses the constant id `ovejafiel`: no data of people or churches reaches PostHog. Geolocation and events are off; a PostHog call that fails or exceeds one second leaves every flag at its default (off).
- Without `POSTHOG_PROJECT_API_KEY` and `POSTHOG_HOST` (`app/env.ts`, `.env.example`) nothing is called, which is how local machines and CI run.
- Component tests wrap the component in `FlagsProvider`; the e2e server sets `FLAGS_FIXED_VALUES` (`playwright.config.ts`), because Playwright cannot intercept calls the Next server makes.

## The AI assistant (a second backend)

The assistant panel (`app/portal/assistant/`, mounted in `PortalProviders` and opened from the top bar) talks to **srtomy-agent**, a separate service with its own `POST /chat` (contract archived in ouracademy/srtomy-ui#168). It is a second backend, so its transport lives in `app/(api)/assistant.ts` and not in the components: there are the URL (`NEXT_PUBLIC_AGENT_URL`; without it the button does not show) and the `authorization` with the user's Auth0 token, from `getAccessToken` of `client.ts` (the same provider srtomy-api uses). Components neither read tokens nor build URLs.

- `useAssistant` wraps the AI SDK's `useChat`; each message carries the screen's context (`screenContext.ts`: the route's node, event or person, and the time zone). The agent does not use it for permissions: srtomy-api decides them with the token.
- The conversation lives in the tab (the state of `useChat`), per user; it is not saved on the server or in `localStorage`.
- Errors of the agent: 401 asks to sign in (an Auth0 popup, without losing what was typed), 429 disables sending until `Retry-After`, 402 says the reason and offers no retry, the rest offer to retry.
- Actions that change data: the agent asks for approval and the UI shows `ApprovalCard` (only `approval.requestReason`, which the server builds with the whole action, a line per datum; deletions in red). `useAssistant` uses `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses`; typing a message while an action is pending answers it «no» first. When a tool that writes finishes, a global `mutate` revalidates SWR and `notifyDataChanged` (`app/(hooks)/dataChanged.ts`) reloads what does not use SWR, such as the events calendar.
- Answers are plain text (no markdown library). The tests fake the UI message stream; none calls the network.

## Tracking scripts and consent

Google Tag Manager, the only script that tracks visitors, loads only after the visitor accepts (`AGENTS.md`, «Privacy»). `app/(components)/CookieConsent.tsx`, mounted in the root layout, shows the banner until there is a choice and mounts the tag only for «accepted»; `app/(components)/cookieConsentStorage.ts` keeps the choice and its date in `localStorage`, on that device only, and the «Cookies» button of `LandingFooter` shows the banner again. The e2e fixtures store a choice before each page loads, so the banner covers nothing in other tests.

## Authentication

1. `app/Providers.tsx` mounts `Auth0Provider` and `AuthTokenBridge`, which hands `client.ts` the function that gets the token.
2. `app/portal/layout.tsx` wraps the portal in `PortalProviders`, which includes `RequireAuth`: without a session it redirects to Auth0 and **renders** neither the pages nor their requests until there is one.
3. The frontend guard improves the experience; it is not security: **the API authorizes**.

The user's churches are **not** in the token: `GET /me/organizations` returns the nodes they can reach (churches, locations, groups and ministries, with their `parentId`) and `organizationTree.ts` builds the tree and the breadcrumb of the top bar. After signing in, everyone lands on Mi espacio. A user with no church sees the create-a-church form at `/portal`.

### Permissions

Access works like GCP's IAM, but **comes from positions**: each position of the church (Pastor, Diácono, Catequista...) grants a list of permissions, and whoever holds it (through the person linked to their user) gets them on the node where they hold it and everything below. A position without permissions is just a name. The API keeps a position's permissions as the union of its **roles** (linked groups of permissions) and its loose permissions; **the UI only shows and edits permissions**, grouped by module, and leaves roles for when they are needed. **Owner** is the exception: it is not added to a position, it is added apart. `usePermissions(nodeId)` (`app/(hooks)/`) asks `GET /me/permissions` and answers `can("members.write")`, etc. The UI only **hides** what the user cannot do (menu, save, create or delete buttons); the API refuses with 403 any request without the permission, privilege escalation included (giving a position with more permissions than one has). The API's error messages (`detail`) are shown as they are, with `apiErrorMessage`.

**Deleting people.** It is a soft delete: nothing is erased, memberships and positions are closed and kept as history (`DELETE /people/{id}?organizationId=`, permission `members.delete`). From a group, location or ministry, the person is only taken off that node and what it contains; from the church, or from its only location (see «A church with a single location»), they leave the whole church. If they have an account, the API answers 409 with `code: PERSON_HAS_ACCOUNT` and `DeletePersonDialog` asks to confirm before unlinking it (the user's account is not deleted). When registering someone (`/person/create`), `PersonMatches` looks for similar people by name or email (`GET /people/matches`) and warns «¿Es alguna de estas personas?»: you can open the existing one or restore a deleted one (`POST /people/{id}/restore`) instead of duplicating it; it never blocks saving, because two people can share a name.

One screen, **Cargos y accesos** (`positions/`), with tabs:

- **Cargos**: the list of positions, with how many permissions each grants and how many people hold it. Each row opens to rename or delete it, to its permissions by module (`PermissionPicker`, in `app/(components)/`, the same one as when creating a church) and the people who hold it, with their email or «sin cuenta». It warns before changing the permissions of, or deleting, a position that gives access to people with an account. A new position can start from a suggested name (it brings its usual permissions, as a copy) or copy the permissions of another.
- **Personas con acceso** (`AccessManager.tsx`, `AccessList`): read-only, with a filter, and the origin of each access (position and node, group leadership or Owner). It needs `iam.read`.
- **Propietarios** (`OwnersPanel`): in the church, or its only location (see «A church with a single location»); added and removed by email.

The person form shows, when a position is chosen, how many permissions it grants.

**Invitations.** Whoever has `invitations.send` invites by email from the **Invitaciones** tab of «Cargos y accesos» (`InvitationsPanel`). The email's link opens `/invitacion/{token}` (public): whoever opens it signs in with that email (Auth0 comes back to the same page thanks to `appState.returnTo`, which `returnToFrom` limits to the site's routes) and accepts; the API compares their **verified** email with the invited one. Someone already signed in, with an email that has invitations, sees them in `/portal` (`PendingInvitations`).

**Queued emails.** The API does not send the email inside the request: it queues it (outbox) with the invitation or the share, and a Cloud Tasks task sends it a few seconds later, retrying if the provider fails. So the normal answer carries `emailStatus: PENDING` («En cola»), not an error; only `FAILED` is a problem («No salió»). The invitations table shows their status (Enviado, En cola, No salió), refreshes itself while one is queued, and offers «Reenviar», which invites the same email again.

**Visibility.** Each node decides who sees its list of people (`memberVisibility`: anyone with the link, the whole church, only members, only leaders) and has a schedule; its basic information and its leaders are always in the church's **Directorio**. The forms edit it with `VisibilitySection` (section «Visibilidad»); a church or location also gets «Horario» from `VisibilityFields`. The UI does not work out who sees what: the API already sends the empty list and `membersVisible=false` when it applies. `/g/{slug}` is the public page (no session); the API only names known adults and never gives age, phone or email.

**Mi espacio.** `/portal/me` is open to anyone signed in and shows only their own: `GET /me/events` (where they signed up or attended), `GET /me/nodes` (where their linked person is a member or leader), `GET /me/shared-events` and `GET /me/invitations`. Everyone lands there from `/portal` after signing in and opens their node from there; a member's menu (only `org.read` and `events.read`) has no «Cargos y accesos», «Personas» or «Inicio». Each section loads and fails on its own.

**Notices (the bell).** With `release_notifications` on, the top bar's bell is `NotificationsBell`: the notices srtomy-api keeps for the user, with title and text written by the API. The unread count is asked every minute while the tab is visible and the list when the panel opens, 20 at a time: «Ver más» adds the next page, and every page shown is asked again together so none is skipped or left unread; past the first, a page that fails does not hold back the others (`useNoticePages`). A notice leads to its `target` (a node or a person in a node); without one, or with a screen the UI does not know, opening it only marks it read. With the flag off the bell is `EventsBell`, the user's sign-ups, and no notification is requested.

**Sharing.** An event or course is shared from its detail (`ShareEventButton` → `ShareEventDialog`): with people by email (Reader or Editor), with the church, or with anyone who has the link, and the link only lets them see. The dialog works on a draft and saves with **Guardar**. `/e/{slug}` is the link's page: the API decides whether the visitor may open it (404 if not) and whether they may sign up (`canRegister`).

**Editing.** An event's detail (`attendance/page.tsx`) is read-only until who has `events.write` presses «Editar» in its header, which also selects the Detalle tab. `EventEditor` then turns the screen itself into one form: it owns the form (`useEventEditor`, which starts with the event and is checked by `eventFormSchema`), and every part of the screen is a field of it that does not save by itself: the name, the date and the hours in the header (`EventHero`; the date and the hours are chips that open `EventDatePopover` and `EventHoursPopover`, small cards (`DraftPopover`) whose «Aceptar» only closes them), the place (`EventPlaceField`), the speakers (`SpeakersCard`), the description (`EventDescriptionCard`) and, for a sub-event, how it is entered (`EventEntryCard`). «Cancelar» and «Guardar» are in the header on a wide screen and in a bar at the bottom on a narrow one; the bar also has a note for who edits («the people signed up get an email if the date, time, name, place or speakers change»), which is only there while editing. Cancelling, closing the page or following a link of the app with changes asks first (`hasChanges` in `eventChange.ts` says whether there are any); the back button of the browser is not covered. Saving leaves the edit mode only once the event was read again. «Guardar» sends everything at once with `PUT /events/{id}` (`useSaveEvent`), so who signed up gets one email; with nothing changed it only leaves the edit mode. `CompleteEventCard` (the place and the speakers still missing) and «Agregar descripción» start the edit with the focus on their field, and the card goes away once nothing is left. The notices (`NoticesPanel`) are not part of the form: they are published at once. The screen has two tabs, Detalle (`DetailTab`: program, registration, notices and speakers) and Asistencia (`AttendanceTab`: total, QR, tickets, visitors and list). The node cannot change, nor an event become a course (the API refuses it, and the form shows the type as a value; the header shows it too, as a chip under the one for who can open it, which does nothing when clicked). If the event belongs to a series, `EditEventDialog` asks which ones the change applies to (this one, this and the following, all), starting on «this and the following» because «this one» takes the event out of the series, unless the change is to move that one day; if the date, time, name, place, speakers or recurrence changed, the same dialog says before saving what will happen (email to those signed up, occurrences that are kept). The UI only sends the recurrence if the user changed it and it reaches more than this event (`eventChange.ts`); the API compares it with the saved one. The full rules: ouracademy/srtomy-ui#167.

**Creating.** The form of a new event (`EventForm` with `basic`) asks only for the title, the kind, the dates (and how it repeats) and the description, so it fits without scrolling, and saving opens the event's screen. There `CompleteEventCard` lists what is left (see «Editing»). A sub-event keeps the full form.

**Registration and attendance.** Registration (places and price, or a list of tickets if there is more than one kind) is separate from sharing; each action asks for its own permission (`registrations.read`, `.configure`, `.close`, `.remove`): `RegistrationPanel` in the event's detail, and `/e/{slug}/cancelar/{code}` to cancel without an account. Attendance does not depend on it: a list of people with their status, a guest counter and two QR codes (`AttendanceQrDialog` shows the event's, which opens `/a/[token]`; `TicketScanner` reads the ticket's). The QR codes are drawn with `QrImage` and the scanner uses `BarcodeDetector` (`useQrScanner`). The access level to an event is computed by the API (the church's tree, shared with your verified email, or general access), and `GET/PUT/DELETE /events/{id}` respect it.

**WhatsApp.** The `whatsapp/` screen has two cards. **WhatsApp de la iglesia** (`ChurchWhatsAppCard`, only with `org.update`): the pastor chooses how to connect the number (keep using the WhatsApp Business app, or only for the assistant), the API creates Kapso's link (`POST /organizations/{id}/whatsapp/setup-link`) and the page opens it; at the end a Kapso webhook marks the connection and the card shows it on refresh. A location sees its church's number and cannot change it. **Mi WhatsApp** (`MyWhatsAppCard`, anyone signed in who has a person in the church): asks for a code (`POST .../whatsapp/link-code`) and shows it as the message `VINCULAR ABCD-EFGH`, with the number to send it to and a `wa.me` link that opens WhatsApp with the message typed; the person sends it from their phone and the assistant starts acting with their account's permissions. The code lasts ten minutes and is used once; the API blocks wrong attempts. The linked number is only shown masked but for its last four digits. Once the number is connected, the same card has «Enviar plantillas a Meta»: the API (`POST .../whatsapp/templates`) sends for review the text of the messages the church starts (an event's reminder), because WhatsApp only lets a business write first with messages Meta approved; repeating it does no harm. The phones of the forms (people, locations, public registration, visitors) use `PhoneField`, with a country picker (Peru by default, also Colombia): the number keeps its code (`+51999888777`), without which WhatsApp does not deliver it. Before sending, every form passes the phone through `phoneToSend` (`app/(components)/phoneToSend.ts`), so a field left with only its country code saves no phone. The full rules: ouracademy/srtomy-api#128, #129 and #130.

**How permissions are named.** `app/(components)/permissionLabels.ts` translates the API's catalogue into Spanish with `permissionLabel(permission)`. A permission holds on the node where it is granted **and on everything below it**, so the text is neutral: it says «la iglesia, sede, grupo o ministerio».

When a permission is added to the API's catalogue, add it to the `Permission` type of `app/(hooks)/usePermissions.ts`: `pnpm typecheck` then fails until `permissionLabels` names it. A permission the UI does not know yet shows its technical value instead of breaking.

## A church with a single location

Behind `release_single_location`, the portal shows a church with one location as that location. The API says how many there are (`locationCount` on the church's row of `GET /me/organizations`) and `useSoleLocation` (`app/portal/`) is the one place that reads it: screens ask the hook and never count locations. A church without the count is treated as before.

With one location the picker lists the location with the church's name under it, and its groups only for who cannot open «Grupos y ministerios» there (`pickerRows`); a `/portal/{churchId}/...` address opens the same page of the location; and what belongs to the church is reached from the location: «Plan y pagos», Propietarios, the church's name in «Datos de la sede», its WhatsApp number and deleting a person from the church. Each asks for the permission the API asks for on the church, so who administers only the location is not offered what would be refused. «Pertenece a» has no row for the church. With two or more, the picker lists the locations and, apart below, «Iglesia».

## People per node

There is only one person per church; what changes is where they are and how they are in each place. «Personas» replaces «Miembros»: the group form no longer manages its people. (The API's rules: ouracademy/srtomy-api#126.)

- **Add a person** (`/portal/[nodeId]/person/create`): type the name and, if they are already in the church, «¿Es alguna de estas personas?» appears with **Agregar aquí** (choose their status in that place) instead of duplicating them. If they do not exist, they are created with their status. Whoever is added to a group is also in its church, with the same status if the church did not know them.
- **The list of people**: each row carries its status in the node; the filter Todos / Visitantes / Asistentes / Miembros travels in the URL (`?estado=`).
- **Person → «Pertenece a»**: the person's church, locations, groups and ministries, each with its status and positions; it is changed or removed there, and the person can be added to another place of the same church.
- **Leading is a position**: there is no leader flag and no `LEADER`. When a church is created, a single position is suggested, «Líder de grupo o ministerio», and a group can have as many as it wants (treasurer, etc.). The directory and the public page show the «Equipo» (whoever holds a position in the node), and «Mis grupos» lists where the person is registered or holds a position.
- **The node's menu** (`[nodeId]/layout.tsx`): «Inicio», «Personas», «Sedes» or «Grupos», «Eventos y cursos» and «Directorio», and under «Administrar» the node's data, «Cargos y accesos» and «WhatsApp».
- **Exportar a Excel** (ouracademy/srtomy-ui#244): `PeopleExportButton` reads every page of the list with the filters on screen and downloads `personas-<nodo>-<fecha>.xlsx`, with the same columns the list shows. `AttendanceExportButton`, in the list of the attendance tab, does the same for the event or session on screen: every page of the list with its search, how and when each person came in, and the totals of `AttendanceTotal`, in `asistencia-<evento>-<fecha>.xlsx`. The file is built in the browser (`ExcelExportButton`, `xlsx.ts`, [ADR 0003](adr/0003-xlsx-con-write-excel-file.md)); nothing goes to a URL or a log.
- **Inicio** (`dashboard/`): today's events with their attendance (`events.read`), the invitations that failed or expired (`invitations.send`), and figures per status and month-by-month growth from `GET /organizations/{id}/growth`. Those with `members.read` on the node see it.

## Import rules

`pnpm check:arch` checks the `import`s with [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) against the rules of this doc. They are in `.dependency-cruiser.cjs`, each with its reason. `.dependency-cruiser-known-violations.json`, the list of violations that do not fail, is empty: every violation fails. If you change a rule of this doc, change `.dependency-cruiser.cjs` in the same PR.

## Forms

`react-hook-form` with `zod` as the resolver, through `react-hook-form-mui`. The zod schema is the source of truth of the values' type (`z.infer`) and of the validation messages, which are in Spanish.

An event's dates: `EventForm` keeps the day (`date`, `endDate`) and the times (`startTime`, `endTime`) apart, because the time pickers bring the day they were opened on. `eventRange` (`app/(components)/eventRange.ts`) joins them into the real start and end; everything that sends an event to the API (create, edit, sub-events) goes through it. An event can span several days (`endDate` on another day) and contain sub-events: the form takes a `container` and the event's screen has the «Programa» section, a calendar (`ProgramCalendar`) where sessions are created by dragging over free hours and moved by dragging them, with an optional list (`ProgramList`). The date and time pickers of an event open as a dialog in the middle of the screen (`pickerAsDialog`), not as a pop-up under the field, because a pop-up does not always fit and its buttons end up off the screen; the field itself can still be typed in.

The submit button shows the loading state with `formState.isSubmitting`, which `FormContainer` keeps while it waits for `onSuccess`. That is why `onSuccess` must `await` the API call.

## Tests

The testing standard (levels, names, doubles, tools and how to write them) is the `testing` skill (`.claude/skills/testing/SKILL.md`).

What the code does not do yet, and how the architecture could grow, are in [tech-debt-and-future-work.md](tech-debt-and-future-work.md) («Trabajo futuro: arquitectura»).
