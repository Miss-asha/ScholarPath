import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, FileCheck2, MapPin, ShieldCheck, Wallet } from 'lucide-react'
import { profileSchema, stages, type Profile, type Scheme, type Stage } from '../engine'
import { laterStages } from '../engine/roadmap'
import { fieldNames, valueText } from './display'
import type { StudyPlan } from './studentSession'

const domiciles = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal']
const steps=[
  {id:'academic',name:'Academic background',Icon:BookOpen,help:'Start with the stage you are studying now.'},
  {id:'location',name:'Location & conditions',Icon:MapPin,help:'These details help evaluate residence and category requirements.'},
  {id:'financial',name:'Financial circumstances',Icon:Wallet,help:'Use the annual household figure relevant to your application.'},
  {id:'goals',name:'Educational goals',Icon:Compass,help:'Choose a future stage to explore in your roadmap.'},
  {id:'review',name:'Review your profile',Icon:FileCheck2,help:'Check your inputs before evaluating scholarship rules.'},
]
const higherStages:Stage[]=['Diploma','Undergraduate','Postgraduate','Doctoral / research']
type Fields={application_kind:string;board_percentile:string;entry_marks:string;attendance_percent:string;stage:string;marks_percent:string;course_type:string;institution_type:string;academicYear:string;domicile:string;category:string;disability:string;family_income:string;goal:string}
const stepKeys:(keyof Fields)[][]=[['stage','marks_percent','course_type','institution_type','academicYear','application_kind','board_percentile','entry_marks','attendance_percent'],['domicile','category','disability'],['family_income'],['goal']]
function startingFields(profile:Profile,study:StudyPlan): Fields {
  return {application_kind:profile.application_kind??'',board_percentile:String(profile.board_percentile??''),entry_marks:String(profile.entry_marks??''),attendance_percent:String(profile.attendance_percent??''),stage:profile.stage??'',marks_percent:String(profile.marks_percent??''),course_type:profile.course_type??'',institution_type:profile.institution_type??'',academicYear:study.academicYear??'',domicile:profile.domicile??'',category:profile.category??'',disability:String(profile.disability??''),family_income:String(profile.family_income??''),goal:study.goal??''}
}
function getStep(){return Math.max(0,steps.findIndex(s=>s.id===location.hash.split('/')[1]))}
export default function ProfileForm({profile,study,schemes,onSubmit,onCancel}:{profile:Profile;study:StudyPlan;schemes:Scheme[];onSubmit:(p:Profile,s:StudyPlan)=>void;onCancel:()=>void}) {
  const [draft,setDraft]=useState(()=>startingFields(profile,study))
  const [step,setStep]=useState(getStep)
  const [errors,setErrors]=useState<Partial<Record<keyof Fields,string>>>({})
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{const update=()=>{setStep(getStep());setErrors({});heading.current?.focus()};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[])
  function move(i:number){setStep(i);setErrors({});location.hash='assessment/'+steps[i].id}
  function choice(key:keyof Fields,value:string){setDraft(old=>{
    const next={...old,[key]:value}
    if(key==='stage'&&value!==old.stage){next.application_kind='';next.board_percentile='';next.attendance_percent='';next.entry_marks='';next.course_type='';next.institution_type='';if(!laterStages(value as Stage).includes(next.goal as Stage))next.goal=''}
    return next
  });setErrors(old=>({...old,[key]:undefined}))}
  const advanced=higherStages.includes(draft.stage as Stage)
  const goals=laterStages(draft.stage as Stage)
  function validate():Partial<Record<keyof Fields,string>>{
    const issues:Partial<Record<keyof Fields,string>>={}
    if(draft.marks_percent&&!/^\d{1,3}(\.\d{1,2})?$/.test(draft.marks_percent)||Number(draft.marks_percent)>100)issues.marks_percent='Enter a percentage from 0 to 100 with up to two decimals.'
    for(const key of ['board_percentile','entry_marks','attendance_percent'] as const){
      if(draft[key]&&(!/^\d{1,3}(\.\d{1,2})?$/.test(draft[key])||Number(draft[key])>100))issues[key]='Enter a value from 0 to 100.'
    }
    if(draft.family_income&&(!/^\d+$/.test(draft.family_income)||Number(draft.family_income)>1000000000))issues.family_income='Enter a non-negative whole rupee amount up to ₹1,00,00,00,000.'
    if(draft.academicYear&&(!/^(19|20)\d{2}-\d{2}$/.test(draft.academicYear)||draft.academicYear.slice(-2)!==String(Number(draft.academicYear.slice(0,4))+1).slice(-2)))issues.academicYear='Use consecutive years, for example 2026-27.'
    if(draft.goal&&draft.stage&&!goals.includes(draft.goal as Stage))issues.goal='Choose a stage after your current studies.'
    return issues
  }
  function submit(e:FormEvent){e.preventDefault();const all=validate()
    const keys=step===4?Object.keys(all):stepKeys[step]
    const invalid=keys.filter(k=>all[k as keyof Fields])
    if(invalid.length){const first=invalid[0] as keyof Fields;if(step===4)move(stepKeys.findIndex(group=>group.includes(first)));setErrors(all);requestAnimationFrame(()=>document.getElementById('field-'+first)?.focus());return}
    if(step<4){move(step+1);return}
    const values:Record<string,string|number|boolean>={}
    for(const [k,v] of Object.entries(draft)){
      if(!v||k==='academicYear'||k==='goal')continue
      values[k]=['marks_percent','family_income','board_percentile','entry_marks','attendance_percent'].includes(k)?Number(v):k==='disability'?v==='true':v
    }
    const checked=profileSchema.safeParse(values)
    if(!checked.success){const field=checked.error.issues[0].path[0] as keyof Fields;move(Math.max(0,stepKeys.findIndex(s=>s.includes(field))));setErrors({[field]:'Review this value before continuing.'});return}
    onSubmit(checked.data,{academicYear:draft.academicYear||undefined,goal:(draft.goal||undefined) as Stage|undefined})
  }
  function skip(){
    const saved=startingFields(profile,study)
    setDraft(old=>{const next={...old};for(const k of stepKeys[step])next[k]=saved[k];if(!laterStages(next.stage as Stage).includes(next.goal as Stage))next.goal='';return next})
    move(step+1)
  }
  function options(attr:keyof Profile, fallback:readonly string[]){
    const available=new Set(fallback)
    for(const s of schemes.filter(s=>!draft.stage||s.stage_tags.includes(draft.stage as Stage)))for(const v of s.rule_versions)for(const p of v.predicates){
      if(p.attr===attr)for(const val of Array.isArray(p.value)?p.value:[p.value])if(typeof val==='string')available.add(val)
    }
    return [...available]
  }
  function select(k:keyof Fields,label:string,values:readonly string[],blank='Unspecified'){
    return <label>{label}<select id={'field-'+k} value={draft[k]} onChange={e=>choice(k,e.target.value)} aria-invalid={!!errors[k]}><option value="">{blank}</option>{values.map(v=><option key={v}>{v}</option>)}</select>{errors[k]&&<small role="alert">{errors[k]}</small>}</label>
  }
  function text(k:keyof Fields,label:string,placeholder:string,numeric=false){
    return <label>{label}<input id={'field-'+k} value={draft[k]} placeholder={placeholder} inputMode={numeric?(k==='marks_percent'?'decimal':'numeric'):'text'} maxLength={numeric?17:7} onChange={e=>choice(k,e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k]?'err-'+k:undefined}/>{errors[k]&&<small className="field-error" id={'err-'+k} role="alert">{errors[k]}</small>}</label>
  }
  function reviewValue(key:keyof Fields){
    const val=draft[key]
    if(!val)return 'Unspecified'
    return ['family_income','marks_percent'].includes(key)?valueText(key,Number(val)):key==='disability'?(val==='true'?'Yes':'No'):val
  }
  const Icon=steps[step].Icon
  return <><header className="view-heading"><p className="eyebrow">Private assessment</p><h1>Build your student profile</h1><p>All fields are optional. Unanswered questions stay unknown.</p></header>
    <div className="onboarding-layout"><nav className="wizard-rail" aria-label="Assessment steps"><strong>Your assessment</strong><ol>{steps.map((s,i)=><li key={s.id}>
      <button aria-current={i===step?'step':undefined} onClick={()=>{if(i<=step)move(i);else {const issues=validate();const first=(Object.keys(issues) as (keyof Fields)[])[0];if(first){move(stepKeys.findIndex(group=>group.includes(first)));setErrors(issues)}else move(i)}}}><span>{i<step?<Check size={14}/>:i+1}</span>{s.name}</button></li>)}</ol>
      <div className="wizard-privacy"><ShieldCheck size={17}/><span>Private to this session</span></div></nav>
    <form className="wizard-card surface" noValidate onSubmit={submit}>
      <div className="step-progress" role="progressbar" aria-label="Assessment step" aria-valuenow={step+1} aria-valuemin={1} aria-valuemax={5}><span style={{width:(step+1)*20+'%'}}/></div>
      <div className="wizard-page" key={step}><span className="icon-tile violet"><Icon size={23}/></span><p className="eyebrow">Step {step+1} of 5</p><h2 ref={heading} tabIndex={-1}>{steps[step].name}</h2><p className="muted">{steps[step].help}</p>
      {step===0&&<div className="form-grid">{select('stage',fieldNames.stage,stages,'Choose a stage')}{text('academicYear','Academic year','2026-27')}{text('marks_percent','Academic marks (%)','e.g. 82',true)}
        {advanced&&<details><summary>Scholarship-specific details (optional)</summary>
        {select('application_kind','Application route',['Fresh','Renewal'])}
        {text('board_percentile','Class XII board and stream percentile','e.g. 86.5',true)}
        {text('entry_marks','Prescribed course entry qualification marks (%)','Use the scheme’s specified examination',true)}
        {text('attendance_percent','Annual attendance (%)','e.g. 78',true)}</details>}
        {advanced&&select('course_type','Course type',options('course_type',draft.stage==='Doctoral / research'?['Research']:draft.stage==='Diploma'?['General','Technical']:['General','Professional','Technical','Research']))}
        {draft.stage&&select('institution_type',advanced?'Institution type':'School management',options('institution_type',['Government','Government-aided','Private']))}</div>}
      {step===1&&<div className="form-grid">{select('domicile',fieldNames.domicile,options('domicile',domiciles))}{select('category','Category',options('category',['General','SC','ST','OBC','EWS','Other']))}
        <label>Disability status<select value={draft.disability} onChange={e=>choice('disability',e.target.value)}><option value="">Unspecified</option><option value="true">Yes</option><option value="false">No</option></select></label></div>}
      {step===2&&<div className="form-grid">{text('family_income','Annual family income (₹)','e.g. 300000',true)}</div>}
      {step===3&&(goals.length||!draft.stage?<div className="form-grid">{select('goal','Future educational goal',draft.stage?goals:stages,'Undecided')}</div>:<p className="callout">Doctoral and research studies are the final stage in the supported roadmap.</p>)}
      {step===4&&<div className="review-groups">{stepKeys.map((keys,i)=><section key={i}><div><h3>{steps[i].name}</h3><button type="button" className="inline-action" onClick={()=>move(i)}>Edit {['education','conditions','finances','goal'][i]}</button></div>
        <dl>{keys.filter(k=>(k!=='course_type'||advanced)&&(k!=='institution_type'||draft.stage)).map(k=><div key={k}><dt>{k==='goal'?'Future stage':k==='academicYear'?'Academic year':fieldNames[k]}</dt><dd>{reviewValue(k)}</dd></div>)}</dl></section>)}</div>}</div>
      <div className="wizard-actions"><button type="button" className="secondary" onClick={()=>step?move(step-1):onCancel()}><ArrowLeft size={15}/>{step?'Back':'My profile'}</button>
        <div>{step<4&&<button type="button" className="text-button" onClick={skip}>Skip step</button>}<button className="primary" type="submit">{step===4?'Save profile':step===3?'Review profile':'Next'}<ArrowRight size={16}/></button></div></div>
    </form></div></>
}

