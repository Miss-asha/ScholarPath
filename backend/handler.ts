import { z } from 'zod'
import { evaluate, profileSchema, isoDate, scenarios, type Scheme } from '../src/engine'
import verifiedPack from '../src/generated/pack.json'
import manifest from '../src/generated/pack-meta.json'

interface HttpEvent {
  requestContext: { http: { method: string; path: string } }
  rawPath?: string
  headers?: Record<string, string | undefined>
  body?: string | null
  isBase64Encoded?: boolean
}

const requestSchema = z.strictObject({
  profile: profileSchema,
  scenario: z.enum(scenarios).default('in_force'),
  asOf: isoDate,
})
const maxBytes = 8192

function json(statusCode: number, value: unknown) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    body: JSON.stringify(value),
  }
}

export function createHandler(schemes: Scheme[], packSha256: string) {
  return async (event: HttpEvent) => {
    const { method, path } = event.requestContext.http
    const route = event.rawPath ?? path
    if (method === 'GET' && route === '/health') {
      return json(200, { status: 'ok', verifiedSchemes: schemes.length, packSha256 })
    }
    if (method !== 'POST' || route !== '/evaluate') return json(404, { error: 'Route not found.' })
    const headers = Object.entries(event.headers ?? {})
    const mediaType = headers.find(([key]) => key.toLowerCase() === 'content-type')?.[1]?.split(';')[0].trim().toLowerCase()
    if (mediaType !== 'application/json') return json(415, { error: 'Use application/json.' })
    const body = event.body ?? ''
    if (body.length > (event.isBase64Encoded ? Math.ceil(maxBytes / 3) * 4 : maxBytes)) {
      return json(413, { error: 'Request too large.' })
    }
    const bytes = Buffer.from(body, event.isBase64Encoded ? 'base64' : 'utf8')
    if (bytes.length > maxBytes) return json(413, { error: 'Request too large.' })
    let parsed: unknown
    try {
      parsed = JSON.parse(bytes.toString('utf8'))
    } catch {
      return json(400, { error: 'Invalid JSON.' })
    }
    const input = requestSchema.safeParse(parsed)
    if (!input.success) return json(400, { error: 'Invalid profile, scenario or evaluation date.' })
    const { profile, scenario, asOf } = input.data
    return json(200, { results: evaluate(profile, schemes, scenario, asOf), packSha256 })
  }
}

export const handler = createHandler(verifiedPack as Scheme[], manifest.sha256)
