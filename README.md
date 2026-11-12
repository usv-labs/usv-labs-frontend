# usv-labs-frontend

Frontend for **Research Resource Manager** – booking the USV laboratories
(Echipa 4 | 3144a). The backend lives in
[usv-labs/usv-labs-backend](https://github.com/usv-labs/usv-labs-backend).

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack, React Compiler) + React 19
- [Tailwind CSS 4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) (`base-nova` style, built on [Base UI](https://base-ui.com/)) + [lucide](https://lucide.dev/) icons
- TypeScript, ESLint, [pnpm](https://pnpm.io/)

## Getting started

Prerequisites: Node.js 20+ and pnpm (`corepack enable` picks the version from `package.json`).

```bash
pnpm install
cp .env.example .env.local      # API URL of the backend
pnpm dev                        # http://localhost:3000
```

The backend must be running on `http://localhost:8000` (see its README).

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

## Project structure

```
src/
  app/                # routes (App Router): one folder per page, layout.tsx, globals.css
  components/
    ui/               # shadcn components – added with `pnpm dlx shadcn@latest add <name>`
  lib/                # helpers (utils.ts exports `cn`)
public/               # static files
```

Add shadcn components through the CLI instead of writing them by hand; edit the
generated files only when a design change requires it.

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
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

  ```
  <type>(<optional scope>): <short description>
  ```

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
  feat(laboratories): add laboratories list page
  style(ui): match button colors to the prototype
  chore: add shadcn card component
  ```
