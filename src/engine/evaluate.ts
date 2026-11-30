import { z } from 'zod'
import { isoDate, profileSchema, scenarios, schemeSchema } from './schema'
import type { Predicate, Profile, RuleExpression, RuleVersion, Scenario, Scheme, Source, State } from './schema'

export type Truth = 'TRUE' | 'FALSE' | 'UNKNOWN'
export interface ProofPredicate extends Predicate {
  actual: string | number | boolean | null
  result: Truth
}
export type ProofTree =
  | { kind: 'predicate'; result: Truth; predicate: ProofPredicate }
  | { kind: 'all' | 'any'; result: Truth; children: ProofTree[] }

function buildProof(node: RuleExpression, leaves: Map<string, ProofPredicate>): ProofTree {
  if (typeof node === 'string') {
    const predicate = leaves.get(node)!
    return { kind: 'predicate', result: predicate.result, predicate }
  }
  const all = 'all' in node
  const children = (all ? node.all : node.any).map(child => buildProof(child, leaves))
  const decisive = all ? 'FALSE' : 'TRUE'
  const result = children.some(child => child.result === decisive) ? decisive
    : children.some(child => child.result === 'UNKNOWN') ? 'UNKNOWN' : all ? 'TRUE' : 'FALSE'
  return { kind: all ? 'all' : 'any', result, children }
}

// Once an alternative succeeds its other branches carry no unmet requirements.
function unresolvedLeaves(node: ProofTree): ProofPredicate[] {
  if (node.result === 'TRUE') return []
  return node.kind === 'predicate' ? [node.predicate] : node.children.flatMap(unresolvedLeaves)
}
export interface Evaluation {
  scheme_id: string
  state: State
  rule_version_used: string | null
  proof: { result: Truth; predicates: ProofPredicate[]; tree?: ProofTree }
  missing_information: (keyof Profile)[]
  counterfactuals: string[]
  limitations: string[]
  citations: Source[]
}

function prove(rule: Predicate, profile: Profile): ProofPredicate {
  const actual = profile[rule.attr] ?? null
  if (actual === null) return { ...rule, actual, result: 'UNKNOWN' }
  const required = rule.value
  let pass: boolean
  if (rule.op === 'in') {
    pass = Array.isArray(required) && required.includes(actual)
  } else if (rule.op === '==') {
    pass = actual === required
  } else if (typeof actual === 'number' && typeof required === 'number') {
    switch (rule.op) {
      case '<': pass = actual < required; break
      case '<=': pass = actual <= required; break
      case '>': pass = actual > required; break
      case '>=': pass = actual >= required; break
    }
  } else {
    throw new Error('Invalid numeric rule')
  }
  return { ...rule, actual, result: pass ? 'TRUE' : 'FALSE' }
}

function counterfactual(p: ProofPredicate): string[] {
  if (p.result !== 'FALSE') return []
  if (typeof p.actual !== 'number' || typeof p.value !== 'number') {
    const accepted = Array.isArray(p.value) ? p.value.join(' or ') : String(p.value)
    return [p.label + ' requires ' + accepted + '. Your profile records ' + p.actual + '.']
  }
  const income = p.attr === 'family_income'
  const scale = income ? 1 : 100
  const targetUnits = Math.round(p.value * scale) + (p.op === '>' ? 1 : p.op === '<' ? -1 : 0)
  const actualUnits = Math.round(p.actual * scale)
  if (targetUnits < 0 || targetUnits > (income ? 1_000_000_000 : 100 * scale)) {
    return [p.label + ' cannot be met within the supported input range.']
  }
  const gap = Math.abs(actualUnits - targetUnits) / scale
  const format = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 })
  const delta = income ? '₹' + format(gap) : format(gap) + (gap === 1 ? ' percentage point' : ' percentage points')
  const boundary = (income ? '₹' : '') + format(targetUnits / scale) + (income ? '' : '%')
  return [p.label + ' · Your value is ' + delta + (actualUnits > targetUnits ? ' above ' : ' below ') + 'the qualifying boundary of ' + boundary + '.']
}

function selectVersion(scheme: Scheme, scenario: Scenario, asOf: string): RuleVersion | undefined {
  const active = scheme.rule_versions.filter(v => v.valid_from <= asOf && (!v.valid_to || v.valid_to >= asOf))
  const baseline = active.find(v => v.status === 'in_force' || v.status === 'superseded')
  if (scenario === 'with_proposed') return active.find(v => v.status === 'proposed') ?? baseline
  return baseline
}

function evaluateOne(profile: Profile, scheme: Scheme, scenario: Scenario, asOf: string): Evaluation {
  const version = selectVersion(scheme, scenario, asOf)
  if (!version) {
    return {
      scheme_id: scheme.id, state: 'insufficient_information', rule_version_used: null,
      proof: { result: 'UNKNOWN', predicates: [] }, missing_information: [], counterfactuals: [],
      limitations: ['No applicable rule version is available for ' + asOf + '.'],
      citations: [scheme.source],
    }
  }
  const predicates = version.predicates.map(p => prove(p, profile))
  const tree = buildProof(version.logic ?? { all: predicates.map(p => p.id) }, new Map(predicates.map(p => [p.id, p])))
  const unresolved = [...new Map(unresolvedLeaves(tree).map(p => [p.id, p])).values()]
  const missing = unresolved.filter(p => p.result === 'UNKNOWN').map(p => p.attr)
  const result = tree.result
  let state: State = 'eligible'
  if (result === 'FALSE') state = 'ineligible'
  else if (result === 'UNKNOWN') state = 'insufficient_information'
  else if (version.status === 'proposed' || version.requires_external.length) state = 'conditional'
  const limitations = ['An award depends on the administering body and available funding.']
  if (scheme.fixture) limitations.push('Fictional demonstration record.')
  if (version.status === 'proposed') limitations.push('Scenario only. This revision has not been enacted.')
  for (const external of version.requires_external) limitations.push(external.label)
  const cited = [version.source, ...predicates.map(p => p.source), ...version.requires_external.map(c => c.source)]
  const citations = [...new Map(cited.map(s => [JSON.stringify(s), s])).values()]
  return {
    scheme_id: scheme.id, state, rule_version_used: version.id, proof: { result, predicates, tree },
    missing_information: [...new Set(missing)], counterfactuals: unresolved.flatMap(counterfactual),
    limitations, citations,
  }
}

export function evaluate(profile: Profile, schemes: Scheme[], scenario: Scenario, asOf: string): Evaluation[] {
  const input = profileSchema.parse(profile)
  isoDate.parse(asOf)
  z.enum(scenarios).parse(scenario)
  const records = z.array(schemeSchema).parse(schemes)
  return records.map(scheme => evaluateOne(input, scheme, scenario, asOf))
}
