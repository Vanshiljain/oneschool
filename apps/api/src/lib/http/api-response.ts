export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function successBody<T>(data: T, meta?: Record<string, unknown>) {
  return { success: true as const, data, ...(meta ? { meta } : {}) }
}

export async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    throw new ApiError('INVALID_JSON', 'Request body must be valid JSON', 400)
  }
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) {
    throw new ApiError('ORIGIN_REQUIRED', 'An Origin header is required for this request', 403)
  }

  let originUrl: URL
  try {
    originUrl = new URL(origin)
    if (originUrl.protocol !== 'https:' && originUrl.protocol !== 'http:') {
      throw new Error('Unsupported origin protocol')
    }
  } catch {
    throw new ApiError('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed', 403)
  }

  let expectedOrigin: URL
  try {
    const configuredOrigin = process.env.APP_ORIGIN
    if (configuredOrigin) {
      expectedOrigin = new URL(configuredOrigin)
    } else {
      const requestUrl = new URL(request.url)
      const protocol = request.headers.get('x-forwarded-proto') ?? requestUrl.protocol.slice(0, -1)
      const host = request.headers.get('host') ?? requestUrl.host
      expectedOrigin = new URL(`${protocol}://${host}`)
    }
  } catch {
    throw new ApiError('SERVER_CONFIGURATION_ERROR', 'Request origin validation is not configured', 500)
  }

  if (originUrl.origin.toLowerCase() !== expectedOrigin.origin.toLowerCase()) {
    throw new ApiError('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed', 403)
  }
}
