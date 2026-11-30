import type { Evaluation, Scheme } from './index'

export function applicableDocuments(schemes: Scheme[], evaluations: Evaluation[]) {
  const decisions = new Map(evaluations.map(result => [result.scheme_id, result]))
  return schemes.flatMap(scheme => {
    const evaluation = decisions.get(scheme.id)
    if (!evaluation?.rule_version_used || !['eligible', 'conditional'].includes(evaluation.state)) return []
    return scheme.documents.map(document => ({
      id: JSON.stringify([scheme.id, scheme.academic_year, document.name]),
      name: document.name, source: document.source, scheme, state: evaluation.state,
      reason: document.reason ?? 'Listed in this scholarship’s application requirements.',
      preparation: document.preparation ?? 'Locate your copy and check the requirements in the cited checklist.',
    }))
  })
}
