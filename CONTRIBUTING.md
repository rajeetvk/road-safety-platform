# Contributing

## Workflow

1. Create a branch from `main`: `feat/…`, `fix/…`, `docs/…` or `chore/…`.
2. Make a small change that does one thing, with a test for new behaviour.
3. Run the checks below.
4. Open a pull request. CI must pass before it is merged.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):
`feat(alerts): warn vehicles that arrive later`.

## Checks

```shell
npm run format
npm run lint
npm run typecheck
npm test
npm run test:e2e         # needs npm run infra:up, and the demo must be stopped
```

In `edge/vision`, with the virtual environment active:

```shell
ruff check . && ruff format . && pytest
```

## Rules

- **Structure:** group code by feature, not by type. [docs/CODE_MAP.md](docs/CODE_MAP.md)
  shows where things belong. Update it when you add a feature.
- **Backend:** controllers check input, services decide, repositories contain SQL.
  Modules react to each other through events.
- **Message formats** exist only in `packages/contracts`. Rebuild the packages after a
  change: `npm run build:packages`.
- **Database:** never edit a migration that is already on `main`. Add a new one.
- **Safety rules** are pure functions or classes, without network or clock access, and
  always have tests.
- **Secrets** go in `.env`. Add new settings to `.env.example` with a harmless value.
