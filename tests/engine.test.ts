import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import meridianRaw from '../data/fixtures/demo-meridian.json'
import cedarRaw from '../data/fixtures/demo-cedar.json'
import { evaluate, profileSchema, schemeSchema } from '../src/engine'
import type { Predicate, Profile, Scenario, Scheme } from '../src/engine'

const meridian = schemeSchema.parse(meridianRaw)
const cedar = schemeSchema.parse(cedarRaw)
const today = '2026-11-29'
const student: Profile = { stage: 'Undergraduate', family_income: 300000 }
function decision(profile: Profile, scenario: Scenario = 'in_force', date = today, scheme: Scheme = meridian) {
  return evaluate(profile, [scheme], scenario, date)[0]
}

describe('eligibility decisions', () => {
  it.each([
    [250000, 'eligible'], [250001, 'ineligible'], [0, 'eligible'], [undefined, 'insufficient_information'],
  ] as const)('resolves a family income of %s to %s', (family_income, state) => {
    expect(decision({ stage: 'Undergraduate', family_income }).state).toBe(state)
  })

  it('preserves a missing fact even if a separate failure already decides the result', () => {
    const d = decision({ stage: 'Diploma' })
    expect(d).toMatchObject({ state: 'ineligible', proof: { result: 'FALSE' }, missing_information: ['family_income'] })
    expect(d.proof.predicates.map(p => [p.id, p.actual, p.result])).toEqual([
      ['stage', 'Diploma', 'FALSE'], ['income', null, 'UNKNOWN'],
    ])
  })

  it('requires independent assessment only after all known predicates pass', () => {
    expect(decision({ stage: 'Postgraduate', marks_percent: 81 }, 'in_force', today, cedar).state).toBe('conditional')
    expect(decision({ stage: 'Postgraduate' }, 'in_force', today, cedar).state).toBe('insufficient_information')
    expect(decision({ stage: 'Diploma' }, 'in_force', today, cedar).state).toBe('ineligible')
  })

  it('preserves the exact rupee gap, proof operands and provenance', () => {
    const d = decision(student)
    expect(d.counterfactuals[0]).toContain('₹50,000 above')
    expect(d.proof.predicates[1]).toMatchObject({ id: 'income', value: 250000, actual: 300000, result: 'FALSE' })
    expect(d.citations).toContainEqual(d.proof.predicates[1].source)
    expect(d.rule_version_used).toBe('baseline-2026')
  })

  it.each([
    ['<', 75, '0.01 percentage points above', 75],
    ['>', 75, '0.01 percentage points below', 75],
    ['>=', 75, '0.01 percentage points below', 74.99],
    ['==', 75, '1 percentage point above', 76],
  ] as const)('accounts for strictness and supported precision in %s comparisons', (op, threshold, gap, actual) => {
    const s = structuredClone(cedar)
    const p = s.rule_versions[0].predicates[1]
    p.op = op
    p.value = threshold
    const d = decision({ stage: 'Postgraduate', marks_percent: actual }, 'in_force', today, s)
    expect(d.counterfactuals[0]).toContain(gap)
  })

  it('can prove boolean false and an exact categorical rule', () => {
    const s = structuredClone(meridian)
    const base = s.rule_versions[1]
    const additions: Predicate[] = [
      { id: 'disability', label: 'Disability status', attr: 'disability', op: '==', value: false, source: base.source },
      { id: 'course', label: 'Course', attr: 'course_type', op: 'in', value: ['Engineering', 'Arts'], source: base.source },
    ]
    base.predicates.push(...additions)
    const d = decision({ stage: 'Undergraduate', family_income: 0, disability: false, course_type: 'Arts' }, 'in_force', today, s)
    expect(d.state).toBe('eligible')
    expect(d.proof.predicates[2].actual).toBe(false)
  })

  it('returns identical results on repeat calls and preserves input data', () => {
    const snapshot = JSON.stringify([student, meridian])
    expect(decision(student)).toEqual(decision(student))
    expect(JSON.stringify([student, meridian])).toBe(snapshot)
  })

  it('agrees with the independently specified income boundary for arbitrary integer values', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1_000_000 }), income => {
      const output = decision({ stage: 'Undergraduate', family_income: income })
      expect(output.state).toBe(income <= 250000 ? 'eligible' : 'ineligible')
    }))
  })
})

describe('effective dates and scenario isolation', () => {
  it('isolates the hypothetical change and preserves the profile', () => {
    expect(decision(student).state).toBe('ineligible')
    expect(decision(student, 'with_proposed')).toMatchObject({ state: 'conditional', rule_version_used: 'scenario-income-revision' })
    expect(decision({ stage: 'Undergraduate' }, 'with_proposed').state).toBe('insufficient_information')
    expect(decision({ ...student, family_income: 450001 }, 'with_proposed').state).toBe('ineligible')
  })
  it('uses inclusive date boundaries on the historical and current records', () => {
    expect(decision(student, 'in_force', '2025-12-31').rule_version_used).toBe('historic-2025')
    expect(decision(student, 'in_force', '2026-01-01').rule_version_used).toBe('baseline-2026')
    expect(decision(student, 'with_proposed', '2025-12-31').rule_version_used).toBe('historic-2025')
    expect(decision(student, 'in_force', '2024-12-31')).toMatchObject({ state: 'insufficient_information', rule_version_used: null })
  })
  it('excludes suspended versions from the baseline', () => {
    const s = structuredClone(meridian)
    s.rule_versions[1].status = 'suspended'
    expect(decision(student, 'in_force', today, s).rule_version_used).toBeNull()
  })
  it('uses the same baseline when a scheme has no proposal', () => {
    expect(decision(student, 'with_proposed', today, cedar)).toEqual(decision(student, 'in_force', today, cedar))
  })
  it('rejects invalid dates including wrong leap days', () => {
    expect(() => decision(student, 'in_force', '2025-02-29')).toThrow()
  })
})

describe('invalid inputs', () => {
  it.each([
    { family_income: -1 }, { family_income: '100000' }, { family_income: null }, { marks_percent: 101 },
    { marks_percent: 0.001 }, { disability: 'yes' }, { stage: 'unknown' }, { name: 'identifying field' },
  ])('rejects malformed or extra fields', fields => {
    expect(profileSchema.safeParse(fields).success).toBe(false)
  })
  it('rejects operators and operands that cannot evaluate against the profile', () => {
    const s = structuredClone(meridian)
    s.rule_versions[0].predicates[1].value = '300000'
    expect(() => evaluate(student, [s], 'in_force', today)).toThrow()
    s.rule_versions[0].predicates[1].value = [300000]
    expect(() => evaluate(student, [s], 'in_force', today)).toThrow()
  })
})
