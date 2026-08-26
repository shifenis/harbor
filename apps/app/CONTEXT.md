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
