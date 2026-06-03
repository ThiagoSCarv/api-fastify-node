# api-rest-node

REST API for managing financial transactions, built with Fastify, TypeScript, Zod, and SQLite.

## Stack

- **Runtime**: Node.js (ESM)
- **Framework**: Fastify 5 + ZodTypeProvider
- **Validation**: Zod + fastify-type-provider-zod
- **Database**: Knex 3 + SQLite3
- **Docs**: Swagger + Scalar at `/docs`
- **Linter/Formatter**: Biome 2

## Setup

```bash
cp .env.example .env
npm install
npm run migrate:latest
npm run dev
```

Server runs on `http://localhost:3333`.  
Interactive docs at `http://localhost:3333/docs`.

## Environment Variables

| Variable       | Default              | Description              |
| -------------- | -------------------- | ------------------------ |
| `NODE_ENV`     | `production`         | Runtime environment      |
| `DATABASE_URL` | `./tmp/database.db`  | Path to SQLite database  |
| `PORT`         | `3333`               | HTTP server port         |

## API

All endpoints are prefixed with `/api/transactions`.  
Authentication is cookie-based: a `sessionId` cookie is set on the first transaction and must be present on subsequent requests.

### POST /api/transactions

Creates a new transaction. Sets a `sessionId` cookie if none exists.

#### Body

```json
{
  "title": "Salary",
  "amount": 5000,
  "type": "credit"
}
```

| Field    | Type                      | Description                              |
| -------- | ------------------------- | ---------------------------------------- |
| `title`  | `string` (min 1)          | Transaction description                  |
| `amount` | `number` (positive)       | Absolute value — sign is set by `type`   |
| `type`   | `"credit"` \| `"debit"`   | Credits add, debits subtract from total  |

#### Response: `201 No Content`

---

### GET /api/transactions

Lists all transactions for the current session.

#### Response: list

```json
{
  "transactions": [
    {
      "id": "uuid",
      "title": "Salary",
      "amount": 5000,
      "created_at": "2026-06-02T00:00:00.000Z"
    }
  ]
}
```

---

### GET /api/transactions/summary

Returns the account balance (sum of all transactions).

#### Response: summary

```json
{
  "summary": {
    "total": 4500
  }
}
```

---

### GET /api/transactions/:id

Returns a single transaction by ID.

#### Response: single transaction

```json
{
  "transaction": {
    "id": "uuid",
    "title": "Groceries",
    "amount": -150,
    "created_at": "2026-06-02T00:00:00.000Z"
  }
}
```

**Error responses**: `401 Unauthorized` (no session cookie) · `404 Not Found` (transaction not found or belongs to another session)

## Testing

Integration tests cover all routes using [Vitest](https://vitest.dev/) and [supertest](https://github.com/ladjs/supertest).

```bash
npm test               # run all tests once
npm run test:watch     # watch mode
npm run test:coverage  # coverage report
```

Tests run against an isolated SQLite database (`./tmp/test.db`) that is recreated automatically before each run.

## Database Scripts

```bash
npm run migrate:latest    # apply pending migrations
npm run migrate:rollback  # revert last migration batch
npm run migrate:make      # create a new migration file
npm run seed:run          # run seeds
npm run seed:make         # create a new seed file
```
