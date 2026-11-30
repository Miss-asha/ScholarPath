import { describe, expect, it } from 'vitest'
import atlas from '../data/fixtures/demo-atlas.json'
import cedar from '../data/fixtures/demo-cedar.json'
import { schemeSchema } from '../src/engine'
import { buildRoadmap, laterStages } from '../src/engine/roadmap'

const schemes = [schemeSchema.parse(atlas), schemeSchema.parse(cedar)]
const date = '2026-11-29'
const student = { stage: 'Undergraduate', marks_percent: 82 } as const

describe('education roadmap', () => {
  it('uses three distinct stages with current rules and separately editable future assumptions', () => {
    const roadmap = buildRoadmap(student, schemes, date, [{ marks_percent: 60 }, { marks_percent: 90 }])
    expect(roadmap.map(p => p.profile.stage)).toEqual(['Undergraduate', 'Postgraduate', 'Doctoral / research'])
    expect(roadmap[0].matches[0].evaluation.state).toBe('eligible')
    expect(roadmap[1].matches[0].evaluation.state).toBe('ineligible')
    expect(roadmap[2].matches[0].evaluation.state).toBe('conditional')
    expect(student.marks_percent).toBe(82)
  })
  it('can explicitly clear inherited values, preserves untouched fields, and accepts alternative next stages', () => {
    const plans = buildRoadmap({ stage: 'HSC', marks_percent: 60, family_income: 10000 }, schemes, date,
      [{ stage: 'Diploma', marks_percent: undefined }, { stage: 'Undergraduate', marks_percent: undefined }])
    expect(plans.map(p => p.profile.stage)).toEqual(['HSC', 'Diploma', 'Undergraduate'])
    expect(plans[2].profile.family_income).toBe(10000)
    expect(plans[2].matches[0].evaluation.state).toBe('insufficient_information')
  })
  it('shows only known stage-supported rules on the chosen date and never promotes a proposal', () => {
    expect(buildRoadmap(student, schemes, '2020-01-01').every(step => step.matches.length === 0)).toBe(true)
    const proposed = { ...schemes[0], rule_versions: [{ ...schemes[0].rule_versions[0], status: 'proposed' as const }] }
    expect(buildRoadmap(student, [proposed], date)[0].matches).toEqual([])
  })
  it('handles absent stages, parallel school tracks, the terminal stage and mixed catalogues', () => {
    expect(buildRoadmap({}, schemes, date)).toEqual([{ profile: {}, matches: [] }])
    expect(laterStages('SSC')).not.toContain('Class 9–10')
    expect(laterStages('HSC')).not.toContain('Class 11–12')
    expect(buildRoadmap({ stage: 'Doctoral / research' }, schemes, date)).toHaveLength(1)
    expect(() => buildRoadmap(student, [schemes[0], { ...schemes[1], fixture: false }], date)).toThrow('single data mode')
  })
})
