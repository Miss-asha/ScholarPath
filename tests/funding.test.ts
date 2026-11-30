import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import atlas from '../data/fixtures/demo-atlas.json'
import willow from '../data/fixtures/demo-willow.json'
import northstar from '../data/fixtures/demo-northstar.json'
import { evaluate, schemeSchema, type CostLine, type Scheme, type State } from '../src/engine'
import { exactSearchLimit, optimizeFunding, relationship, type Costs } from '../src/engine/funding'

const base = schemeSchema.parse(atlas)
const profile = { stage: 'Undergraduate', marks_percent: 82, family_income: 300000, domicile: 'Maharashtra' } as const
const year = '2026-27'
const date = '2026-11-29'
const empty: Costs = { tuition: 0, exam: 0, hostel: 0, maintenance: 0, other: 0 }
const budget = { tuition: 60000, exam: 3000, hostel: 24000, maintenance: 12000, other: 1000 }
const proved = evaluate(profile, [base], 'in_force', date)[0]

function award(id: string, amount: number | null, cost_line: CostLine = 'tuition'): Scheme {
  return { ...base, id, conflicts: [], benefits: [{ ...base.benefits[0], amount, cost_line }] }
}
function link(a: Scheme, b: Scheme, type: 'exclusive' | 'compatible' | 'unknown' = 'compatible') {
  a.conflicts.push({ scheme_id: b.id, type, source: base.source })
  b.conflicts.push({ scheme_id: a.id, type, source: base.source })
}
function plan(schemes: Scheme[], costs: Costs, state: State = 'eligible') {
  return optimizeFunding(schemes, schemes.map(scheme => ({ ...proved, scheme_id: scheme.id, state })), costs, year)
}

describe('funding estimates', () => {
  it('uses the live engine and selects the supported Atlas and Willow pair in the demo', () => {
    const schemes = [atlas, willow, northstar].map(item => schemeSchema.parse(item))
    const result = optimizeFunding(schemes, evaluate(profile, schemes, 'in_force', date), budget, year)
    expect(result.selected).toEqual(['demo-atlas', 'demo-willow'])
    expect(result.knownCoverage).toBeGreaterThan(result.bestSingle!)
    expect(result.gap! + result.knownCoverage!).toBe(result.spending)
  })
  it('caps each component and caps overlapping awards at the entered cost line', () => {
    const a = award('a', 500), b = award('b', 30)
    a.benefits[0].cap = 80
    link(a, b)
    const result = plan([a, b], { ...empty, tuition: 95, exam: 15 })
    expect(result.knownCoverage).toBe(95)
    expect(result.bestSingle).toBe(80)
    expect(result.byLine).toEqual({ ...empty, tuition: 95 })
    expect(result.gap).toBe(15)
  })
  it('requires support from both awards and gives an exclusion precedence', () => {
    const a = award('a', 3), b = award('b', 7)
    expect(relationship(a, b)).toMatchObject({ type: 'unknown', sources: [] })
    a.conflicts.push({ type: 'compatible', scheme_id: 'b', source: base.source })
    expect(relationship(a, b).type).toBe('unknown')
    b.conflicts.push({ type: 'exclusive', scheme_id: 'a', source: base.source })
    expect(relationship(a, b).type).toBe('exclusive')
    expect(plan([a, b], { ...empty, tuition: 10 }).selected).toEqual(['b'])
  })
  it('prefers fewer awards and breaks remaining ties by stable scheme ID', () => {
    const a = award('a', 6), b = award('b', 4), c = award('c', 10), d = award('d', 10)
    link(a, b)
    expect(plan([d, b, c, a], { ...empty, tuition: 100 }).selected).toEqual(['c'])
  })
  it('honours a cited group exclusion even when every pair is supported', () => {
    const a = award('a', 10), b = award('b', 20), c = award('c', 15)
    link(a, b); link(b, c); link(a, c)
    a.excluded_groups = [{ scheme_ids: ['c', 'a', 'b'], source: base.source }]
    b.excluded_groups = [{ scheme_ids: ['a', 'b', 'c'], source: base.source }]
    const result = plan([a, b, c], { ...empty, tuition: 100 })
    expect(result.selected).toEqual(['b', 'c'])
    expect(result.knownCoverage).toBe(35)
    expect(result.excludedGroups).toEqual([{ scheme_ids: ['a', 'b', 'c'], sources: [base.source, base.source] }])
  })
  it('keeps unknown and mixed component values visible', () => {
    const unknown = award('unknown', null)
    expect(plan([unknown], budget)).toMatchObject({ knownCoverage: null, gap: null, bestSingle: null, hasUnpricedEligibleBenefits: true })
    const mixed = award('mixed', 10)
    mixed.benefits.push({ ...mixed.benefits[0], amount: null, component: 'Unpriced maintenance' })
    const result = plan([mixed], budget)
    expect(result.knownCoverage).toBe(10)
    expect(result.individuals[0].unpriced).toEqual(['Unpriced maintenance'])
    expect(result.hasUnpricedEligibleBenefits).toBe(true)
  })
  it.each(['conditional', 'insufficient_information', 'ineligible'] as const)('excludes %s decisions from estimates', state => {
    expect(plan([award('a', 1000)], budget, state)).toMatchObject({ knownCoverage: 0, selected: [], gap: 100000 })
  })
  it('excludes proposed, suspended and unmatched versions even with stale eligible input', () => {
    for (const status of ['proposed', 'suspended'] as const) {
      const scheme = award('a', 100)
      scheme.rule_versions = [{ ...scheme.rule_versions[0], status }]
      expect(plan([scheme], budget).selected).toEqual([])
    }
    const scheme = award('a', 100)
    scheme.rule_versions = []
    expect(plan([scheme], budget).selected).toEqual([])
  })
  it('keeps academic years separate and rejects a mixed data mode', () => {
    const a = award('a', 10), b = award('b', 10)
    b.academic_year = '2027-28'
    link(a, b)
    expect(plan([a, b], budget).individuals.map(r => r.id)).toEqual(['a'])
    expect(() => plan([a, { ...b, fixture: false }], budget)).toThrow('single data mode')
  })
  it('handles empty input, zero cost and invalid costs', () => {
    expect(plan([], empty)).toMatchObject({ knownCoverage: 0, gap: 0, selected: [] })
    expect(plan([award('a', 100)], empty)).toMatchObject({ knownCoverage: 0, gap: 0, selected: [] })
    for (const n of [NaN, Infinity, -1, Number.MAX_SAFE_INTEGER]) {
      expect(() => plan([], { ...empty, tuition: n })).toThrow(RangeError)
    }
  })
  it('keeps individual estimates when the exact size limit is exceeded', () => {
    const records = Array.from({ length: exactSearchLimit + 1 }, (_, i) => award(String(i), 100))
    expect(plan(records, budget)).toMatchObject({ completeSearch: false, knownCoverage: null, gap: null, bestSingle: 100 })
  })
  it('agrees with independent exhaustive enumeration on seeded random graphs', () => {
    const integers = fc.array(fc.integer({ min: 0, max: 300 }), { minLength: 1, maxLength: 7 })
    fc.assert(fc.property(integers, fc.integer({ min: 0, max: 0x3fffffff }), fc.integer({ min: 0, max: 300 }),
      (values, edgeBits, limit) => {
        const items = values.map((amount, i) => award('s' + i, amount, i % 2 ? 'hostel' : 'tuition'))
        let bit = 0
        const allowed = new Set<string>()
        for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
          if ((edgeBits >> bit++) & 1) {
            link(items[i], items[j])
            allowed.add([i, j].join('/'))
          }
        }
        let maximum = 0
        for (let mask = 1; mask < 2 ** values.length; mask++) {
          const selected = values.map((_, i) => i).filter(i => (mask >> i) & 1)
          if (!selected.every(i => selected.every(j => j <= i || allowed.has([i, j].join('/'))))) continue
          const totals = [0, 0]
          for (const i of selected) totals[i % 2] += values[i]
          maximum = Math.max(maximum, Math.min(limit, totals[0]) + Math.min(limit, totals[1]))
        }
        const costs = { ...empty, tuition: limit, hostel: limit }
        const result = plan(items, costs)
        expect(result.knownCoverage).toBe(maximum)
        expect(plan(items.reverse(), costs).selected).toEqual(result.selected)
        expect(result.gap).toBe(2 * limit - maximum)
      }), { seed: 87561, numRuns: 100 })
  })
})
