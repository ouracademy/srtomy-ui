# Sr. Tommy UI

The frontend of Sr. Tommy, a system for churches: people, locations, groups and ministries, and events and courses with attendance. It uses [srtomy-api](https://github.com/ouracademy/srtomy-api) and signs in with Auth0.

Next.js (App Router) with React and TypeScript. The libraries and their versions are in `package.json`.

## Getting started

Node from `.nvmrc`, pnpm from `packageManager` in `package.json`.

```sh
nvm use
corepack enable                 # or: npm i -g pnpm
pnpm install
cp .env.example .env.local      # every variable is there with what it is for
pnpm dev                        # http://localhost:3000
```

## The API client

The HTTP client and its types are **generated** from the OpenAPI spec of srtomy-api, never written by hand: how it works, and when to run `pnpm api:sync`, is in [docs/architecture.md](docs/architecture.md) («Data: how it is read and written»).

## Scripts

| Command                                      | For                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `pnpm dev`                                   | The dev server                                                               |
| `pnpm build`, `pnpm start`                   | A production build, and serving it                                           |
| `pnpm check:fast`                            | The quick checks while you work                                              |
| `pnpm check`                                 | What CI runs before the build and the e2e (the pre-push hook runs it)        |
| `pnpm test`                                  | Every test level, in order                                                   |
| `pnpm test:unit`                             | Unit and component tests (`test:coverage` with coverage)                     |
| `pnpm test:smoke`                            | The `@smoke` e2e tests                                                       |
| `pnpm test:e2e`                              | The `@story` and `@journey` e2e tests                                        |
| `pnpm check:arch`                            | Import rules (`.dependency-cruiser.cjs`)                                     |
| `pnpm check:tests`                           | Every e2e test has one level tag; every `@story` its feature and issue       |
| `pnpm features`                              | What the app does, read from the e2e tests (`--md` for Markdown)             |
| `pnpm check:docs`                            | What the docs name exists (`scripts/check-docs.py`)                          |
| `pnpm typecheck`, `pnpm lint`, `pnpm format` | TypeScript, ESLint and Prettier                                              |
| `pnpm api:sync`                              | Download the spec of srtomy-api                                              |
| `pnpm api:generate`                          | Regenerate the client (`dev`, `build`, `test`, `lint` and `typecheck` do it) |
| `pnpm analyze`                               | The Next bundle analyzer                                                     |

If you already have `pnpm dev` on port 3000, run `E2E_PORT=3100 pnpm test:e2e` so the e2e start their own server instead of reusing yours (which uses real values).

## Deploy

<!-- check-docs ignore: vercel.json (the file this repo does not have) -->

**Vercel**, wired to Git: every push to `main` goes to production. The configuration lives in Vercel, not here (there is no `vercel.json`).

- The `NEXT_PUBLIC_*` variables are set at **build** time, in Vercel (_Settings > Environment Variables_), for each environment.
- In Auth0, the application must allow `<origin>/portal` as an _Allowed Callback URL_ and `<origin>` as an _Allowed Logout URL_ and _Web Origin_, for each environment.
- srtomy-api must allow each environment's origin in CORS.
- GitHub CI (`.github/workflows/ci.yml`) checks the code but does **not** deploy: a green PR is not a published one.

The rules for working on this repo are in [AGENTS.md](AGENTS.md).
