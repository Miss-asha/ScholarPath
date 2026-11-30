import { evaluate, stages, type Evaluation, type Profile, type Scheme, type Stage } from './index'

// SSC/HSC are separate selectable stages at the same level as their school bands.
const levels: Stage[][] = [
  ['Class 1–5'], ['Class 6–8'], ['Class 9–10', 'SSC'], ['Class 11–12', 'HSC'],
  ['Diploma'], ['Undergraduate'], ['Postgraduate'], ['Doctoral / research'],
]

export function laterStages(stage?: Stage): Stage[] {
  if (!stage) return []
  const index = levels.findIndex(level => level.includes(stage))
  return index < 0 ? [] : levels.slice(index + 1).flat()
}

function nextStage(stage?: Stage) {
  if (stage === 'HSC' || stage === 'Class 11–12') return 'Undergraduate'
  return laterStages(stage)[0]
}

export interface StageAssumptions {
  stage?: Stage
  family_income?: number
  marks_percent?: number
  course_type?: string
}

export interface StagePlan {
  profile: Profile
  matches: Array<{ scheme: Scheme; evaluation: Evaluation }>
}

export function buildRoadmap(
  profile: Profile,
  schemes: Scheme[],
  asOf: string,
  future: readonly [StageAssumptions, StageAssumptions] = [{}, {}],
): StagePlan[] {
  if (new Set(schemes.map(scheme => scheme.fixture)).size > 1) throw new Error('Choose a single data mode.')
  const profiles = [{ ...profile }]
  for (const assumptions of future) {
    const previousStage = profiles[profiles.length - 1].stage
    const choices = laterStages(previousStage)
    const stage = assumptions.stage && choices.includes(assumptions.stage)
      ? assumptions.stage : nextStage(previousStage)
    if (!stage) break
    profiles.push({ ...profile, ...assumptions, stage, course_type: assumptions.course_type, institution_type: undefined })
  }
  return profiles.map(student => {
    const records = student.stage && stages.includes(student.stage)
      ? schemes.filter(scheme => scheme.stage_tags.includes(student.stage!)) : []
    const evaluations = evaluate(student, records, 'in_force', asOf)
    const decisions = new Map(evaluations.map(item => [item.scheme_id, item]))
    return {
      profile: student,
      matches: records.flatMap(scheme => {
        const evaluation = decisions.get(scheme.id)
        return evaluation?.rule_version_used ? [{ scheme, evaluation }] : []
      }),
    }
  })
}
