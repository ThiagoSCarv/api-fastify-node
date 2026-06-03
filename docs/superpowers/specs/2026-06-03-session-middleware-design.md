# Session Middleware — Design Spec

**Date:** 2026-06-03  
**Status:** Approved

## Problem

The session ID check (`if (!sessionId) return reply.status(401)...`) is duplicated in three GET routes inside `src/routes/transactions.ts`. Any change to the auth behavior must be replicated in all three places.

## Goal

Extract the check into a reusable `preHandler` middleware so each route declares its auth requirement explicitly and the logic lives in one place.

## Approach

**Approach A — `preHandler` per route** (selected)

Explicit declaration on each protected route. Clear at a glance which routes require auth. No magic scoping.

## Files

### New: `src/middlewares/check-session-id.ts`

- Exports `checkSessionId`, a Fastify `preHandler`-compatible function
- Reads `request.cookies.sessionId`
- Returns `401 { message: "Unauthorized" }` if absent
- No business logic, no DB access

### Modified: `src/routes/transactions.ts`

- `GET /` — add `preHandler: [checkSessionId]`, remove inline session check
- `GET /summary` — add `preHandler: [checkSessionId]`, remove inline session check
- `GET /:id` — add `preHandler: [checkSessionId]`, remove inline session check
- `POST /` — unchanged (creates the cookie)

## Out of Scope

- Changing the 401 response shape
- Applying auth to the POST route
- Creating a Fastify plugin or decorating the request object
