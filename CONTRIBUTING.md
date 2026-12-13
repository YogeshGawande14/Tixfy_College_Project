# Contributing to Tixify

Thanks for contributing! Please follow these guidelines to keep the repository clean and easy to work with.

## Branches

- Work on your assigned development branch (e.g., `dev1`, `dev2`).
- Keep commits focused on a single logical change with clear commit messages.

## Before You Commit

- Run `git status` to verify no unintended files are staged.
- Do **not** commit build outputs, dependencies, or IDE folders such as:
  - `node_modules/`
  - `dist/`
  - `backend/target/`
  - `.idea/` or `.vscode/`
- Never quote entries in `.gitignore` — Git treats quotes as literal characters.

## Commit Message Style

Prefer short, descriptive prefixes:

- `docs:` — documentation changes
- `chore:` — tooling, config, or `.gitignore` updates
- `feat:` — new features
- `fix:` — bug fixes
