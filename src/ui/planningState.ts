import { costLines, evaluate, type CostLine, type Profile, type Scheme, type Stage, type Evaluation } from '../engine'
import { applicableDocuments } from '../engine/documents'
import { optimizeFunding, type Costs } from '../engine/funding'

export type DraftStage = { stage?: Stage; family_income?: string; marks_percent?: string; course_type?: string }
export interface PlanningState {
  budget: Record<CostLine, string>
  year: string
  readyDocuments: string[]
  future: [DraftStage, DraftStage]
}

export function initialPlanningState(demo: boolean): PlanningState {
  return {
    budget: demo ? { tuition: '60000', exam: '3000', hostel: '24000', maintenance: '12000', other: '1000' } :
      { tuition: '', exam: '', hostel: '', maintenance: '', other: '' },
    year: '', readyDocuments: [], future: [{}, {}],
  }
}

export function validBudgetLine(text: string) {
  return /^\d{1,10}$/.test(text) && Number(text) <= 1_000_000_000
}

export function financialWorkspace(
  schemes: Scheme[], evaluations: Evaluation[], planning: PlanningState, academicYear?: string,
) {
  const years = [...new Set(schemes.map(scheme => scheme.academic_year))].sort().reverse()
  const year = academicYear || (years.includes(planning.year) ? planning.year : years[0] || '')
  const records = schemes.filter(scheme => scheme.academic_year === year)
  const costs = costLines.every(line => validBudgetLine(planning.budget[line]))
    ? Object.fromEntries(costLines.map(line => [line, Number(planning.budget[line])])) as Costs : null
  const spending = costs ? costLines.reduce((sum, line) => sum + costs[line], 0) : null
  const plan = costs && records.length ? optimizeFunding(records, evaluations, costs, year) : null
  return { years, year, records, costs, spending, plan }
}

export function getPlanningSummary(profile: Profile, schemes: Scheme[], asOf: string, planning: PlanningState, academicYear?: string) {
  const evaluations = evaluate(profile, schemes, 'in_force', asOf)
  const { spending, plan, records } = financialWorkspace(schemes, evaluations, planning, academicYear)
  const documents = applicableDocuments(records, evaluations)
  return {
    educationCosts: spending, potential: plan?.knownCoverage ?? null, gap: plan?.gap ?? null,
    readyDocs: documents.filter(document => planning.readyDocuments.includes(document.id)).length,
    totalDocs: documents.length,
  }
}
