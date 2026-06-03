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

export function buildApp() {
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

  return app;
}
