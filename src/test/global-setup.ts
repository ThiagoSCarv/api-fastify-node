import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const TEST_DB = "./tmp/test.db";

export async function setup() {
  if (!existsSync("./tmp")) {
    mkdirSync("./tmp");
  }

  if (existsSync(TEST_DB)) {
    rmSync(TEST_DB);
  }

  execFileSync("npm", ["run", "migrate:latest"], {
    env: { ...process.env, DATABASE_URL: TEST_DB, NODE_ENV: "test" },
    stdio: "inherit",
  });
}
