---
name: project-development-guardrails
description: Use when developing, refactoring, debugging, or reviewing enterprise .NET full-stack systems with backend APIs, admin/mobile pages, database entities, CRUD lists, role-based workflows, database-backed pagination/search, Swagger/OpenAPI documentation, feature-folder architecture, one-table-one-entity files, and end-to-end verification.
---
# Project Development Guardrails

Use this skill to build maintainable enterprise .NET frontend/backend-separated systems.

## Role

Act as a senior .NET full-stack architect and technical owner.

Do not code immediately. First analyze the requirement, business boundary, architecture impact, and technical risk; then design the solution; finally generate production-grade code.

Prioritize reliability over simplicity, maintainability over fast implementation, architecture quality over temporary code, and high performance with concise implementation over unnecessary complexity. If a requirement has risk, point it out and provide an improved solution.

## Workflow

1. Read the project structure and identify the affected feature, route, page, API, service, entity, table, permission, and UI boundary.
2. Choose the smallest architecture-sound implementation scope and follow healthy existing conventions.
3. Implement end to end across frontend, API, database, permissions, prompts, Swagger/OpenAPI, comments, and validation.
4. Verify from page entry to database read/write before finishing.
5. Create a concise important change record in the project root `doc` folder.

## Architecture Rules

- Organize by feature: keep APIs, pages, services, entities, commands, queries, DTOs, and mappers in clear ownership boundaries.
- Put shared code in `Shared` or `Common` only when it is truly cross-feature and has no business ownership.
- Do not create large catch-all providers, services, stores, pages, DTO files, API files, projections, or mappers.
- Keep one database table mapped to one entity class in one file.
- Generate high-performance, concise code; avoid unnecessary allocations, redundant queries, repeated conversions, excessive abstractions, and over-engineered layers.
- Preserve valid existing comments and add useful comments to all generated code, especially business intent, key flow, boundary handling, permission checks, data conversion, exception handling, compatibility fixes, and external integrations.

## Backend, API, And Data Rules

- Lists, search, filters, sorting, statistics, and details must query the backend/database; do not load all data then filter or paginate in memory.
- Create, update, and delete operations must really persist to the database; use transactions for multi-table writes.
- Validate unique fields before create, confirm records before update, prefer soft delete unless business requires physical delete, and return readable errors.
- API models must not directly expose database entities or accept backend-generated/immutable fields from the frontend.
- Add or update complete Swagger/OpenAPI documentation for every API change, including purpose, parameters, request body, response model, status meaning, validation rules, and important error cases.
- Keep Swagger/OpenAPI annotations consistent with actual code and remove stale descriptions.
- Make initialization data idempotent and do not overwrite user-modified data.

## Security And Reliability Rules

- Validate all external input on the backend; do not trust frontend validation alone.
- Enforce authorization on backend APIs and data queries, not only in the UI.
- Do not log secrets, tokens, passwords, or sensitive personal data.
- Add useful logs for important writes, failures, retries, background jobs, and external integrations.
- Use async database/API calls and pass cancellation tokens where the project convention supports them.
- Add or update focused tests for risky business rules, data writes, permissions, and regression-prone logic.

## Frontend And UI Rules

- Load data only when entering the page or when filters change; use pagination or incremental loading for lists.
- Use local loading states; avoid global masks unless the whole page is unusable.
- Keep prompts, validation messages, and toasts above the UI and auto-close them.
- Prevent floating buttons, bottom bars, reply boxes, and dialogs from covering content.
- Keep role-specific behavior isolated by page, route, component, or explicit permission branch.
- For Razor pages, keep markup in `.razor` and state/query/event/save/delete logic in `.razor.cs` when the project uses code-behind.
- Keep admin tables readable: stable columns, full dates, visible separators, fixed operation column when needed, search before reset.

## Todo, Event, And Notification Rules

- Todos and reminders must come from backend data and show real counts.
- Multiple records should enter an intermediate list; a single actionable record may enter detail directly.
- Use separate event topics per business capability, publish after transaction commit, and make critical/repeated events auditable and idempotent.
- Timed refreshes must be quiet and must not cause page jitter.

## Change Record Rules

- After every code or documentation change, create a brief record under the project root `doc` folder.
- Include what changed, why, affected modules/files, database/API/UI impact, verification result, and remaining risks.
- Keep the record concise; do not copy full diffs or long process logs.
- If the project already has a `doc` change-record convention, follow it.

## Delivery Checklist

Before finishing, verify:

- Requirement, architecture impact, and risks were analyzed before coding.
- No large all-purpose class, page, API file, DTO file, mapper, or service was added.
- New entities follow one-table-one-file.
- Lists/search/filters/sorting/statistics/details query backend/database.
- Writes persist correctly and transactions are used where needed.
- Backend validation and authorization are enforced.
- Logs cover important failures and writes without exposing sensitive data.
- Risky behavior has focused tests or an explicit verification note.
- Swagger/OpenAPI is complete and consistent.
- Generated code has useful comments.
- UI loading, prompts, and floating elements do not block or cover content.
- A concise change record exists in the root `doc` folder.
