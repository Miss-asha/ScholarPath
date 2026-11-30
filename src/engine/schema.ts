import { z } from 'zod'

export const stages = [
  'Class 1–5', 'Class 6–8', 'Class 9–10', 'SSC', 'Class 11–12', 'HSC',
  'Diploma', 'Undergraduate', 'Postgraduate', 'Doctoral / research',
] as const
export const costLines = ['tuition', 'exam', 'hostel', 'maintenance', 'other'] as const
export const states = ['eligible', 'ineligible', 'conditional', 'insufficient_information'] as const
export const scenarios = ['in_force', 'with_proposed'] as const
const identifier = z.string().regex(/^[a-z][a-z0-9-]{0,79}$/)
const description = z.string().trim().min(1).max(1000)
const categoryText = z.string().trim().min(1).max(80)
const rupees = z.number().int().nonnegative().max(1_000_000_000)
const percent = z.number().min(0).max(100).refine(
  value => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
  'Marks support at most two decimal places',
)
export const isoDate = z.iso.date()
export const profileSchema = z.strictObject({
  stage: z.enum(stages).optional(),
  family_income: rupees.optional(),
  marks_percent: percent.optional(),
  board_percentile: percent.optional(),
  entry_marks: percent.optional(),
  attendance_percent: percent.optional(),
  application_kind: z.enum(['Fresh','Renewal']).optional(),
  domicile: categoryText.optional(),
  category: categoryText.optional(),
  course_type: categoryText.optional(),
  institution_type: categoryText.optional(),
  disability: z.boolean().optional(),
})
export type Profile = z.infer<typeof profileSchema>
export type Stage = typeof stages[number]
export type CostLine = typeof costLines[number]
export type State = typeof states[number]
export type Scenario = typeof scenarios[number]

const officialHosts = ['gov.in', 'nic.in', 'aicte-india.org']
const officialUrl = z.string().url().refine(value => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      officialHosts.some(host => url.hostname === host || url.hostname.endsWith('.' + host))
  } catch {
    return false
  }
}, 'Use an HTTPS official government or AICTE source')

export const sourceSchema = z.strictObject({
  url: officialUrl.nullable(),
  locator: description,
  retrieved_on: isoDate,
})
export type Source = z.infer<typeof sourceSchema>

const scalar = z.union([z.number().finite(), z.string().trim().min(1).max(80), z.boolean()])
const predicateSchema = z.strictObject({
  id: identifier,
  label: description,
  attr: profileSchema.keyof(),
  op: z.enum(['<=', '<', '>=', '>', '==', 'in']),
  value: z.union([scalar, z.array(scalar).min(1).max(100)]),
  source: sourceSchema,
}).superRefine((predicate, ctx) => {
  const { attr, op, value } = predicate
  const numeric = ['family_income','marks_percent','board_percentile','entry_marks','attendance_percent'].includes(attr)
  if ((op === 'in') !== Array.isArray(value) || (!numeric && op !== 'in' && op !== '==')) {
    ctx.addIssue({ code: 'custom', message: 'Operator and operand shape must match the profile attribute' })
  }
  const values = Array.isArray(value) ? value : [value]
  if (!values.every(item => profileSchema.shape[attr].safeParse(item).success)) {
    ctx.addIssue({ code: 'custom', message: 'Rule operand must be a valid value of its profile attribute' })
  }
})
export type Predicate = z.infer<typeof predicateSchema>
export type RuleExpression = string | { all: RuleExpression[] } | { any: RuleExpression[] }
const expression: z.ZodType<RuleExpression> = z.lazy(() => z.union([
  identifier,
  z.strictObject({ all: z.array(expression).min(1).max(100) }),
  z.strictObject({ any: z.array(expression).min(1).max(100) }),
]))

const ruleVersionSchema = z.strictObject({
  id: identifier,
  status: z.enum(['in_force', 'proposed', 'superseded', 'suspended']),
  valid_from: isoDate,
  valid_to: isoDate.nullable().optional(),
  source: sourceSchema,
  predicates: z.array(predicateSchema).min(1).max(100),
  logic: expression.optional(),
  requires_external: z.array(z.strictObject({ label: description, source: sourceSchema })),
}).superRefine((version, ctx) => {
  if (version.valid_to && version.valid_to < version.valid_from) {
    ctx.addIssue({ code: 'custom', message: 'Rule validity ends before it begins' })
  }
  if (version.status === 'superseded' && !version.valid_to) {
    ctx.addIssue({ code: 'custom', message: 'A superseded rule needs its last applicable date' })
  }
  if (new Set(version.predicates.map(p => p.id)).size !== version.predicates.length) {
    ctx.addIssue({ code: 'custom', message: 'Predicate ids must be unique within a rule version' })
  }
  if (version.logic !== undefined) {
    const referenced = new Set<string>()
    const requiredStages = new Set(version.predicates.filter(p => p.attr === 'stage').map(p => p.id))
    function requiresStage(node: RuleExpression): boolean {
      if (typeof node === 'string') {
        referenced.add(node)
        return requiredStages.has(node)
      }
      const branches = ('all' in node ? node.all : node.any).map(requiresStage)
      return 'all' in node ? branches.some(Boolean) : branches.every(Boolean)
    }
    if (!requiresStage(version.logic)) {
      ctx.addIssue({ code: 'custom', message: 'Every qualifying path must include an academic stage' })
    }
    if (referenced.size !== version.predicates.length || version.predicates.some(p => !referenced.has(p.id))) {
      ctx.addIssue({ code: 'custom', message: 'Logic must refer to all and only the cited predicates of this version' })
    }
  }
})
export type RuleVersion = z.infer<typeof ruleVersionSchema>
const benefitSchema = z.strictObject({
  component: description,
  cost_line: z.enum(costLines),
  amount: rupees.nullable(),
  cap: rupees.nullable(),
  alternative_group: identifier.optional(),
  period: z.enum(['academic_year', 'monthly']),
  duration: z.strictObject({ months: z.number().int().min(1).max(12), source: sourceSchema }).optional(),
  source: sourceSchema,
}).superRefine((benefit, ctx) => {
  if (benefit.period === 'academic_year' && benefit.duration) {
    ctx.addIssue({ code: 'custom', message: 'A payment duration belongs only on a monthly rate' })
  }
})
export type Benefit = z.infer<typeof benefitSchema>
const schemeShape = z.strictObject({
  id: identifier,
  name: description,
  department: description,
  jurisdiction: description,
  fixture: z.boolean(),
  stage_tags: z.array(z.enum(stages)).min(1),
  academic_year: z.string().regex(/^\d{4}-\d{2}$/),
  verified_on: isoDate.nullable(),
  verified_by: categoryText.nullable(),
  reviewed_by: categoryText.nullable(),
  source: sourceSchema,
  source_urls: z.strictObject({ guideline: officialUrl.nullable(), apply: officialUrl.nullable() }),
  deadline: z.strictObject({
    status: z.enum(['open', 'closed', 'unknown']),
    as_of: isoDate,
    source: sourceSchema.nullable(),
  }),
  rule_versions: z.array(ruleVersionSchema).min(1),
  benefits: z.array(benefitSchema),
  documents: z.array(z.strictObject({
    name: description, reason: description.optional(), preparation: description.optional(), source: sourceSchema,
  })),
  conflicts: z.array(z.strictObject({
    scheme_id: identifier,
    scope: z.enum(['application','award','disbursement']).optional(),
    type: z.enum(['compatible', 'exclusive', 'unknown']),
    source: sourceSchema,
  })),
  excluded_groups: z.array(z.strictObject({
    scheme_ids: z.array(identifier).min(3),
    source: sourceSchema,
  })).optional(),
  test_cases: z.array(z.strictObject({
    profile: profileSchema,
    scenario: z.enum(scenarios),
    as_of: isoDate,
    expected_state: z.enum(states),
    why: description,
  })).min(3),
})
export type Scheme = z.infer<typeof schemeShape>

export function sourcesFor(scheme: Scheme): Source[] {
  return [
    scheme.source,
    ...(scheme.deadline.source ? [scheme.deadline.source] : []),
    ...scheme.rule_versions.flatMap(v => [v.source, ...v.predicates.map(p => p.source), ...v.requires_external.map(c => c.source)]),
    ...[...scheme.benefits, ...scheme.documents, ...scheme.conflicts].map(item => item.source),
    ...scheme.benefits.flatMap(benefit => benefit.duration ? [benefit.duration.source] : []),
    ...(scheme.excluded_groups ?? []).map(group => group.source),
  ]
}

export const schemeSchema = schemeShape.superRefine((scheme, ctx) => {
  function fail(message: string) { ctx.addIssue({ code: 'custom', message }) }
  if (scheme.fixture !== scheme.id.startsWith('demo-')) fail('Fixture IDs must use the reserved demo- prefix')
  if (scheme.fixture) {
    if (scheme.verified_by || scheme.reviewed_by || scheme.verified_on || scheme.source_urls.apply ||
      scheme.source_urls.guideline || sourcesFor(scheme).some(source => source.url)) {
      fail('Fictional data cannot carry real official links or human verification')
    }
  } else {
    if (!scheme.verified_by || !scheme.reviewed_by || !scheme.verified_on ||
      scheme.verified_by.toLowerCase() === scheme.reviewed_by.toLowerCase()) fail('Two distinct named human reviewers and a verification date are required')
    if (!scheme.source_urls.guideline || sourcesFor(scheme).some(source => !source.url)) {
      fail('A government guideline and official URL for every claim are required')
    }
    if (scheme.verified_on && sourcesFor(scheme).some(source => source.retrieved_on > scheme.verified_on!)) {
      fail('Sources must be reviewed on or before verification')
    }
  }
  if (scheme.deadline.status !== 'unknown' && !scheme.deadline.source) fail('Known deadline status needs dated evidence')
  const targets = scheme.conflicts.map(edge => edge.scheme_id + "/" + (edge.scope ?? "receipt"))
  if (scheme.conflicts.some(edge => edge.scheme_id === scheme.id) || new Set(targets).size !== targets.length) fail('Compatibility edges must have unique, distinct targets')
  for (const group of scheme.excluded_groups ?? []) {
    if (!group.scheme_ids.includes(scheme.id) || new Set(group.scheme_ids).size !== group.scheme_ids.length) {
      fail('An excluded group must contain its owner and list each member once')
    }
  }
  const versions = scheme.rule_versions
  if (new Set(versions.map(v => v.id)).size !== versions.length) fail('Rule version IDs must be unique')
  for (const version of versions) {
    const stageRules = version.predicates.filter(p => p.attr === 'stage')
    if (!stageRules.length) fail('Each version needs an explicit academic stage rule')
    for (const rule of stageRules) {
      const values = Array.isArray(rule.value) ? rule.value : [rule.value]
      if (values.some(value => !scheme.stage_tags.includes(value as Stage))) fail('Stage rule contains an unlisted academic stage')
    }
  }
  for (let i = 0; i < versions.length; i++) {
    for (const b of versions.slice(i + 1)) {
      const a = versions[i]
      if ((a.status === 'proposed') !== (b.status === 'proposed')) continue
      if (a.valid_from <= (b.valid_to ?? '9999-12-31') && b.valid_from <= (a.valid_to ?? '9999-12-31')) {
        fail('Overlapping rule versions within one policy timeline: ' + a.id + ', ' + b.id)
      }
    }
  }
  const outcomes = new Set(scheme.test_cases.map(c => c.expected_state))
  if (!(outcomes.has('eligible') || outcomes.has('conditional')) || !outcomes.has('ineligible') ||
    !outcomes.has('insufficient_information')) fail('Supply independent positive, negative and missing-information cases')
})
