import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { db } from "../database/knex.js";
import {
  createTransactionBodySchema,
  transactionParamsSchema,
} from "../schemas/transactions.js";

export async function transactionsRoutes(app: FastifyInstance) {
  const router = app.withTypeProvider<ZodTypeProvider>();

  router.post(
    "/",
    {
      schema: {
        body: createTransactionBodySchema,
        tags: ["Transactions"],
      },
    },
    async (request, reply) => {
      const { title, amount, type } = request.body;

      let sessionId = request.cookies.sessionId;

      if (!sessionId) {
        sessionId = crypto.randomUUID();
        reply.setCookie("sessionId", sessionId, {
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
      }

      await db("transactions").insert({
        id: crypto.randomUUID(),
        session_id: sessionId,
        title,
        amount: type === "debit" ? -amount : amount,
      });

      return reply.status(201).send();
    },
  );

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
}
