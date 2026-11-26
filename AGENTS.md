<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project

Frontend of **Research Resource Manager** (USV lab booking), Echipa 4 | 3144a.
Next.js 16 App Router + React 19, Tailwind CSS 4, shadcn/ui (`base-nova`, Base
UI primitives, lucide icons), pnpm. Backend: FastAPI at `NEXT_PUBLIC_API_URL`
(default `http://localhost:8000/api/v1`), repo `usv-labs/usv-labs-backend`.

## Conventions

- Use **pnpm** (`pnpm add`, `pnpm dlx`), never npm or yarn.
- **UI is built only from shadcn components** (`src/components/ui/`): Button,
  Input/Textarea/Select, Field/FieldGroup for forms, InputGroup for inputs with
  icons, Dialog (desktop) / Drawer (mobile) for forms, AlertDialog for
  confirmations, DropdownMenu for menus, Card, Table, Badge, Avatar, Alert,
  Empty, Skeleton, Spinner, Pagination, Separator. No native `<select>`,
  `<table>`, `<datalist>` or hand-styled badges/alerts. If something is
  missing, add it with `pnpm dlx shadcn@latest add <name>` (answer "no" to
  overwriting `button.tsx`, which has the prototype variants). Shared list
  states live in `src/components/list-states.tsx`. `cn` comes from the `cn`
  package (re-exported by `src/lib/utils.ts`).
- Style with Tailwind classes and the theme tokens in `src/app/globals.css`
  (prototype palette: `bg-background` cream, `bg-ink`, `bg-brand` red,
  `heading-display` / `eyebrow` utilities); no hard-coded colors in pages.
  Design reference: the prototype SVGs in `../design/prototip/`.
- Server data via TanStack Query + `apiFetch` (`src/lib/api.ts`, handles the
  bearer token and refresh); shared client state in Zustand stores
  (`src/stores/`). Pages that need login call `useRequireAuth()`.
- Code and identifiers in English; user-facing text in Romanian (`lang="ro"`).
- Coding style: Google TypeScript Style Guide, enforced with `pnpm lint`;
  formatting by Prettier (+ Tailwind class sorting) via `pnpm format`.
  `pnpm build` must pass (it also type-checks).
- A husky pre-commit hook runs lint-staged (`eslint --fix` + `prettier --write`
  on staged files). Never bypass it with `--no-verify`.

## Git

- Commit messages start with the Jira key from the branch name, then follow
  Conventional Commits: `<JIRA-KEY> <type>(<scope>): <description>`, e.g.
  `KAN-71 feat(calendar): select a longer interval by dragging over the slots`;
  types `feat` / `fix` / `style` / `refactor` / `docs` / `chore`, description in
  English, imperative, lowercase, no trailing period. Details in README → Git workflow.
- Branches are named after the Jira task: `<JIRA-KEY>-<short-description>`.
- Never add `Co-Authored-By: Claude ...` or any other AI attribution line to
  commit messages or pull request descriptions.
