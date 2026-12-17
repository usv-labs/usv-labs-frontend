# usv-labs-frontend

Frontend for **Research Resource Manager** – booking the USV laboratories
(Echipa 4 | 3144a). The backend lives in
[usv-labs/usv-labs-backend](https://github.com/usv-labs/usv-labs-backend).

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React Compiler) + React 19
- [Tailwind CSS 4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) (`base-nova` style, built on [Base UI](https://base-ui.com/)) + [lucide](https://lucide.dev/) icons
- [TanStack Query](https://tanstack.com/query) for server data, [Zustand](https://zustand.docs.pmnd.rs/) for client state (login session)
- TypeScript, ESLint, [pnpm](https://pnpm.io/)

## Getting started

Prerequisites: Node.js 20+ and pnpm (`corepack enable` picks the version from `package.json`).

```bash
pnpm install
cp .env.example .env.local      # API URL of the backend
pnpm dev                        # http://localhost:3000
```

The backend must be running on `http://localhost:8000` (see its README). Until
the laboratories endpoints (KAN-61) are merged into the backend's `main`, run it
from the `KAN-61-laboratories-crud` branch.

| Command             | What it does                            |
| ------------------- | --------------------------------------- |
| `pnpm dev`          | development server with hot reload      |
| `pnpm build`        | production build (also type-checks)     |
| `pnpm start`        | serve the production build              |
| `pnpm lint`         | ESLint                                  |
| `pnpm format`       | format everything with Prettier         |
| `pnpm format:check` | check formatting without changing files |

## Environment variables

| Variable              | Example                        | Notes                       |
| --------------------- | ------------------------------ | --------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Base URL of the backend API |

## Logging in (development)

"Sign in with Google" is not wired yet. Log in with a username (or e-mail) and
password instead; every account created by the backend seed script
(`uv run python -m scripts.seed --reset`) uses the password `Test123!` (full list in `../ACCOUNTS.md`):

| Account             | Role          |
| ------------------- | ------------- |
| `mihai.rusu`        | Student       |
| `andrei.ionescu`    | Profesor      |
| `admin.laboratoare` | Administrator |

The session (access + refresh token) is kept in `localStorage`; an expired
access token is refreshed automatically through `POST /auth/refresh`.

## Pages

| Route         | Prototype screen                  | Notes                                                          |
| ------------- | --------------------------------- | -------------------------------------------------------------- |
| `/`           | 00 Landing                        | public                                                         |
| `/login`      | 01 Autentificare                  | username/password; Google button pending                       |
| `/labs`       | 02 Lista laboratoarelor           | needs login; search + pagination                               |
| `/admin/labs` | 10 / 10b Administrare (+ m)       | admin only: add, edit, deactivate; menu shows it               |
| `/requests`   | 07 / 08 Cereri în așteptare (+ m) | professor only: approve, reject with reason; count in the menu |
| `/bookings`   | 05 / 12 Rezervările mele (+ m)    | needs login; upcoming / history tabs, rejection reason         |

Not in the API yet, so not in the UI: equipment (dotări), 3D model upload,
listing and reactivating deactivated laboratories.

## Project structure

```
src/
  app/                # routes (App Router): one folder per page, layout.tsx, globals.css
  components/         # page components (app-header, laboratory-card, login-form…)
    ui/               # shadcn components – added with `pnpm dlx shadcn@latest add <name>`
  lib/                # api.ts (fetch + token refresh), auth.ts, types.ts, utils.ts (`cn`)
  stores/             # Zustand stores (auth-store.ts: login session)
public/               # static files
```

- Server data (laboratories, reservations…): TanStack Query hooks calling `apiFetch` from `src/lib/api.ts`.
- Client-only state shared between components (session, later filters/UI): a Zustand store in `src/stores/`.

Add shadcn components through the CLI instead of writing them by hand; edit the
generated files only when a design change requires it.

## End-to-end tests

[Playwright](https://playwright.dev/) tests in `e2e/` drive the real app in
Chromium, in **production mode**: Playwright starts the backend (uvicorn
without auto-reload, from `../server`, or `E2E_SERVER_DIR`) and the frontend
(`next build` + `next start` on port 3000). Only the database must be running
and seeded (see the backend README). Servers already running are reused, so
port 3000 must be free, or hold a server you want to test.

```bash
pnpm exec playwright install chromium   # once, downloads the browser
pnpm test:e2e                           # run all tests (headless)
pnpm test:e2e:ui                        # Playwright UI mode: watch each step
pnpm test:e2e:report                    # open the HTML report of the last run
```

While writing a test, `E2E_DEV=1` uses `pnpm dev` instead of a fresh build
(PowerShell: `$env:E2E_DEV=1`).

`E2E_DEMO=1` records a demo: one worker, slowed down, a video of every test
(also the extra windows a test opens) with the cursor, the clicks and the
current step on screen. The videos are in `test-results/`.

The seeded accounts share one dev password; if your local seed uses another
one, pass it as `E2E_PASSWORD` (PowerShell: `$env:E2E_PASSWORD="..."`).

- One file per scenario, named after what it checks (`direct-booking.spec.ts`),
  with the Jira key in a comment at the top.
- **Parallel:** test files run in parallel (4 workers); tests inside a file
  run in order. A file that books uses **its own lab** (C201 direct booking,
  C203 requests, A118 / B112 / D104 / E012 the data-driven bookings), so two
  workers never compete for the same slot. Checks through the API filter by
  lab (`myReservationsAt`), since other workers book at the same time.
- **Data-driven:** `login.spec.ts` and `booking-labs.spec.ts` run the same
  steps for each row of a table (accounts, wrong inputs, labs); they opt in
  to running their rows in parallel with
  `test.describe.configure({ mode: "parallel" })`.
- **Logging in:** `e2e/auth.setup.ts` logs in once per run (professor and
  student) and saves the sessions. A test file starts logged in with
  `test.use({ storageState: STORAGE_STATE.professor })`, and the API helpers
  reuse those tokens. Do not log in in every test: the backend allows only 20
  logins per minute per IP (a full run makes about 11, so wait a minute
  between two runs).
- Shared helpers live in `e2e/helpers/`:
  - `calendar.ts`: `openLabCalendar(page, "C201")`, `findFreeRun(page, n)`
    (free slots from tomorrow on), `dragSelect` / `drag`, `slot`.
  - `api.ts`: prepare or check data without clicking, e.g.
    `book(request, "otherProfessor", {...})`, `myUpcoming(request, "professor")`.
  - `lists.ts`: `findRow(page, text)` pages through a paginated list.
- Tests book real slots, so they look for free ones instead of assuming a
  fixed time; reseed the database (`uv run python -m scripts.seed --reset`)
  when you want a clean start.
- When a test fails, the HTML report has a screenshot, a video and a trace.

## Coding style

[Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html),
checked with ESLint (`eslint-config-next`). Formatting is done by
[Prettier](https://prettier.io/) (default settings, which win where they differ
from the guide, e.g. double quotes) with
[prettier-plugin-tailwindcss](https://github.com/tailwindlabs/prettier-plugin-tailwindcss),
which also sorts Tailwind classes.

A pre-commit hook ([husky](https://typicode.github.io/husky/) +
[lint-staged](https://github.com/lint-staged/lint-staged)) runs `eslint --fix`
and `prettier --write` on the staged files. It is installed automatically by
`pnpm install`; if a commit is rejected, fix the ESLint errors it prints and
commit again.

- Components in `PascalCase`, functions and variables in `camelCase`, file
  names in `kebab-case` (as shadcn generates them).
- Code and identifiers in English; text shown to users in Romanian.
- Style with Tailwind classes and the theme variables from `globals.css`
  (`bg-background`, `text-muted-foreground`…), not hard-coded colors.

## Git workflow

- **Branches** are named after the Jira task: `<JIRA-KEY>-<short-description>`,
  e.g. `KAN-51-laboratories-page`. Branch off an up-to-date `main`, open a pull
  request, get a review from a teammate, then merge.
- **Commits** start with the Jira key of the task (taken from the branch name,
  `KAN-71-drag-select` → `KAN-71`), then follow
  [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

  ```
  <JIRA-KEY> <type>(<optional scope>): <short description>
  ```

  On GitHub the `KAN-…` key links to the Jira task (repository autolink).

  | Type       | Use for                                                 |
  | ---------- | ------------------------------------------------------- |
  | `feat`     | a new page, component or feature                        |
  | `fix`      | a bug fix                                               |
  | `style`    | visual / styling changes only                           |
  | `refactor` | code change that neither fixes a bug nor adds a feature |
  | `docs`     | README / documentation only                             |
  | `chore`    | dependencies, config, tooling                           |

  Scope is the page or area when it helps (`laboratories`, `auth`, `ui`).
  Description in English, imperative, lowercase, no trailing period:

  ```
  KAN-71 feat(calendar): select a longer interval by dragging over the slots
  KAN-51 feat(laboratories): add laboratories list page
  KAN-56 chore(ui): add shadcn toast
  ```
