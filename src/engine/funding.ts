import { costLines, type Benefit, type CostLine, type Evaluation, type Scheme, type Source, type State } from './index'

export type Costs = Record<CostLine, number>
export const exactSearchLimit = 18

/** Caps use the same period as the stated rate. Monthly terms need a cited number of payable months. */
export function annualBenefit(benefit: Benefit): number | null {
  if (benefit.alternative_group || benefit.amount === null) return null
  const rate = Math.min(benefit.amount, benefit.cap ?? Infinity)
  if (benefit.period === 'academic_year') return rate
  return benefit.duration ? rate * benefit.duration.months : null
}

export function annualSchemeBenefit(scheme: Scheme): number | null {
  if (!scheme.benefits.length) return null
  let total = 0
  for (const benefit of scheme.benefits) {
    const value = annualBenefit(benefit)
    if (value === null) return null
    total += value
  }
  return total
}

const emptyCosts = (): Costs => ({ tuition: 0, exam: 0, hostel: 0, maintenance: 0, other: 0 })
const sum = (lines: Costs) => costLines.reduce((total, line) => total + lines[line], 0)
const compareIds = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0

function paise(rupees: number) {
  const value = Math.round(rupees * 100)
  if (!Number.isFinite(rupees) || rupees < 0 || !Number.isSafeInteger(value)) {
    throw new RangeError('Enter a non-negative INR amount within the supported currency range.')
  }
  return value
}

function mapCosts(lines: Costs, transform: (value: number) => number): Costs {
  const result = emptyCosts()
  for (const line of costLines) result[line] = transform(lines[line])
  return result
}

export interface Relationship {
  left: string
  right: string
  type: 'compatible' | 'exclusive' | 'unknown'
  sources: Source[]
}

export function relationship(left: Scheme, right: Scheme): Relationship {
  const forward = left.conflicts.filter(edge => edge.scheme_id === right.id)
  const backward = right.conflicts.filter(edge => edge.scheme_id === left.id)
  const evidence = [...forward, ...backward].filter(edge => edge.scope !== 'application')
  function permitsReceipt(edges: Scheme['conflicts']) {
    const supported = edges.filter(edge => edge.type === 'compatible')
    return supported.some(edge => !edge.scope) ||
      (supported.some(edge => edge.scope === 'award') && supported.some(edge => edge.scope === 'disbursement'))
  }
  let type: Relationship['type'] = 'unknown'
  if (evidence.some(edge => edge.type === 'exclusive')) type = 'exclusive'
  else if (permitsReceipt(forward) && permitsReceipt(backward) && evidence.every(edge => edge.type === 'compatible')) {
    type = 'compatible'
  }
  return { left: left.id, right: right.id, type, sources: evidence.map(edge => edge.source) }
}

export interface IndividualFunding {
  id: string
  state: State | null
  knownCoverage: number | null
  byLine: Costs | null
  eligibleForEstimate: boolean
  unpriced: string[]
  selected: boolean
  reason: string
}

interface Candidate {
  id: string
  lines: Costs
}

export interface FundingPlan {
  selected: string[]
  bestSingle: number | null
  knownCoverage: number | null
  gap: number | null
  spending: number
  byLine: Costs | null
  individuals: IndividualFunding[]
  pairs: Relationship[]
  excludedGroups: Array<{ scheme_ids: string[]; sources: Source[] }>
  completeSearch: boolean
  hasUnpricedEligibleBenefits: boolean
}

function individualCoverage(scheme: Scheme, costs: Costs) {
  const lines = emptyCosts()
  const unpriced: string[] = []
  let priced = false
  for (const benefit of scheme.benefits) {
    const annual = annualBenefit(benefit)
    if (annual === null) {
      unpriced.push(benefit.component)
      continue
    }
    priced = true
    const line = benefit.cost_line
    const budget = costs[line]
    const incremental = Math.min(paise(annual), budget - lines[line])
    lines[line] += incremental
  }
  if (!scheme.benefits.length) unpriced.push('Benefit amount unavailable')
  return { lines, unpriced, priced }
}

const exclusion: Record<State, string> = {
  eligible: 'Eligible under known rules',
  conditional: 'Requires external confirmation or a policy change',
  insufficient_information: 'More profile information is needed',
  ineligible: 'Outside the evaluated eligibility rules',
}

/** Optimize one academic year at a time. Inputs and outputs are INR; search arithmetic uses paise. */
export function optimizeFunding(
  schemes: Scheme[], evaluations: Evaluation[], costs: Costs, academicYear: string,
): FundingPlan {
  const spending = mapCosts(costs, paise)
  const totalSpending = sum(spending)
  if (!Number.isSafeInteger(totalSpending)) throw new RangeError('The total exceeds the supported currency range.')
  if (new Set(schemes.map(scheme => scheme.fixture)).size > 1) throw new Error('Choose a single data mode.')
  const records = schemes.filter(scheme => scheme.academic_year === academicYear)
    .sort((a, b) => compareIds(a.id, b.id))
  const results = new Map(evaluations.map(result => [result.scheme_id, result]))
  const candidates: Candidate[] = []
  const individuals: IndividualFunding[] = []
  let bestSingle: number | null = null
  let hasUnpricedEligibleBenefits = false

  for (const scheme of records) {
    const evaluation = results.get(scheme.id)
    const state = evaluation?.state ?? null
    const rule = scheme.rule_versions.find(version => version.id === evaluation?.rule_version_used)
    const { lines, unpriced, priced } = individualCoverage(scheme, spending)
    const knownCoverage = priced ? sum(lines) / 100 : null
    const row: IndividualFunding = {
      id: scheme.id, state, knownCoverage, byLine: priced ? mapCosts(lines, value => value / 100) : null,
      eligibleForEstimate: false, unpriced, selected: false,
      reason: state ? exclusion[state] : 'No evaluation available',
    }
    individuals.push(row)
    if (state !== 'eligible') continue
    if (!rule || rule.status === 'proposed' || rule.status === 'suspended') {
      row.reason = 'No applicable enacted version'
      continue
    }
    if (unpriced.length) hasUnpricedEligibleBenefits = true
    if (knownCoverage === null) {
      row.reason = 'Benefit amount needs verification'
      continue
    }
    row.eligibleForEstimate = true
    bestSingle = Math.max(bestSingle ?? 0, knownCoverage)
    if (knownCoverage > 0) candidates.push({ id: scheme.id, lines })
    else row.reason = 'No additional coverage for the costs entered'
  }

  const pairs: Relationship[] = []
  const groups = new Map<string, FundingPlan['excludedGroups'][number]>()
  for (const scheme of records) {
    for (const group of scheme.excluded_groups ?? []) {
      const ids = [...group.scheme_ids].sort(compareIds)
      const key = ids.join('/')
      const existing = groups.get(key)
      if (existing) existing.sources.push(group.source)
      else groups.set(key, { scheme_ids: ids, sources: [group.source] })
    }
  }
  const excludedGroups = [...groups.values()]
  function violatesGroup(ids: string[]) {
    return excludedGroups.some(group => group.scheme_ids.every(id => ids.includes(id)))
  }
  const neighbors = new Map(records.map(scheme => [scheme.id, new Set<string>()]))
  for (let i = 0; i < records.length; i++) {
    for (let j = i + 1; j < records.length; j++) {
      const edge = relationship(records[i], records[j])
      pairs.push(edge)
      if (edge.type === 'compatible') {
        neighbors.get(edge.left)!.add(edge.right)
        neighbors.get(edge.right)!.add(edge.left)
      }
    }
  }
  const completeSearch = candidates.length <= exactSearchLimit
  let best = { ids: [] as string[], lines: emptyCosts(), total: 0 }
  // Sorted depth-first traversal visits equal-size subsets in lexicographic order.
  function visit(start: number, ids: string[], lines: Costs) {
    const total = sum(lines)
    if (total > best.total || (total === best.total && ids.length < best.ids.length)) {
      best = { ids: [...ids], lines, total }
    }
    if (total === totalSpending) return
    for (let i = start; i < candidates.length; i++) {
      const candidate = candidates[i]
      if (!ids.every(id => neighbors.get(id)!.has(candidate.id))) continue
      const next = [...ids, candidate.id]
      if (violatesGroup(next)) continue
      const combined = { ...lines }
      for (const line of costLines) combined[line] += Math.min(spending[line] - lines[line], candidate.lines[line])
      if (sum(combined) > total) visit(i + 1, next, combined)
    }
  }
  if (completeSearch) visit(0, [], emptyCosts())
  for (const row of individuals) {
    row.selected = best.ids.includes(row.id)
    if (row.selected) row.reason = 'Selected for this estimate'
    else if (candidates.some(candidate => candidate.id === row.id)) {
      const incompatible = best.ids.some(id => !neighbors.get(row.id)!.has(id)) || violatesGroup([...best.ids, row.id])
      row.reason = !completeSearch ? 'Search limit exceeded'
        : incompatible ? 'Combination lacks mutual support or has an exclusion'
        : 'Another selection covers as much or more of the entered costs'
    }
  }
  const calculable = completeSearch && (bestSingle !== null || !hasUnpricedEligibleBenefits)
  return {
    selected: best.ids, bestSingle, individuals, pairs, excludedGroups, completeSearch, hasUnpricedEligibleBenefits,
    spending: totalSpending / 100,
    knownCoverage: calculable ? best.total / 100 : null,
    byLine: calculable ? mapCosts(best.lines, value => value / 100) : null,
    gap: calculable ? (totalSpending - best.total) / 100 : null,
  }
}
