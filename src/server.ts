import fastifyCookie from "@fastify/cookie";
import { fastifyCors } from "@fastify/cors";
import { fastifySwagger } from "@fastify/swagger";
import ScalarApiReference from "@scalar/fastify-api-reference";
import fastify from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { routes } from "./routes/index.js";

const app = fastify().withTypeProvider<ZodTypeProvider>();

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);
app.register(fastifyCors, {
  origin: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
});
app.register(fastifyCookie);
app.register(fastifySwagger, {
  openapi: {
    info: {
      title: "Transactions API",
      description: "API for managing financial transactions",
      version: "1.0.0",
    },
  },
  transform: jsonSchemaTransform,
});
app.register(ScalarApiReference, { routePrefix: "/docs" });
app.register(routes, { prefix: "/api" });

try {
  await app.listen({ port: 3333, host: "0.0.0.0" });
  console.log("HTTP server running on port 3333!");
  console.log("Docs available at http://localhost:3333/docs");
} catch (error) {
  console.error(error);
  process.exit(1);
}
