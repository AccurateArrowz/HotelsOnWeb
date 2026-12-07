---
description: Project-specific coding conventions and guidelines for HotelsOnWeb
---

# HotelsOnWeb Project Guidelines

## Shared Schemas and Types
- Whenever creating validation schemas (e.g., Zod schemas) or TypeScript types/interfaces that can be shared across the project (frontend and backend), place them in the `shared/` package (`@hotelsonweb/shared`) when applicable instead of duplicating them in `frontend/` or `backend/`:
  - Place schemas in `shared/src/schemas/` (e.g., `*.schema.ts`) and re-export them from `shared/src/index.ts`.
  - Place types/interfaces in `shared/src/types/` and re-export them from `shared/src/types/index.ts` (which is re-exported from `shared/src/index.ts`).
  - Rebuild `@hotelsonweb/shared` (`npm run build` in `shared/`) after updating shared schemas or types so `dist/` stays in sync for consumers.
