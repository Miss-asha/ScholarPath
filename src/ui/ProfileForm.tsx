import { useState, type FormEvent } from 'react'
import { ArrowRight, BookOpen, LockKeyhole, MapPin, Wallet } from 'lucide-react'
import { profileSchema, stages, type Profile, type Scheme } from '../engine'
import { fieldNames } from './display'

const domiciles = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']
export default function ProfileForm({profile,schemes,onSubmit}:{profile:Profile;schemes:Scheme[];onSubmit:(p:Profile)=>void}) {
  const [draft,setDraft] = useState<Profile>(profile)
  const [error,setError] = useState('')
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result=profileSchema.safeParse(draft)
    if (!result.success) { setError(result.error.issues.map(i=>i.message).join('. ')); return }
    onSubmit(result.data)
  }
  function choose(key:keyof Profile,value:string|number|boolean|undefined) {
    setDraft(old=>{const next={...old,[key]:value}; if(value===undefined) delete next[key]; return next})
    setError('')
  }
  function select(key:'stage'|'domicile'|'category'|'course_type'|'institution_type',choices:readonly string[]) {
    const options = new Set(choices)
    for (const scheme of schemes) for (const version of scheme.rule_versions) for (const rule of version.predicates) {
      if (rule.attr === key) for (const value of Array.isArray(rule.value) ? rule.value : [rule.value]) if(typeof value === 'string') options.add(value)
    }
    return <label>{fieldNames[key]}<select value={draft[key]??''} onChange={e=>choose(key,e.target.value||undefined)}>
      <option value="">Unspecified</option>{[...options].map(v=><option key={v}>{v}</option>)}</select></label>
  }
  return <div className="profile-layout"><div className="view-heading"><p className="eyebrow">Eligibility check</p><h1>Student profile</h1><p>Share the details you know. Each field is optional, and missing information appears in your results.</p></div>
  <form className="profile-form surface" onSubmit={save}>
    <fieldset><legend><BookOpen size={20}/> Education</legend><div className="form-grid">
      {select('stage',stages)}
      <label>Academic marks (%)<input type="number" inputMode="decimal" min="0" max="100" step=".01" placeholder="e.g. 82" value={draft.marks_percent??''} onChange={e=>choose('marks_percent',e.target.value===''?undefined:e.target.valueAsNumber)}/></label>
      {select('course_type',['General','Professional','Technical','Research'])}
      {select('institution_type',['Government','Government-aided','Private'])}
    </div></fieldset>
    <fieldset><legend><Wallet size={20}/> Household</legend><div className="form-grid">
      <label>Annual family income (₹)<input type="number" inputMode="numeric" min="0" max="1000000000" step="1" placeholder="e.g. 300000" value={draft.family_income??''} onChange={e=>choose('family_income',e.target.value===''?undefined:e.target.valueAsNumber)}/></label>
      {select('domicile',domiciles)}
      {select('category',['General','SC','ST','OBC','EWS','Other'])}
      <label>Disability status<select value={draft.disability===undefined?'':String(draft.disability)} onChange={e=>choose('disability',e.target.value===''?undefined:e.target.value==='true')}><option value="">Unspecified</option><option value="true">Yes</option><option value="false">No</option></select></label>
    </div></fieldset>
    {error && <p role="alert" className="error-note">{error}</p>}
    <div className="form-actions"><button className="primary" type="submit">View eligibility results <ArrowRight size={17}/></button>
    <button className="text-button" type="button" onClick={()=>{setDraft({});setError('')}}>Clear fields</button></div>
  </form>
  <aside className="profile-aside"><span className="icon-tile violet"><LockKeyhole/></span><h2>Your profile stays private</h2><p>Details stay in this session and clear when you refresh. Evaluation runs on this device by default.</p><hr/><MapPin size={18}/><strong>Coverage</strong><p>Central government and Maharashtra schemes, as records are verified.</p></aside>
  </div>
}

