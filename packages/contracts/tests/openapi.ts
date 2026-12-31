import * as z from 'zod';
import { api, errorBody, ERROR_STATUS, type Endpoint, type ErrorCode } from '../src/index.ts';

type Json = Record<string, unknown>;

function schema(type: z.ZodType, io: 'input' | 'output'): Json {
  const json: Json = z.toJSONSchema(type, { io });
  delete json.$schema;
  return json;
}

function parameters(place: 'path' | 'query', shape: z.ZodObject | undefined) {
  if (!shape) return [];
  const { properties = {}, required = [] } = schema(shape, 'input') as { properties?: Json; required?: string[] };
  return Object.entries(properties).map(([name, value]) => ({ name, in: place, required: required.includes(name), schema: value }));
}

function operation(name: string, { summary, params, query, body, response, errors }: Endpoint) {
  const byStatus = Map.groupBy<number, ErrorCode>([...errors, ...(body ? ['BODY_TOO_LARGE'] as const : []), 'RATE_LIMITED', 'INTERNAL', 'UNAVAILABLE'], (code) => ERROR_STATUS[code]);
  return {
    operationId: name,
    summary,
    parameters: [...parameters('path', params), ...parameters('query', query)],
    ...(body && { requestBody: { required: true, content: { 'application/json': { schema: schema(body, 'input') } } } }),
    responses: {
      200: { description: 'Thành công', content: { 'application/json': { schema: schema(response, 'output') } } },
      ...Object.fromEntries([...byStatus].map(([status, codes]) => [status, {
        description: codes.join(', '),
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      }])),
    },
    ...(errors.includes('UNAUTHENTICATED') && { security: [{ session: [] }] }),
  };
}

export function openApiDocument(): string {
  const paths: Record<string, Json> = {};
  for (const [name, target] of Object.entries(api)) {
    (paths[target.path] ??= {})[target.method.toLowerCase()] = operation(name, target);
  }
  return `${JSON.stringify({
    openapi: '3.1.0',
    info: { title: 'Rider Trip API', version: '1' },
    paths,
    components: {
      schemas: { Error: schema(errorBody, 'output') },
      securitySchemes: { session: { type: 'http', scheme: 'bearer' } },
    },
  }, null, 2)}\n`;
}
