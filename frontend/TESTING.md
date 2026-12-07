# Frontend testing guideline

Frontend tests use Vitest with React Testing Library. Tests should protect user-visible behavior and critical contracts, not mirror the component implementation.

## What to test

- **Authentication and authorization:** valid login/signup requests, rejected credentials, schema boundaries, session restoration/logout, protected-route decisions, and role/permission boundaries. Include cases where a failed request must not mark a user authenticated.
- **High-impact user journeys:** booking totals and submission, availability/selection constraints, payment or confirmation outcomes, and owner/admin actions that change persisted data.
- **Risky async states:** loading, retries, stale responses, and errors when they affect whether users can safely continue or submit twice.
- **Shared contracts:** payload shape, query parameters, and meaningful API response handling at the boundary where the frontend consumes them.

Add a test when a regression could expose private data, grant access incorrectly, lose or duplicate a transaction, misstate availability or price, or block a core journey. Prefer a small number of representative boundary cases over exhaustive permutations.

## What not to test

- Static text, CSS classes, icon presence, or a trivial prop passthrough without behavioral risk.
- Private state, hook call counts, implementation-specific DOM structure, or snapshots of large components.
- The same validation rule independently in the schema, component, and API test when one test at the form boundary proves the user cannot submit invalid data.
- Backend behavior in frontend tests. Mock the network/API boundary and test how the UI responds; cover server rules in backend tests.

Use semantic queries (`getByRole`, `getByLabelText`) and assert outcomes a user or downstream feature relies on. Prefer `userEvent` when available; use `fireEvent` only for concise low-level interaction. Keep tests isolated, reset mocks, and avoid real network calls, timers, or credentials unless the test specifically controls them.

## Auth test priorities

The auth suite should establish that:

1. Valid login credentials reach the auth flow and success is reported only after it resolves.
2. Invalid form data never reaches the auth flow.
3. Server rejection is visible and does not report success.
4. Signup sends only the intended registration fields (never confirmation-only fields or privileged roles).
5. Session restore, logout, and protected route behavior keep authenticated state aligned with the server session.

The current initial suite covers login and signup form boundaries. Add provider/session and route tests as separate focused cases when extending auth coverage.

## Running tests

```sh
npm test                 # one run
npm run test:watch       # watch changed files
```

Coverage is a diagnostic for untested risk, not a target by itself. To generate a report, first add the Vitest coverage provider matching the installed Vitest version, then run `npm test -- --coverage`. Prioritize the critical branches above over a high percentage made up of low-value rendering checks.
