import fastify from 'fastify'
import { 
  serializerCompiler, 
  validatorCompiler, 
  jsonSchemaTransform, 
  type ZodTypeProvider 
} from 'fastify-type-provider-zod'
import {fastifySwagger} from '@fastify/swagger'
import {fastifyCors} from '@fastify/cors'
import ScalarApiReference from '@scalar/fastify-api-reference'

const app = fastify().withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)
app.register(fastifyCors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  // credentials: true,
})
app.register(fastifySwagger, {
  openapi: {
    info: {
      title: 'Webhook inspector API',
      description: 'API for inspecting webhook requests',
      version: '1.0.8',
    },
  },
  transform: jsonSchemaTransform,
})
app.register(ScalarApiReference, { routePrefix: '/docs' })

app.listen({ port: 3333, host: '0.0.0.0' }, () => {
  console.log('HTTP server running on port 3333!')
  console.log('Docs available at http://localhost:3333/docs')
})
