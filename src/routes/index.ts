import type { FastifyInstance } from "fastify";
import { transactionsRoutes } from "./transactions.js";

export async function routes(app: FastifyInstance) {
  app.register(transactionsRoutes, { prefix: "/transactions" });
}
