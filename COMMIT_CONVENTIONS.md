# Git Commit Conventions

This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification tailored for our monorepo structure.

---

## Format

```gitcommit
<type>(<scope>): <short imperative description>

[optional body: explain WHAT changed and WHY]

[optional footer(s): issue references, BREAKING CHANGE]
```

---

## Types

| Type | Description |
| :--- | :--- |
| `feat` | A new feature or functionality |
| `fix` | A bug fix |
| `refactor` | Code restructuring without fixing a bug or adding a feature |
| `perf` | Performance improvement |
| `test` | Adding or updating tests |
| `docs` | Documentation-only updates |
| `chore` | Maintenance, dependencies, tooling, or build scripts |
| `style` | Formatting, missing semi-colons, whitespace (no code change) |

---

## Scopes (Monorepo Guidelines)

Keep scopes to a maximum of **two levels**: `<package>` or `<package>/<sub-scope>`.

### 1. Packages / Workspaces
* `backend`
* `frontend`
* `shared`
* `root` (or omit scope for repo-wide tool changes)

### 2. Sub-Scopes (Max 1 level deep)
Choose either a **business feature** or an **architectural layer** depending on the context:

- **By Feature (Domain-specific changes):**
  - `backend/auth`, `backend/booking`, `backend/hotels`, `frontend/checkout`, etc.
  - *Example:* `feat(backend/auth): add refresh token rotation endpoint`

- **By Layer (Cross-cutting or architectural changes):**
  - `backend/middleware`, `backend/database`, `backend/config`, `frontend/components`, `frontend/hooks`, etc.
  - *Example:* `refactor(backend/middleware): standardize validation error response`

> **Rule of thumb:**
> - If the change touches a specific business domain, use the **feature** (`backend/booking`).
> - If the change is cross-cutting / infrastructure, use the **layer** (`backend/middleware`).
> - Avoid 3+ levels (e.g. avoid `backend/booking/middleware`). Put deeper file details in the commit body.

---

## Rules & Best Practices

1. **Imperative Mood:** Use `add`, `fix`, `refactor` (not `added`, `fixes`, `refactored`).
2. **Length Limits:** Keep the first line ≤ **72 characters**.
3. **No Period:** Do not end the subject line with a period `.`.
4. **Use the Body for Detail:** Leave a blank line after the subject line and explain the context, what changed, and why.

---

## Examples

### Single-line commit
```gitcommit
fix(frontend/checkout): prevent double-click submission on payment button
```

### Multi-line commit with body
```gitcommit
refactor(backend/middleware): standardize validation error response

- Format error payloads into `{ errors: [{ field, message }] }`
- Remove stack trace leakage in non-development environments
- Align with frontend form error parser
```

### Breaking change
```gitcommit
feat(backend/auth)!: migrate authentication token to HTTP-only cookie

BREAKING CHANGE: Authorization header Bearer token is no longer supported for web clients.
```
