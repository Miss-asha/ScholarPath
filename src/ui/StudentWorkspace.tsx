import { useState } from 'react'
import { ArrowRight, BadgeCheck, Check, ChevronRight, Compass, GraduationCap, Pencil, RotateCcw, UserRound, Wallet } from 'lucide-react'
import type { Scheme } from '../engine'
import { DocumentReadiness } from './DocumentReadiness'
import { fieldNames, money, valueText } from './display'
import { dashboardData, type StudentSession, type WorkspaceView } from './studentSession'
import type { PlanningState } from './planningState'

export type WorkspaceProps={session:StudentSession;schemes:Scheme[];asOf:string;demo:boolean;go:(v:WorkspaceView)=>void}
export function SessionSnapshot({session,schemes,asOf,go}:WorkspaceProps){
  const {complete,relevant,finance,action}=dashboardData(session,schemes,asOf)
  return <section className="session-snapshot"><div className="snapshot-heading"><div><p className="eyebrow">Your session</p><h2>Continue your assessment</h2></div><button className="inline-action" onClick={()=>go('profile')}>Open my profile <ArrowRight size={15}/></button></div>
    <div className="metric-strip"><div><small>Profile basics</small><strong>{complete} of 4</strong></div><div><small>Potential opportunities</small><strong>{schemes.length?relevant.length:'Awaiting review'}</strong></div><div><small>Estimated funding gap</small><strong>{finance.gap===null?'Unresolved':money(finance.gap)}</strong></div></div>
    <div className="snapshot-next"><Compass size={18}/><span>{action.detail}</span><button className="inline-action" onClick={()=>go(action.view)}>{action.label}<ArrowRight size={14}/></button></div></section>
}
export default function StudentWorkspace({session,schemes,asOf,demo,go,onReset,onPlanningChange}:{onReset:()=>void;onPlanningChange:(s:PlanningState)=>void}&WorkspaceProps) {
  const [resetting,setResetting]=useState(false)
  const {profile,study,planning}=session
  const {complete,relevant,required,goal,finance,action}=dashboardData(session,schemes,asOf)
  const records=new Map(schemes.map(s=>[s.id,s]))
  const edit=(step:string)=>{location.hash='assessment/'+step}
  return <><header className="student-mast"><div className="student-mark"><UserRound size={32}/></div><div><p className="eyebrow">{demo?'Fictional student workspace':'Anonymous student workspace'}</p><h1>My profile</h1>
    <p>{profile.stage??'Academic stage unspecified'} {profile.domicile&&' · '+profile.domicile}{study.academicYear&&' · '+study.academicYear}</p></div><button className="hero-primary" onClick={()=>edit('academic')}><Pencil size={15}/>{session.assessed?'Edit profile':'Start assessment'}</button></header>
    <div className="student-body"><div className="student-main">
      <section className="dashboard-panel"><header><div><p className="eyebrow">Your next action</p><h2>{action.label}</h2></div><Compass/></header>
        <p>{action.detail}</p><button className="inline-action" onClick={()=>{if(action.label==='Prepare required documents')document.getElementById('document-list')?.scrollIntoView({block:'start'});else go(action.view)}}>Continue <ArrowRight size={15}/></button></section>
      <section className="dashboard-panel"><header><h2><GraduationCap size={20}/>Academic pathway</h2><button className="inline-action" onClick={()=>edit('goals')}>Edit goal</button></header>
        <div className="path-preview"><div><small>Current stage</small><strong>{profile.stage??'Unspecified'}</strong></div><ChevronRight size={20}/><div><small>{study.goal?'Your educational goal':'Next possible stage'}</small><strong>{goal??(profile.stage?'Final modelled stage':'Choose your stage')}</strong></div></div>
        <button className="inline-action" onClick={()=>go('roadmap')}>Explore milestones <ArrowRight size={15}/></button></section>
      <section className="dashboard-panel"><header><h2><BadgeCheck size={20}/>Scholarship opportunities</h2><button className="inline-action" onClick={()=>go('results')}>Explore <ArrowRight size={14}/></button></header>
        {relevant.length?<ul className="student-matches">{relevant.slice(0,4).map(r=><li key={r.scheme_id}><Check size={15}/><span>{records.get(r.scheme_id)?.name}</span><small>{r.state==='conditional'?'Conditional':'Eligible under known rules'}</small></li>)}</ul>:<p>{schemes.length?'Your current inputs produce no eligible or conditional matches. Explore the requirements for each decision.':'Approved decisions will appear after human review. The explorer includes source-grounded candidates for research.'}</p>}</section>
      <section id="document-list"><DocumentReadiness profile={profile} schemes={schemes} asOf={asOf} planning={planning} onPlanningChange={onPlanningChange}/></section>
    </div><aside className="student-aside">
      <section className="dashboard-panel"><header><h2>Profile completeness</h2><strong>{complete*25}%</strong></header><progress max={4} value={complete} aria-label="Profile basics completed"/><p>{complete} of 4 planning basics provided</p><dl className="fact-list">{(['stage','marks_percent','domicile','family_income'] as const).map(k=><div key={k}><dt>{fieldNames[k]}</dt><dd>{valueText(k,profile[k])}</dd></div>)}</dl>
        {required.length>0&&<p className="callout">Open decisions need {required.map(k=>fieldNames[k].toLowerCase()).join(', ')}.</p>}<button className="inline-action" onClick={()=>edit('academic')}>Edit academic details <Pencil size={13}/></button></section>
      <section className="dashboard-panel"><header><h2><Wallet size={19}/>Annual funding</h2><button className="inline-action" onClick={()=>go('funding')}>Plan</button></header>
        <dl className="fact-list"><div><dt>Education costs</dt><dd>{finance.educationCosts===null?'Unspecified':money(finance.educationCosts)}</dd></div><div><dt>Potential assistance</dt><dd>{finance.potential===null?'Unresolved':money(finance.potential)}</dd></div><div><dt>Remaining gap</dt><dd>{finance.gap===null?'Unresolved':money(finance.gap)}</dd></div></dl>
        <button className="inline-action" onClick={()=>edit('financial')}>Edit family income <Pencil size={13}/></button></section>
      <section className="reset-panel"><button className="inline-action" onClick={()=>setResetting(v=>!v)}><RotateCcw size={14}/>Reset this workspace</button>{resetting&&<div><p>Clear the profile, budget, goals and readiness checks for this mode?</p><div className="action-row"><button className="secondary" onClick={()=>{onReset();setResetting(false)}}>Clear workspace</button><button className="text-button" onClick={()=>setResetting(false)}>Keep profile</button></div></div>}</section>
    </aside></div></>
}

