const specification = {
  openapi: '3.1.0',
  info: {
    title: 'SchoolOS API',
    version: '1.0.0',
    description: 'Phase 1 tenancy and authentication APIs.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: {
        summary: 'Check API and database health',
        responses: {
          '200': { description: 'API and database are healthy' },
          '503': { description: 'Database is unavailable' },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a school and its first owner',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['schoolName', 'schoolSlug', 'ownerName', 'email', 'password'],
                properties: {
                  schoolName: { type: 'string', minLength: 2, maxLength: 160 },
                  schoolSlug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
                  campusName: { type: 'string', maxLength: 160 },
                  ownerName: { type: 'string', minLength: 2, maxLength: 160 },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 12, maxLength: 72 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'School registered; session cookie issued' },
          '400': { description: 'Invalid input' },
          '409': { description: 'School slug or email already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Create a school-scoped session',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tenantSlug', 'email', 'password'],
                properties: {
                  tenantSlug: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 1, maxLength: 72 },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated; session cookie issued' },
          '400': { description: 'Invalid input' },
          '401': { description: 'Invalid credentials or school' },
          '429': { description: 'Too many login attempts' },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Revoke the current session',
        responses: { '200': { description: 'Session revoked and cookie cleared' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get the current user, roles, permissions, and campus scopes',
        security: [{ cookieAuth: [] }],
        responses: {
          '200': { description: 'Current user' },
          '401': { description: 'Authentication required' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'schoolos_session' },
    },
  },
}

export function GET() {
  return Response.json(specification)
}
