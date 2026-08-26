# Context Map

## Contexts

- [App](./apps/app/CONTEXT.md) — frontend (Vite/TanStack Start)
- backend — NestJS API (`apps/backend`)
- contracts — shared Zod schemas/DTOs (`packages/contracts`)
- ui — shared component library (`packages/ui`)

## Relationships

- **App → backend**: the App calls the backend REST API; organizations are addressed by `slug` (not `id`) on every write endpoint.
- **App ↔ contracts**: the App consumes the DTOs and schemas defined in contracts (`OrganizationResponseDto`, `CreateOrganizationDto`, `UpdateOrganizationDto`).
