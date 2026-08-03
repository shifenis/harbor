# Graph Report - .  (2026-08-03)

## Corpus Check
- Corpus is ~31,471 words - fits in a single context window. You may not need a graph.

## Summary
- 817 nodes · 1229 edges · 43 communities (37 shown, 6 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 43 edges (avg confidence: 0.7)
- Token cost: 71,000 input · 3,790 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Backend Auth Decorators & Orgs API|Backend Auth Decorators & Orgs API]]
- [[_COMMUNITY_Dropdown UI Component|Dropdown UI Component]]
- [[_COMMUNITY_App Error & Theme Providers|App Error & Theme Providers]]
- [[_COMMUNITY_App tsconfig|App tsconfig]]
- [[_COMMUNITY_TanStack Router Setup|TanStack Router Setup]]
- [[_COMMUNITY_JWT Config & JWKS Keys|JWT Config & JWKS Keys]]
- [[_COMMUNITY_App Forms & Login|App Forms & Login]]
- [[_COMMUNITY_Root Package Config|Root Package Config]]
- [[_COMMUNITY_App Runtime Dependencies|App Runtime Dependencies]]
- [[_COMMUNITY_App Module & Health Controllers|App Module & Health Controllers]]
- [[_COMMUNITY_Docker & Deployment Architecture|Docker & Deployment Architecture]]
- [[_COMMUNITY_App Dev Dependencies|App Dev Dependencies]]
- [[_COMMUNITY_Backend tsconfig|Backend tsconfig]]
- [[_COMMUNITY_UI Package Config|UI Package Config]]
- [[_COMMUNITY_ESLint Config Package|ESLint Config Package]]
- [[_COMMUNITY_Shared tsconfig|Shared tsconfig]]
- [[_COMMUNITY_Backend Runtime Dependencies|Backend Runtime Dependencies]]
- [[_COMMUNITY_shadcn Components Config|shadcn Components Config]]
- [[_COMMUNITY_Better Auth Service Module|Better Auth Service Module]]
- [[_COMMUNITY_App NPM Scripts|App NPM Scripts]]
- [[_COMMUNITY_Dev-Only Guards & Zod Pipe|Dev-Only Guards & Zod Pipe]]
- [[_COMMUNITY_Env Package Config|Env Package Config]]
- [[_COMMUNITY_Auth Controller & DTOs|Auth Controller & DTOs]]
- [[_COMMUNITY_JWT Guard & Keys Service|JWT Guard & Keys Service]]
- [[_COMMUNITY_Internal User Admin Controller|Internal User Admin Controller]]
- [[_COMMUNITY_Backend Common tsconfig|Backend Common tsconfig]]
- [[_COMMUNITY_Obfuscated Logger|Obfuscated Logger]]
- [[_COMMUNITY_Jest Test Config|Jest Test Config]]
- [[_COMMUNITY_Package Metadata|Package Metadata]]
- [[_COMMUNITY_Internal Service & Mappers|Internal Service & Mappers]]
- [[_COMMUNITY_NestJS CLI Config|NestJS CLI Config]]
- [[_COMMUNITY_Me & JWKS Endpoints|Me & JWKS Endpoints]]
- [[_COMMUNITY_ESLint Flat Config|ESLint Flat Config]]
- [[_COMMUNITY_pnpm Peer Dependency Rules|pnpm Peer Dependency Rules]]
- [[_COMMUNITY_Vite Config|Vite Config]]
- [[_COMMUNITY_Backend Build tsconfig|Backend Build tsconfig]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 42|Community 42]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 25 edges
2. `AppDatabase` - 22 edges
3. `OrganizationsService` - 21 edges
4. `cn` - 20 edges
5. `scripts` - 18 edges
6. `compilerOptions` - 17 edges
7. `ObfuscatedLogger` - 16 edges
8. `compilerOptions` - 16 edges
9. `OrganizationsController` - 15 edges
10. `CurrentUser` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Traefik Dev Static Config` --semantically_similar_to--> `Traefik + ACME TLS (prod)`  [INFERRED] [semantically similar]
  infra/traefik/traefik.dev.yml → docker-compose.prod.yml
- `Backend Service (dev)` --references--> `NestJS Backend`  [INFERRED]
  docker-compose.yml → apps/backend/README.md
- `Harbor Docker Architecture Guide` --references--> `Harbor Dev Compose Stack`  [INFERRED]
  docs/DOCKER.md → docker-compose.yml
- `Harbor Docker Architecture Guide` --references--> `Harbor Prod Compose Stack`  [INFERRED]
  docs/DOCKER.md → docker-compose.prod.yml
- `DropdownPopover()` --calls--> `cn`  [EXTRACTED]
  apps/app/src/components/Dropdown.tsx → packages/ui/src/lib/cn.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Harbor Dev Stack Services** — docker_compose_traefik, docker_compose_postgres, docker_compose_valkey, docker_compose_backend, docker_compose_app [EXTRACTED 1.00]
- **Dashboard Auth Guard Flow** — apps_app_agents_dashboard_route_guard, apps_app_agents_fetch_session, apps_app_agents_better_auth [EXTRACTED 1.00]
- **Prod Deploy Migrate-Then-Backend Flow** — docker_compose_prod_migrate, docker_compose_postgres, docker_compose_backend, docker_compose_prod_traefik_tls [EXTRACTED 1.00]

## Communities (43 total, 6 thin omitted)

### Community 0 - "Backend Auth Decorators & Orgs API"
Cohesion: 0.06
Nodes (46): ApiBearerAuth, ApiOperation, Authenticated(), AuthUser, CurrentUser, AppDatabase, OrganizationsController, Authenticated (+38 more)

### Community 1 - "Dropdown UI Component"
Cohesion: 0.06
Nodes (46): ActionItemProps, BaseItemProps, CheckItemProps, DotsButtonProps, Dropdown, DropdownDotsButton(), DropdownItem(), DropdownItemProps (+38 more)

### Community 2 - "App Error & Theme Providers"
Cohesion: 0.06
Nodes (36): ForbiddenProps, GenericError(), getOrganizations, organizationsQuery(), applyTheme(), createThemeScript(), getResolvedTheme(), isTheme() (+28 more)

### Community 3 - "App tsconfig"
Cohesion: 0.05
Nodes (42): compilerOptions, allowImportingTsExtensions, jsx, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch (+34 more)

### Community 4 - "TanStack Router Setup"
Cohesion: 0.07
Nodes (28): getContext(), getRouter(), Register, @tanstack/react-router, Route, Route, Route, Route (+20 more)

### Community 5 - "JWT Config & JWKS Keys"
Cohesion: 0.10
Nodes (23): AppUserType, schema, CachedJwk, JwksRow, DATABASE, databaseProvider, db, pool (+15 more)

### Community 6 - "App Forms & Login"
Cohesion: 0.09
Nodes (21): useAppForm(), auth(), LoginForm(), loginRoute, signInEmailSchema, button, ButtonProps, ButtonVariants (+13 more)

### Community 7 - "Root Package Config"
Cohesion: 0.06
Nodes (34): devDependencies, prettier, turbo, typescript, engines, node, name, packageManager (+26 more)

### Community 8 - "App Runtime Dependencies"
Cohesion: 0.06
Nodes (31): dependencies, @animateicons/react, better-auth, class-variance-authority, clsx, @faker-js/faker, lucide, lucide-react (+23 more)

### Community 9 - "App Module & Health Controllers"
Cohesion: 0.09
Nodes (18): InternalModule, Module, AppController, Controller, Get, AppModule, Module, AppService (+10 more)

### Community 10 - "Docker & Deployment Architecture"
Cohesion: 0.10
Nodes (27): app — TanStack Start Dashboard, Better Auth (email+password), Protected Dashboard Route Guard, fetchSession Server Function, TanStack Intent Skill Loading, TanStack Start Framework, TanStack Start App Getting Started, NestJS Backend (+19 more)

### Community 11 - "App Dev Dependencies"
Cohesion: 0.08
Nodes (25): devDependencies, eslint, @repo/eslint-config, @tailwindcss/typography, @tanstack/devtools-vite, @tanstack/router-cli, @types/node, @types/react (+17 more)

### Community 12 - "Backend tsconfig"
Cohesion: 0.08
Nodes (25): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, declaration, emitDecoratorMetadata, esModuleInterop, experimentalDecorators, forceConsistentCasingInFileNames (+17 more)

### Community 13 - "UI Package Config"
Cohesion: 0.08
Nodes (24): dependencies, tailwind-variants, devDependencies, @repo/eslint-config, tailwindcss, @types/react, typescript, exports (+16 more)

### Community 14 - "ESLint Config Package"
Cohesion: 0.10
Nodes (20): devDependencies, eslint, eslint-config-prettier, @eslint/js, eslint-plugin-only-warn, eslint-plugin-prettier, eslint-plugin-react, eslint-plugin-react-hooks (+12 more)

### Community 15 - "Shared tsconfig"
Cohesion: 0.10
Nodes (19): compilerOptions, baseUrl, ignoreDeprecations, jsx, lib, module, moduleResolution, noEmit (+11 more)

### Community 16 - "Backend Runtime Dependencies"
Cohesion: 0.11
Nodes (19): dependencies, better-auth, @better-auth/drizzle-adapter, cookie-parser, drizzle-orm, jose, @nestjs/common, @nestjs/config (+11 more)

### Community 17 - "shadcn Components Config"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 18 - "Better Auth Service Module"
Cohesion: 0.16
Nodes (10): Inject, auth, AuthInstance, AuthService, GetSessionOptions, GetSessionResult, Inject, Injectable (+2 more)

### Community 19 - "App NPM Scripts"
Cohesion: 0.11
Nodes (18): scripts, build, db:generate, db:migrate, db:studio, dev, dev:docker, format (+10 more)

### Community 20 - "Dev-Only Guards & Zod Pipe"
Cohesion: 0.17
Nodes (7): InternalDevRoute(), InternalAccessGuard, Injectable, Injectable, ZodValidationPipe, createUserSchema, CreateUserSchemaDTO

### Community 21 - "Env Package Config"
Cohesion: 0.12
Nodes (15): devDependencies, @types/node, zod, exports, ./lib, name, peerDependencies, zod (+7 more)

### Community 22 - "Auth Controller & DTOs"
Cohesion: 0.22
Nodes (10): AuthController, Body, Controller, Post, Res, MeResponseDto, SignInEmailDto, SignInEmailResponseDto (+2 more)

### Community 23 - "JWT Guard & Keys Service"
Cohesion: 0.22
Nodes (5): JwtGuard, Injectable, KeysService, Inject, Injectable

### Community 24 - "Internal User Admin Controller"
Cohesion: 0.18
Nodes (8): InternalController, Body, Controller, Delete, Param, Post, Res, InternalDevRoute

### Community 25 - "Backend Common tsconfig"
Cohesion: 0.17
Nodes (11): compilerOptions, allowImportingTsExtensions, esModuleInterop, module, moduleResolution, noEmit, rewriteRelativeImportExtensions, strict (+3 more)

### Community 27 - "Jest Test Config"
Cohesion: 0.22
Nodes (9): jest, collectCoverageFrom, coverageDirectory, moduleFileExtensions, rootDir, testEnvironment, testRegex, transform (+1 more)

### Community 28 - "Package Metadata"
Cohesion: 0.25
Nodes (7): author, description, files, license, name, private, version

### Community 29 - "Internal Service & Mappers"
Cohesion: 0.43
Nodes (4): isBetterAuthErrorResponse(), InternalService, Injectable, SignUpEmailBody

### Community 30 - "NestJS CLI Config"
Cohesion: 0.29
Nodes (6): collection, compilerOptions, deleteOutDir, plugins, $schema, sourceRoot

### Community 31 - "Me & JWKS Endpoints"
Cohesion: 0.29
Nodes (3): Authenticated, Get, MeResponse

### Community 33 - "pnpm Peer Dependency Rules"
Cohesion: 0.40
Nodes (5): @better-auth/drizzle-adapter>drizzle-orm, better-auth>drizzle-orm, allowedVersions, pnpm, peerDependencyRules

## Knowledge Gaps
- **374 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+369 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AppDatabase` connect `Backend Auth Decorators & Orgs API` to `JWT Config & JWKS Keys`, `App Module & Health Controllers`, `Better Auth Service Module`, `JWT Guard & Keys Service`, `Internal User Admin Controller`, `Internal Service & Mappers`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Why does `ObfuscatedLogger` connect `Obfuscated Logger` to `App Module & Health Controllers`, `Better Auth Service Module`, `JWT Config & JWKS Keys`, `Internal Service & Mappers`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Why does `OrganizationsService` connect `Backend Auth Decorators & Orgs API` to `App Module & Health Controllers`, `JWT Config & JWKS Keys`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _376 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backend Auth Decorators & Orgs API` be split into smaller, more focused modules?**
  _Cohesion score 0.05775803144224197 - nodes in this community are weakly interconnected._
- **Should `Dropdown UI Component` be split into smaller, more focused modules?**
  _Cohesion score 0.05889724310776942 - nodes in this community are weakly interconnected._
- **Should `App Error & Theme Providers` be split into smaller, more focused modules?**
  _Cohesion score 0.05520614954577219 - nodes in this community are weakly interconnected._