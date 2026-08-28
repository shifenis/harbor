# App

Frontend context (Vite / TanStack Start). Talks to the backend REST API and renders the dashboard UI.

## Language

**Organization**:
The core tenant entity: the persisted account a user creates and manages. This is the domain and persistence name used across schemas, DTOs, and the backend controller.
_Avoid_: Client, Account (as a domain/type name)

**Cliente**:
The Italian user-facing label for an Organization. Same concept, presented to end users in the UI (dialog titles, toasts). It is a display label, never a distinct type — the underlying object is always an Organization.

**Slug**:
The URL-safe identifier used to address an Organization on every backend write endpoint (update, delete, members). Derived from the name when not supplied. Prefer `slug` over `id` when calling the API; `id` is used only for local React keys and optimistic temp rows.

**Active Tenant**:
The single Organization the user is currently working inside. It is a selection, not an entity: there is exactly one at a time, it persists across reloads, and it determines which Organization's data the dashboard shows. Every user with at least one Organization has an Active Tenant.
_Avoid_: "current provider", "selected client" (as type names) — the selected thing is always an Organization.

**Tenant Snapshot**:
The persisted `{ slug, name }` pair identifying the Active Tenant. It is display-only cache, never a source of truth: it exists so the switcher can render a label on first paint without a network call. The backend remains authoritative and may invalidate a snapshot at any time (Organization deleted, access revoked, different account).
_Avoid_: treating it as a full Organization — it deliberately carries no `id` or timestamps.

**Tenant-scoped**:
Said of a query or resource whose result depends on the Active Tenant. Tenant-scoped data belongs to one Organization and is meaningless under another, so it is discarded whenever the Active Tenant changes.
_Contrast_: global data (the current user, the Organization list itself), which survives a tenant switch.

**Onboarding State**:
The condition of a user who has no Organization yet. It is a valid state of the domain, not an error: the Organization list exists and is legitimately empty, and the only meaningful action is creating the first Organization. Creating one leaves this state; deleting the last one re-enters it.
_Avoid_: describing it as "not found" or a 404 — nothing is missing, and treating it as an error detaches the UI from the data that defines it.
