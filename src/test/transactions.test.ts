import supertest from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../app.js";
import { db } from "../database/knex.js";

interface Transaction {
  id: string;
  title: string;
  amount: number;
  created_at: string;
}

interface TransactionsListBody {
  transactions: Transaction[];
}

interface TransactionBody {
  transaction: Transaction;
}

interface SummaryBody {
  summary: { total: number };
}

function extractSessionId(setCookieHeader: string | string[] | undefined): string {
  if (!setCookieHeader) return "";
  const header = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
  const match = header.match(/sessionId=([^;]+)/);
  return match ? match[1] : "";
}

describe("Transactions routes", () => {
  const app = buildApp();

  beforeAll(async () => {
    await app.listen({ port: 0 });
  });

  afterAll(async () => {
    await app.close();
    await db.destroy();
  });

  afterEach(async () => {
    await db("transactions").del();
  });

  const api = () => supertest(app.server);

  describe("POST /api/transactions", () => {
    it("creates a credit transaction and returns 201", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" })
        .expect(201);
    });

    it("creates a debit transaction and returns 201", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Rent", amount: 1500, type: "debit" })
        .expect(201);
    });

    it("sets a session cookie when none is provided", async () => {
      const response = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" })
        .expect(201);

      expect(response.headers["set-cookie"]).toBeDefined();
      expect(response.headers["set-cookie"][0]).toContain("sessionId=");
    });

    it("does not override an existing session cookie", async () => {
      const response = await api()
        .post("/api/transactions")
        .set("Cookie", "sessionId=existing-session-id")
        .send({ title: "Salary", amount: 5000, type: "credit" })
        .expect(201);

      expect(response.headers["set-cookie"]).toBeUndefined();
    });

    it("stores debit amount as negative", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Rent", amount: 1000, type: "debit" })
        .expect(201);

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      const listResponse = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { transactions } = listResponse.body as TransactionsListBody;
      expect(transactions[0].amount).toBe(-1000);
    });

    it("returns 400 when title is missing", async () => {
      await api()
        .post("/api/transactions")
        .send({ amount: 100, type: "credit" })
        .expect(400);
    });

    it("returns 400 when amount is zero", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Test", amount: 0, type: "credit" })
        .expect(400);
    });

    it("returns 400 when amount is negative", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Test", amount: -50, type: "credit" })
        .expect(400);
    });

    it("returns 400 for an invalid transaction type", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Test", amount: 100, type: "transfer" })
        .expect(400);
    });
  });

  describe("GET /api/transactions", () => {
    it("returns 401 without a session cookie", async () => {
      await api().get("/api/transactions").expect(401);
    });

    it("returns an empty array when the session has no transactions", async () => {
      const response = await api()
        .get("/api/transactions")
        .set("Cookie", "sessionId=session-with-no-data")
        .expect(200);

      const { transactions } = response.body as TransactionsListBody;
      expect(transactions).toHaveLength(0);
    });

    it("lists all transactions for the session", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      await api()
        .post("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .send({ title: "Rent", amount: 1500, type: "debit" });

      const response = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { transactions } = response.body as TransactionsListBody;
      expect(transactions).toHaveLength(2);
    });

    it("does not return transactions from other sessions", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Other session income", amount: 9999, type: "credit" });

      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "My salary", amount: 3000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      const response = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { transactions } = response.body as TransactionsListBody;
      expect(transactions).toHaveLength(1);
      expect(transactions[0].title).toBe("My salary");
    });

    it("returns transactions with the expected shape", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      const response = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { transactions } = response.body as TransactionsListBody;
      expect(transactions[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          title: "Salary",
          amount: 5000,
          created_at: expect.any(String),
        }),
      );
    });
  });

  describe("GET /api/transactions/summary", () => {
    it("returns 401 without a session cookie", async () => {
      await api().get("/api/transactions/summary").expect(401);
    });

    it("returns zero when the session has no transactions", async () => {
      const response = await api()
        .get("/api/transactions/summary")
        .set("Cookie", "sessionId=empty-session")
        .expect(200);

      const { summary } = response.body as SummaryBody;
      expect(summary.total).toBe(0);
    });

    it("returns the correct total for credit transactions", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      await api()
        .post("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .send({ title: "Bonus", amount: 1000, type: "credit" });

      const response = await api()
        .get("/api/transactions/summary")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { summary } = response.body as SummaryBody;
      expect(summary.total).toBe(6000);
    });

    it("returns the correct total with mixed credit and debit", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      await api()
        .post("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`)
        .send({ title: "Rent", amount: 1500, type: "debit" });

      const response = await api()
        .get("/api/transactions/summary")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { summary } = response.body as SummaryBody;
      expect(summary.total).toBe(3500);
    });

    it("does not include other sessions in the summary", async () => {
      await api()
        .post("/api/transactions")
        .send({ title: "Other session", amount: 99999, type: "credit" });

      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "My income", amount: 500, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      const response = await api()
        .get("/api/transactions/summary")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { summary } = response.body as SummaryBody;
      expect(summary.total).toBe(500);
    });
  });

  describe("GET /api/transactions/:id", () => {
    it("returns 401 without a session cookie", async () => {
      await api()
        .get(`/api/transactions/${crypto.randomUUID()}`)
        .expect(401);
    });

    it("returns a specific transaction by id", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      const listResponse = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionId}`);

      const { transactions } = listResponse.body as TransactionsListBody;
      const { id } = transactions[0];

      const response = await api()
        .get(`/api/transactions/${id}`)
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(200);

      const { transaction } = response.body as TransactionBody;
      expect(transaction.id).toBe(id);
      expect(transaction.title).toBe("Salary");
      expect(transaction.amount).toBe(5000);
    });

    it("returns 404 for a non-existent id", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Salary", amount: 5000, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      await api()
        .get(`/api/transactions/${crypto.randomUUID()}`)
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(404);
    });

    it("does not return transactions from other sessions", async () => {
      const sessionAResponse = await api()
        .post("/api/transactions")
        .send({ title: "Session A income", amount: 5000, type: "credit" });

      const sessionA = extractSessionId(sessionAResponse.headers["set-cookie"]);

      const listResponse = await api()
        .get("/api/transactions")
        .set("Cookie", `sessionId=${sessionA}`);

      const { transactions } = listResponse.body as TransactionsListBody;
      const { id } = transactions[0];

      await api()
        .get(`/api/transactions/${id}`)
        .set("Cookie", "sessionId=session-b-different")
        .expect(404);
    });

    it("returns 400 for an invalid uuid in the path", async () => {
      const createResponse = await api()
        .post("/api/transactions")
        .send({ title: "Test", amount: 100, type: "credit" });

      const sessionId = extractSessionId(createResponse.headers["set-cookie"]);

      await api()
        .get("/api/transactions/not-a-valid-uuid")
        .set("Cookie", `sessionId=${sessionId}`)
        .expect(400);
    });
  });
});
