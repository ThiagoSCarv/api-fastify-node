# api-rest-node

REST API built with Fastify, TypeScript, Zod validation, and OpenAPI docs via Scalar.

## Stack

- **Runtime**: Node.js (ESM — `"type": "module"`)
- **Language**: TypeScript (`strict`, `verbatimModuleSyntax`, `moduleResolution: nodenext`)
- **Framework**: Fastify 5 with `ZodTypeProvider`
- **Validation**: Zod + `fastify-type-provider-zod`
- **Docs**: `@fastify/swagger` + `@scalar/fastify-api-reference` at `/docs`
- **CORS**: `@fastify/cors`
- **Env**: `dotenv` — loaded via `dotenv/config`
- **Linter/Formatter**: Biome 2

## Project Structure

```text
src/
  app.ts              # Fastify app factory — buildApp() used by server and tests
  server.ts           # Entry point — calls buildApp(), binds to :3333
  env/
    index.ts          # Zod env schema — exports validated `env` object
  @types/
    knex.d.ts         # Knex table type declarations
  routes/
    index.ts          # Root router — composes all route modules
    transactions.ts   # Transactions CRUD endpoints
  schemas/
    transactions.ts   # Zod schemas for transactions routes
  database/
    knex.ts           # Knex instance — reads DATABASE_URL from process.env
    migrations/       # Knex migration files
    seeds/            # Knex seed files
  test/
    global-setup.ts   # Vitest global setup — recreates test.db and runs migrations
    transactions.test.ts  # Integration tests for all transaction routes
```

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
- **File**: set via `DATABASE_URL` env var (default `./tmp/database.db`, gitignored)
- **CLI config**: `knexfile.ts` — used by migration/seed scripts, reads `DATABASE_URL`
- Migrations go in `src/database/migrations/` and seeds in `src/database/seeds/`
- Copy `.env.example` to `.env` and set `DATABASE_URL` before running

```bash
npm run migrate:latest    # apply pending migrations
npm run migrate:rollback  # revert last migration batch
npm run migrate:make      # create a new migration file
npm run seed:run          # run seeds
npm run seed:make         # create a new seed file
```

## Requirements

### Functional

- [x] User must be able to create a new transaction
- [x] User must be able to get an account summary
- [x] User must be able to list all transactions
- [x] User must be able to get a specific transaction by id

### Non-Functional

- [x] Transactions must have a type: `credit` (adds to total) or `debit` (subtracts from total)
- [x] Users must be identifiable across requests (via session cookie)
- [x] Users can only view transactions they created

## Testing

- **Runner**: Vitest 4 + supertest
- **Config**: `vitest.config.ts` — sets `DATABASE_URL=./tmp/test.db` and `NODE_ENV=test`
- **Global setup**: `src/test/global-setup.ts` — deletes and recreates the test DB, runs migrations before the suite
- Test files live in `src/test/` and import `buildApp()` from `src/app.ts`
- Each test starts a Fastify server on port `0` (ephemeral) via `app.listen({ port: 0 })`
- `afterEach` truncates the `transactions` table to isolate tests

```bash
npm test               # run all tests once
npm run test:watch     # watch mode
npm run test:coverage  # coverage report
```

## Dev Server

```bash
npm run dev    # tsx watch src/server.ts — hot reload
```

Server starts on `http://localhost:3333`.
Docs available at `http://localhost:3333/docs`.
