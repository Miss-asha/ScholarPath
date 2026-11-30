import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { extractNspSchemeList } from '../scripts/scrape/extract'
import { annualBenefit } from '../src/engine/funding'
import type { Benefit } from '../src/engine'

const snapshot = readFileSync('data/scrape/raw/https___scholarships_gov_in_All_Scholarships_action_2026-11-30.html','utf8')
const rows = extractNspSchemeList(snapshot,'https://scholarships.gov.in/All-Scholarships.action','2026-11-30')
it('replays the dated listing with distinct, department-scoped scheme identities',()=>{
  expect(rows).toHaveLength(31)
  expect(new Set(rows.map(row=>row.id)).size).toBe(31)
  expect(rows.every(row=>row.department && !/^(by |academic year|ministry of)/i.test(row.name))).toBe(true)
  expect(rows.filter(row=>row.catalog_id)).toHaveLength(8)
  expect(rows.find(row=>row.catalog_id==='central-nmmss')?.stage_tags).not.toContain('Undergraduate')
  expect(rows.filter(row=>/technical diploma/i.test(row.name)).every(row=>row.stage_tags.join()==='Diploma')).toBe(true)
  expect(rows.find(row=>row.catalog_id==='central-csss')?.guideline_url).toMatch(/CSSS/i)
})
it('withholds mutually exclusive financial rates until the applicable option is established',()=>{
  const b:Benefit={amount:12000,cap:null,period:'academic_year',alternative_group:'rate',component:'Rate',cost_line:'tuition',source:{url:null,locator:'Fictional boundary',retrieved_on:'2026-11-30'}}
  expect(annualBenefit(b)).toBeNull()
  expect(annualBenefit({...b,amount:20000})).toBeNull()
})

import { evaluate, schemeSchema, type Profile } from '../src/engine'
import willow from '../data/fixtures/demo-willow.json'
import css from '../data/review/nsp-central-sector.json'
import rpf from '../data/review/nsp-pmss-rpf.json'

// Exercise pending rule branches without manufacturing either reviewer or an official start date.
function exerciseDraft(draft: typeof css | typeof rpf, profile: Profile) {
  const base = schemeSchema.parse(willow)
  const fixture = base.rule_versions[0]
  const version = draft.rule_versions[0]
  const record = schemeSchema.parse({
    ...base, stage_tags: draft.stage_tags, rule_versions: [{
      ...fixture, logic: version.logic, predicates: version.predicates.map(p=>({...p,source:fixture.source})),
      requires_external:[{label:'Outstanding review',source:fixture.source}],
    }],
  })
  return evaluate(profile,[record],'in_force','2026-11-30')[0].state
}
it('keeps CSSS fresh percentile distinct from marks and evaluates renewal independently',()=>{
  const profile = {stage:'Undergraduate',application_kind:'Fresh',marks_percent:99,family_income:450000} as const
  expect(exerciseDraft(css,profile)).toBe('insufficient_information')
  expect(exerciseDraft(css,{...profile,board_percentile:80})).toBe('ineligible')
  expect(exerciseDraft(css,{...profile,board_percentile:80.01})).toBe('conditional')
  expect(exerciseDraft(css,{...profile,board_percentile:90,family_income:450001})).toBe('ineligible')
  expect(exerciseDraft(css,{...profile,application_kind:'Renewal',marks_percent:50,attendance_percent:75})).toBe('conditional')
})
it('evaluates fresh RPF thresholds against the prescribed entrance qualification',()=>{
  const p={stage:'Undergraduate',application_kind:'Fresh',marks_percent:95} as const
  expect(exerciseDraft(rpf,p)).toBe('insufficient_information')
  expect(exerciseDraft(rpf,{...p,entry_marks:60})).toBe('conditional')
  expect(exerciseDraft(rpf,{...p,entry_marks:59.99})).toBe('ineligible')
})

import {relationship} from '../src/engine/funding'
it('withholds combined funding when only applications or awards may coexist',()=>{
  const a=schemeSchema.parse(willow), b={...a,id:'demo-example'}
  const edge={scheme_id:b.id,type:'compatible' as const,source:a.source}
  a.conflicts=[{...edge,scope:'application'}]
  b.conflicts=[{...edge,scheme_id:a.id,scope:'application'}]
  expect(relationship(a,b).type).toBe('unknown')
  a.conflicts.push({...edge,scope:'award'})
  b.conflicts.push({...edge,scheme_id:a.id,scope:'award'})
  expect(relationship(a,b).type).toBe('unknown')
  a.conflicts.push({...edge,scope:'disbursement'})
  b.conflicts.push({...edge,scheme_id:a.id,scope:'disbursement'})
  expect(relationship(a,b).type).toBe('compatible')
  b.conflicts[2].type='exclusive'
  expect(relationship(a,b).type).toBe('exclusive')
})
