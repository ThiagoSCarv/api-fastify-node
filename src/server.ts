import { buildApp } from "./app.js";

const app = buildApp();

try {
  await app.listen({ port: 3333, host: "0.0.0.0" });
  console.log("HTTP server running on port 3333!");
  console.log("Docs available at http://localhost:3333/docs");
} catch (error) {
  console.error(error);
  process.exit(1);
}
