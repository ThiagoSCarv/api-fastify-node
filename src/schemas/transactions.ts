import { z } from "zod";

export const createTransactionBodySchema = z.object({
  title: z.string().min(1),
  amount: z.number().positive(),
  type: z.enum(["credit", "debit"]),
});

export const transactionParamsSchema = z.object({
  id: z.string().uuid(),
});
