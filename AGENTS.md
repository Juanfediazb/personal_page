# Agent rules

This repository is maintained by agents. Follow these rules for every change.

## Scope

- Work on code and documentation only.
- Do not create, restore or update tests. This repository has no test suite.
- Do not run `pnpm test`. There is no such script and no test framework
  installed.

## No tests

- Do not add test files, fixtures, mocks, snapshots or test configuration.
- Do not add test runners or testing libraries to `package.json`.
- Verify a change by reading the code and running the relevant build or
  development command instead.

## No comments

- Do not write comments in code: no line comments, block comments, section
  banners or commented out code.
- Do not add JSDoc or other doc comment blocks above functions.
- Keep code readable through clear names and small functions instead.
- Documentation belongs in `README.md` and `docs/`, not beside the code.

## Documentation

- Update `README.md` when a command, route, file or behaviour changes.
- Update `docs/` when the related notes change.
- Write documentation in plain prose: sentence case headings, no hyphens inside
  sentences, second person, active voice.

## Work

- Keep changes small and focused on the request.
- Prefer editing existing files over adding new ones.
- Never commit secrets. `.secrets` and `.dev.vars` stay untracked.
- Start commit messages with `[ADD]`, `[CHANGE]` or `[FIX]`.
