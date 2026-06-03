import "dotenv/config";
import knex from "knex";

export const db = knex({
  client: "sqlite3",
  connection: {
    filename: process.env.DATABASE_URL ?? "./tmp/database.db",
  },
  useNullAsDefault: true,
});
