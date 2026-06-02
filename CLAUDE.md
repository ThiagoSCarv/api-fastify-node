# api-rest-node

REST API built with Fastify, TypeScript, Zod validation, and OpenAPI docs via Scalar.

## Stack

- **Runtime**: Node.js (ESM — `"type": "module"`)
- **Language**: TypeScript (`strict`, `verbatimModuleSyntax`, `moduleResolution: nodenext`)
- **Framework**: Fastify 5 with `ZodTypeProvider`
- **Validation**: Zod + `fastify-type-provider-zod`
- **Docs**: `@fastify/swagger` + `@scalar/fastify-api-reference` at `/docs`
- **CORS**: `@fastify/cors`
- **Linter/Formatter**: Biome 2

## Project Structure

```
src/
  server.ts       # App entry point — registers plugins, starts server on :3333
```

Routes, controllers, schemas, and repositories go under `src/` in their own folders as the project grows.

## Linter & Formatter — Biome

**Always use Biome.** Never use ESLint or Prettier.

```bash
npm run format          # format all files
npx biome check .       # lint + format check
npx biome check --write . # lint + format fix
```

Biome config (`biome.json`):
- Indent: 2 spaces
- Line width: 80
- Quotes: double (`"`)
- Import sorting: automatic (`organizeImports: on`)

Run `npx biome check --write .` before committing any file.

## Architecture — SOLID & Clean Code

### Naming

- Files and folders: `kebab-case` (e.g. `create-user.ts`, `user-repository.ts`)
- Classes and types: `PascalCase`
- Functions and variables: `camelCase`
- Zod schemas: suffix with `Schema` (e.g. `createUserSchema`)

### Single Responsibility

Each file has one responsibility:

```
src/
  routes/          # HTTP handlers — only routing logic
  use-cases/       # Business rules — no HTTP, no DB
  repositories/    # Data access — no business logic
  schemas/         # Zod schemas shared across layers
  plugins/         # Fastify plugin registration
```

### Dependency Inversion

Use-cases receive repositories via constructor injection, never instantiate them directly.

```ts
class CreateUserUseCase {
  constructor(private readonly userRepository: UserRepository) {}
}
```

### Open/Closed — Routes

Register routes as Fastify plugins so they can be composed without touching existing code:

```ts
// src/routes/users.ts
export async function usersRoutes(app: FastifyInstance) {
  app.post('/users', { schema: createUserSchema }, handler)
}

// src/server.ts
app.register(usersRoutes, { prefix: '/api' })
```

### Clean Code Rules

- No comments unless the WHY is non-obvious. Code should be self-explanatory.
- No dead code. Delete unused variables, imports, and functions — Biome will warn.
- Keep functions small and focused. If a function needs a comment to explain what it does, split it.
- Validate input at the boundary (route schema). Trust internal layers.
- Avoid `any`. Use `unknown` and narrow with Zod or type guards.

## Database

- **Driver**: Knex 3 + SQLite3
- **Config**: `src/database/knex.ts` — exports the `db` instance
- **File**: `./tmp/database.db` (gitignored, created at runtime)
- Migrations go in `src/database/migrations/` and seeds in `src/database/seeds/`

## Dev Server

```bash
npm run dev    # tsx watch src/server.ts — hot reload
```

Server starts on `http://localhost:3333`.
Docs available at `http://localhost:3333/docs`.
