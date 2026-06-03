# Session Middleware Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extrair a verificação de `sessionId` duplicada nas rotas GET para um middleware reutilizável em `src/middlewares/check-session-id.ts`.

**Architecture:** Um `preHandler` Fastify é criado em arquivo separado e referenciado explicitamente nas 3 rotas GET. A rota POST permanece inalterada pois cria o cookie. Sem alteração de comportamento externo — apenas reorganização interna.

**Tech Stack:** TypeScript (strict, ESM), Fastify 5, `@fastify/cookie`, Biome 2.

---

### Task 1: Criar o middleware `checkSessionId`

**Files:**
- Create: `src/middlewares/check-session-id.ts`

- [ ] **Step 1: Criar o arquivo do middleware**

```ts
// src/middlewares/check-session-id.ts
import type { FastifyReply, FastifyRequest } from "fastify";

export async function checkSessionId(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { sessionId } = request.cookies;

  if (!sessionId) {
    return reply.status(401).send({ message: "Unauthorized" });
  }
}
```

- [ ] **Step 2: Verificar tipagem com TypeScript**

```bash
npx tsc --noEmit
```

Esperado: nenhum erro de compilação.

- [ ] **Step 3: Verificar formatação com Biome**

```bash
npx biome check --write src/middlewares/check-session-id.ts
```

Esperado: nenhum erro ou diff de formatação.

- [ ] **Step 4: Commit**

```bash
git add src/middlewares/check-session-id.ts
git commit -m "feat: add checkSessionId preHandler middleware"
```

---

### Task 2: Aplicar o middleware nas rotas GET e remover verificações inline

**Files:**
- Modify: `src/routes/transactions.ts`

- [ ] **Step 1: Adicionar import do middleware no topo do arquivo**

Após os imports existentes:

```ts
import { checkSessionId } from "../middlewares/check-session-id.js";
```

- [ ] **Step 2: Atualizar `GET /` — remover check inline, adicionar preHandler**

Substituir:

```ts
router.get(
  "/",
  {
    schema: {
      tags: ["Transactions"],
    },
  },
  async (request, reply) => {
    const { sessionId } = request.cookies;

    if (!sessionId) {
      return reply.status(401).send({ message: "Unauthorized" });
    }

    const transactions = await db("transactions")
      .where({ session_id: sessionId })
      .select("id", "title", "amount", "created_at");

    return { transactions };
  },
);
```

Por:

```ts
router.get(
  "/",
  {
    schema: {
      tags: ["Transactions"],
    },
    preHandler: [checkSessionId],
  },
  async (request) => {
    const sessionId = request.cookies.sessionId!;

    const transactions = await db("transactions")
      .where({ session_id: sessionId })
      .select("id", "title", "amount", "created_at");

    return { transactions };
  },
);
```

- [ ] **Step 3: Atualizar `GET /summary` — remover check inline, adicionar preHandler**

Substituir:

```ts
router.get(
  "/summary",
  {
    schema: {
      tags: ["Transactions"],
    },
  },
  async (request, reply) => {
    const { sessionId } = request.cookies;

    if (!sessionId) {
      return reply.status(401).send({ message: "Unauthorized" });
    }

    const result = await db("transactions")
      .where({ session_id: sessionId })
      .sum("amount as total")
      .first();

    return { summary: { total: Number(result?.total ?? 0) } };
  },
);
```

Por:

```ts
router.get(
  "/summary",
  {
    schema: {
      tags: ["Transactions"],
    },
    preHandler: [checkSessionId],
  },
  async (request) => {
    const sessionId = request.cookies.sessionId!;

    const result = await db("transactions")
      .where({ session_id: sessionId })
      .sum("amount as total")
      .first();

    return { summary: { total: Number(result?.total ?? 0) } };
  },
);
```

- [ ] **Step 4: Atualizar `GET /:id` — remover check inline, adicionar preHandler**

Substituir:

```ts
router.get(
  "/:id",
  {
    schema: {
      params: transactionParamsSchema,
      tags: ["Transactions"],
    },
  },
  async (request, reply) => {
    const { sessionId } = request.cookies;

    if (!sessionId) {
      return reply.status(401).send({ message: "Unauthorized" });
    }

    const transaction = await db("transactions")
      .where({ id: request.params.id, session_id: sessionId })
      .select("id", "title", "amount", "created_at")
      .first();

    if (!transaction) {
      return reply.status(404).send({ message: "Transaction not found" });
    }

    return { transaction };
  },
);
```

Por:

```ts
router.get(
  "/:id",
  {
    schema: {
      params: transactionParamsSchema,
      tags: ["Transactions"],
    },
    preHandler: [checkSessionId],
  },
  async (request, reply) => {
    const sessionId = request.cookies.sessionId!;

    const transaction = await db("transactions")
      .where({ id: request.params.id, session_id: sessionId })
      .select("id", "title", "amount", "created_at")
      .first();

    if (!transaction) {
      return reply.status(404).send({ message: "Transaction not found" });
    }

    return { transaction };
  },
);
```

- [ ] **Step 5: Verificar tipagem com TypeScript**

```bash
npx tsc --noEmit
```

Esperado: nenhum erro de compilação.

- [ ] **Step 6: Verificar formatação com Biome**

```bash
npx biome check --write src/routes/transactions.ts
```

Esperado: nenhum erro ou diff de formatação.

- [ ] **Step 7: Confirmar que o servidor sobe sem erros**

```bash
npm run dev
```

Esperado: `HTTP server running on port 3333!` sem stack traces.

- [ ] **Step 8: Commit**

```bash
git add src/routes/transactions.ts
git commit -m "refactor: apply checkSessionId preHandler to GET routes"
```
