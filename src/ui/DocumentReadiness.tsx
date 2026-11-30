import { useMemo } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { evaluate, type Profile, type Scheme } from '../engine'
import { applicableDocuments } from '../engine/documents'
import { Citation } from './display'
import type { PlanningState } from './planningState'
import './planning.css'

export interface DocumentProps {
  profile: Profile
  schemes: Scheme[]
  asOf: string
  planning: PlanningState
  onPlanningChange: (next: PlanningState) => void
  academicYear?: string
}

export function DocumentChecklist({ documents, planning, onPlanningChange }: Pick<DocumentProps, 'planning' | 'onPlanningChange'> & {
  documents: ReturnType<typeof applicableDocuments>
}) {
  const ready = documents.filter(item => planning.readyDocuments.includes(item.id)).length
  return <div className="document-checklist">
    {!documents.length ? <p>No documents are listed for an eligible or conditional match here.</p> : <>
      <p><strong>{ready} of {documents.length} ready</strong> · Mark the documents you have prepared. Only you can see this checklist in this session.</p>
      <progress max={documents.length} value={ready} aria-label="Documents ready"/>
      {documents.map(document => <div className="document-task" key={document.id}>
        <label><input type="checkbox" checked={planning.readyDocuments.includes(document.id)}
          onChange={event => onPlanningChange({ ...planning, readyDocuments: event.target.checked
            ? [...new Set([...planning.readyDocuments, document.id])] : planning.readyDocuments.filter(id => id !== document.id) })}/>
          <span><strong>{document.name}</strong><small>{document.scheme.name}</small></span></label>
        <details><summary>Why and how to prepare</summary><p>{document.reason}</p><p>{document.preparation}</p><Citation source={document.source}/></details>
      </div>)}
    </>}
  </div>
}

export function DocumentReadiness({ profile, schemes, asOf, planning, onPlanningChange, academicYear }: DocumentProps) {
  const documents = useMemo(() => {
    const years = [...new Set(schemes.map(scheme => scheme.academic_year))].sort().reverse()
    const year = academicYear || (years.includes(planning.year) ? planning.year : years[0])
    const records = schemes.filter(scheme => scheme.academic_year === year)
    return applicableDocuments(records, evaluate(profile, records, 'in_force', asOf))
  }, [profile, schemes, asOf, academicYear, planning.year])
  return <section className="plan-card"><div className="plan-section-heading"><ClipboardCheck size={20}/><h2>Document readiness</h2></div>
    <DocumentChecklist documents={documents} planning={planning} onPlanningChange={onPlanningChange}/>
  </section>
}

export default DocumentReadiness
