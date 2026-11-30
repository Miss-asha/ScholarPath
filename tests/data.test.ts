import { describe, expect, it } from 'vitest'
import { readCollection, validateCollection } from '../scripts/data'
import { schemeSchema, sourceSchema } from '../src/engine'
import raw from '../data/fixtures/demo-meridian.json'
import atlasRaw from '../data/fixtures/demo-atlas.json'

describe('data import and provenance gates', () => {
  it('validates the committed collections and executes every human/example case', async () => {
    const [verified, demo] = await Promise.all([
      readCollection('data/schemes', false), readCollection('data/fixtures', true),
    ])
    expect(verified.every(s => !s.fixture && s.verified_by && s.reviewed_by)).toBe(true)
    expect(demo.length).toBeGreaterThanOrEqual(3)
    expect(demo.every(s => s.fixture && !s.source_urls.apply)).toBe(true)
    expect(demo.some(s => s.rule_versions.some(r => r.status === 'proposed'))).toBe(true)
  })
  it('rejects a mixed production pack before resolving any sample case', () => {
    expect(() => validateCollection([raw], false)).toThrow(/incorrect data collection/)
  })
  it('rejects a fixture disguised as verified', () => {
    const record = { ...raw, fixture: false }
    expect(schemeSchema.safeParse(record).success).toBe(false)
    record.id = 'hypothetical'
    expect(schemeSchema.safeParse(record).success).toBe(false)
  })
  it('rejects an application link or verification attribution on synthetic records', () => {
    expect(schemeSchema.safeParse({ ...raw, verified_by: 'Reviewer' }).success).toBe(false)
    expect(schemeSchema.safeParse({ ...raw, source_urls: { guideline: null, apply: 'https://scholarships.gov.in' } }).success).toBe(false)
  })
  it.each([
    'https://gov.in.example.org/document', 'http://scholarships.gov.in', 'https://trusted@scholarships.gov.in',
    'file:///C:/source.pdf', 'javascript:alert(0)', 'https://aicte-india.org.example.com',
  ])('rejects invalid government source URLs', url => {
    expect(sourceSchema.safeParse({ ...raw.source, url }).success).toBe(false)
  })
  it('accepts a government URL with a specific source locator', () => {
    expect(sourceSchema.safeParse({ ...raw.source, url: 'https://mahadbt.maharashtra.gov.in', locator: 'Eligibility, item 2' }).success).toBe(true)
  })
  it('rejects overlap on the end date and an open-ended historical version', () => {
    const s = schemeSchema.parse(raw)
    s.rule_versions[0].valid_to = '2026-01-01'
    expect(schemeSchema.safeParse(s).success).toBe(false)
    s.rule_versions[0].valid_to = null
    expect(schemeSchema.safeParse(s).success).toBe(false)
  })
  it('rejects invalid cases, duplicate IDs, and unavailable compatibility targets', () => {
    const record = schemeSchema.parse(raw)
    expect(() => validateCollection([record], true)).toThrow(/Missing compatibility target/)
    expect(() => validateCollection([record, record], true)).toThrow(/Duplicate scheme ID/)
    record.conflicts = []
    record.test_cases[0].profile = { stage: 'Diploma' }
    expect(() => validateCollection([record], true)).toThrow(/failed data case/)
  })
  it('rejects contradictory pair evidence', () => {
    const a = schemeSchema.parse(raw)
    const b = schemeSchema.parse(atlasRaw)
    b.conflicts = [{ scheme_id: a.id, type: 'compatible', source: b.source }]
    expect(() => validateCollection([a, b], true)).toThrow(/Conflicting compatibility/)
  })
})
