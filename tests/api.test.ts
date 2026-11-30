import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createHandler, handler } from '../backend/handler'
import { evaluate, type Scheme } from '../src/engine'
import fixturePack from '../src/generated/demo-pack.json'
import verifiedPack from '../src/generated/pack.json'
import meta from '../src/generated/pack-meta.json'

const asOf = '2026-11-29'
const schemes = fixturePack as Scheme[]
const request = (body: string, method = 'POST', path = '/evaluate') => ({
  requestContext: { http: { method, path } },
  body, headers: { 'content-type': 'application/json; charset=UTF-8' },
})
const digest = createHash('sha256').update(readFileSync('src/generated/pack.json')).digest('hex')

describe('public HTTP API', () => {
  it('health identifies the deployed pack by its digest', async () => {
    expect(meta.sha256).toBe(digest)
    const response = await handler(request('', 'GET', '/health'))
    expect(JSON.parse(response.body)).toEqual({ status: 'ok', verifiedSchemes: verifiedPack.length, packSha256: digest })
  })
  it.each(['in_force', 'with_proposed'] as const)('matches browser engine by value with %s rules', async scenario => {
    const profile = { stage: 'Undergraduate' as const, marks_percent: 82, family_income: 300000, domicile: 'Maharashtra' }
    const adapter = createHandler(schemes, 'synthetic-test-pack')
    const response = await adapter(request(JSON.stringify({ profile, asOf, scenario })))
    expect(response.statusCode).toBe(200)
    expect(JSON.parse(response.body)).toEqual({ results: evaluate(profile, schemes, scenario, asOf), packSha256: 'synthetic-test-pack' })
    expect(schemes.length).toBeGreaterThan(0)
  })
  it('serves only the verified pack from the production entry point', async () => {
    const response = await handler(request(JSON.stringify({ profile: {}, asOf })))
    expect(JSON.parse(response.body)).toEqual({ results: evaluate({}, verifiedPack as Scheme[], 'in_force', asOf), packSha256: digest })
    expect(verifiedPack.every(scheme => !(scheme as Scheme).fixture)).toBe(true)
    expect(response.headers['cache-control']).toBe('no-store')
  })
  it.each(['{', '{}', '{"asOf":"2026-02-30","profile":{}}', '{"asOf":"2026-11-29","profile":{"family_income":-1}}',
    '{"asOf":"2026-11-29","profile":{"unexpectedIdentifier":"private-value"}}',
    '{"asOf":"2026-11-29","profile":{},"dataset":"demo"}'])('rejects invalid requests without echoing input', async body => {
    const response = await handler(request(body))
    expect(response.statusCode).toBe(400)
    expect(response.body).not.toContain('private-value')
  })
  it('accepts API Gateway base64 and handles media type, byte limits and routes', async () => {
    const body = Buffer.from(JSON.stringify({ profile: {}, asOf })).toString('base64')
    expect((await handler({ ...request(body), isBase64Encoded: true })).statusCode).toBe(200)
    expect((await handler({ ...request(body), headers: {} })).statusCode).toBe(415)
    expect((await handler(request('₹'.repeat(3000)))).statusCode).toBe(413)
    expect((await handler(request('', 'GET', '/evaluate'))).statusCode).toBe(404)
  })
})
