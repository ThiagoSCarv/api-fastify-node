import type { Knex } from "knex";

declare module "knex/types/tables" {
  interface Tables {
    transactions: {
      id: string;
      session_id: string | null;
      title: string;
      amount: number;
      created_at: string;
    };
  }
}
