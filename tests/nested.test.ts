import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import raw from '../data/fixtures/demo-willow.json'
import { evaluate, schemeSchema, type Profile, type RuleExpression } from '../src/engine'

const record = schemeSchema.parse(raw)
const decide = (profile: Profile) => evaluate(profile, [record], 'in_force', '2026-11-30')[0]

describe('nested all/any eligibility', () => {
  it('emits the cited proof for each alternative and suppresses resolved missing fields', () => {
    const d = decide({ stage: 'Diploma', marks_percent: 95 })
    expect(d.state).toBe('eligible')
    expect(d.missing_information).toEqual([])
    expect(d.proof.tree).toMatchObject({ kind: 'all', children: [
      { result: 'TRUE' }, { kind: 'any', result: 'TRUE', children: [{ result: 'UNKNOWN' }, { result: 'TRUE' }] },
    ] })
    expect(d.proof.predicates.every(p => p.source.locator.length > 0)).toBe(true)
    expect(decide({ stage: 'Diploma', family_income: 100, marks_percent: 70 }).counterfactuals).toEqual([])
  })
  it('returns unknown for false OR unknown and false for a failed required stage', () => {
    expect(decide({ stage: 'Diploma', family_income: 400001 }).state).toBe('insufficient_information')
    expect(decide({ stage: 'SSC', marks_percent: 100 }).state).toBe('ineligible')
  })
  it('agrees with an independent interval oracle including missing attributes', () => {
    fc.assert(fc.property(fc.option(fc.integer({min:0,max:800000}), {nil:undefined}),
      fc.option(fc.integer({min:0,max:100}), {nil:undefined}), (income, marks) => {
        const d = decide({ stage: 'Diploma', family_income: income, marks_percent: marks })
        const expected = (income !== undefined && income <= 400000) || (marks !== undefined && marks >= 95)
          ? 'eligible' : income === undefined || marks === undefined ? 'insufficient_information' : 'ineligible'
        expect(d.state).toBe(expected)
      }))
  })
  it.each<RuleExpression>([{ all: ['stage', 'missing'] }, { any: ['stage', 'income', 'marks'] }, { all: ['stage'] }, { any: [] }])(
    'rejects dangling references, disconnected requirements or stage bypasses', logic => {
      const invalid = structuredClone(record)
      invalid.rule_versions[0].logic = logic
      expect(schemeSchema.safeParse(invalid).success).toBe(false)
    })
})
