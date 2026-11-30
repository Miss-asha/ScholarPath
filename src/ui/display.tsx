import type { Evaluation, Profile, Scheme } from '../engine'
import { ArrowRight, Check, CircleHelp, Link as LinkIcon, ShieldCheck, X, Clock3 } from 'lucide-react'

export const sampleProfile: Profile = { stage: 'Undergraduate', family_income: 300000, marks_percent: 82, domicile: 'Maharashtra' }
export const states = {
  eligible: 'Eligible under known rules', ineligible: 'Ineligible', conditional: 'Conditionally eligible',
  insufficient_information: 'Insufficient information',
} satisfies Record<Evaluation['state'], string>
export const fieldNames: Record<keyof Profile, string> = {
  application_kind:'Application route', board_percentile:'Board and stream percentile', entry_marks:'Qualifying examination marks', attendance_percent:'Attendance',
  stage: 'Academic stage', family_income: 'Annual family income', marks_percent: 'Academic marks',
  domicile: 'State of domicile', category: 'Category', course_type: 'Course type', institution_type: 'Institution type', disability: 'Disability status',
}
const rupees = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR', maximumFractionDigits:0})
export const money = (value:number) => rupees.format(value)
export function valueText(field:string, value:unknown):string {
  if (value === undefined || value === null) return 'Unspecified'
  if (Array.isArray(value)) return value.map(item => valueText(field, item)).join(' or ')
  if (field === 'family_income' && typeof value === 'number') return money(value)
  if (field === 'marks_percent' && typeof value === 'number') return value + '%'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}
export function Outcome({state}:{state:Evaluation['state']}) {
  const Icon = {eligible:Check, ineligible:X, conditional:Clock3, insufficient_information:CircleHelp}[state]
  return <span className={'outcome ' + state}><Icon size={14}/>{states[state]}</span>
}
export function Citation({source}:{source:Scheme['source']}) {
  return source.url
    ? <a className="citation" href={source.url} target="_blank" rel="noreferrer"><LinkIcon size={13}/>{source.locator} ↗</a>
    : <span className="citation"><LinkIcon size={13}/>{source.locator}</span>
}
export function NoRecords({demo,onDemo}:{demo:boolean;onDemo?:()=>void}) {
  return <section className="empty-panel"><span className="icon-tile teal"><ShieldCheck/></span>
    <h2>{demo ? 'No schemes available here' : 'Verified records are awaiting review'}</h2>
    <p>{demo ? 'Try another view or return to the workspace.' : 'The data team has yet to publish a human-verified scheme. Explore the workflow with a fictional student and clearly labelled sample records.'}</p>
    {onDemo && <button className="primary" onClick={onDemo}>Explore the demo <ArrowRight size={16}/></button>}
  </section>
}
export const safeToday = () => new Intl.DateTimeFormat('en-CA', {year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date())

