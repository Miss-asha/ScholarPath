import { useMemo, useState } from 'react'
import { ArrowLeftRight, CalendarRange, ChevronRight, FlaskConical, History, Pencil } from 'lucide-react'
import { evaluate, type Evaluation, type Profile, type Scheme } from '../engine'
import { Citation, fieldNames, money, NoRecords, Outcome, valueText } from './display'

type Mode='baseline'|'proposal'|'history'
type Node=Evaluation['proof']['predicates'][number]
const ruleText=(node:Node|undefined)=>node ? fieldNames[node.attr]+' '+node.op+' '+valueText(node.attr,node.value) : 'No requirement'
function VersionCard({label,result,scheme,date}:{label:string;result:Evaluation;scheme:Scheme;date:string}) {
  const v=scheme.rule_versions.find(item=>item.id===result.rule_version_used)
  return <article className="version-card"><p className="eyebrow">{label}</p><Outcome state={result.state}/>
    <dl><div><dt>As of</dt><dd>{date}</dd></div><div><dt>Version</dt><dd>{v?.id??'Unavailable'}</dd></div>
      {v && <><div><dt>Status</dt><dd>{v.status.replace('_',' ')}</dd></div><div><dt>Validity</dt><dd>{v.valid_from} → {v.valid_to??'open-ended'}</dd></div></>}</dl>
    {v && <Citation source={v.source}/>}</article>
}
export default function Policy({profile,schemes,demo,asOf,onDemo,onEdit}:{profile:Profile;schemes:Scheme[];demo:boolean;asOf:string;onDemo:()=>void;onEdit:()=>void}) {
  const [schemeId,setSchemeId]=useState(schemes.find(s=>s.rule_versions.some(v=>v.status==='proposed'))?.id??'')
  const [mode,setMode]=useState<Mode>('baseline')
  const [date,setDate]=useState(asOf)
  const [otherDate,setOtherDate]=useState(schemes.find(s=>s.id===schemeId)?.rule_versions.find(v=>v.status==='superseded')?.valid_from??asOf)
  const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&value>='0001-01-01'&&value<='9999-12-31'
  const ready=validDate(date)&&(mode!=='history'||validDate(otherDate))
  const compareDate=mode==='history'?otherDate:date
  const before=useMemo(()=>ready?evaluate(profile,schemes,'in_force',date):[],[profile,schemes,date,ready])
  const after=useMemo(()=>ready?evaluate(profile,schemes,mode==='proposal'?'with_proposed':'in_force',compareDate):[],[profile,schemes,compareDate,mode,ready])
  const scheme=schemes.find(s=>s.id===schemeId)??schemes[0]
  const a=before.find(r=>r.scheme_id===scheme?.id)
  const b=after.find(r=>r.scheme_id===scheme?.id)
  const currentNodes=new Map(a?.proof.predicates.map(n=>[n.id,n]))
  const viewedNodes=new Map(b?.proof.predicates.map(n=>[n.id,n]))
  const changed=[...new Set([...currentNodes.keys(),...viewedNodes.keys()])].filter(id=>ruleText(currentNodes.get(id))!==ruleText(viewedNodes.get(id)))
  const changedDecisions=before.filter(r=>r.state!==after.find(s=>s.scheme_id===r.scheme_id)?.state)
  const qualifying=(r:Evaluation)=>r.state==='conditional'||r.state==='eligible'
  const potential=scheme && scheme.benefits.length>0&&scheme.benefits.every(i=>i.amount!==null)
    ? scheme.benefits.reduce((v,i)=>v+Math.min(i.amount!,i.cap??Infinity),0) : null
  const newlyAccessible=Boolean(a&&b&&a.state==='ineligible'&&qualifying(b))
  return <><header className="view-heading heading-row"><div><p className="eyebrow">Policy simulator</p><h1>Regulation Time Machine</h1><p>Hold your student profile fixed and compare the decisions under different rule versions.</p></div>
    <button className="secondary" onClick={onEdit}><Pencil size={16}/>Edit profile</button></header>
    {schemes.length===0 ? <NoRecords demo={demo} onDemo={onDemo}/> : <>
    <section className="policy-toolbar surface"><div className="policy-controls">
      <label>Scholarship<select value={scheme.id} onChange={e=>setSchemeId(e.target.value)}>{schemes.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Baseline as of<input type="date" min="0001-01-01" max="9999-12-31" value={date} onChange={e=>setDate(e.target.value)}/></label>
      {mode==='history'&&<label>Comparison date<input type="date" min="0001-01-01" max="9999-12-31" value={otherDate} onChange={e=>setOtherDate(e.target.value)}/></label>}
    </div><div role="group" aria-label="Policy comparison mode" className="segments">
      <button aria-pressed={mode==='baseline'} onClick={()=>setMode('baseline')}><CalendarRange size={16}/>Baseline</button>
      <button aria-pressed={mode==='proposal'} onClick={()=>setMode('proposal')}><FlaskConical size={16}/>{demo?'Fictional proposal':'Proposed rules'}</button>
      <button aria-pressed={mode==='history'} onClick={()=>setMode('history')}><History size={16}/>Compare dates</button></div>
    </section>
    {!ready && <p className="error-note" role="status">Enter a valid date to evaluate this comparison.</p>}
    {a&&b&&<section className="policy-output surface" aria-live="polite">
      <div className="policy-caption"><span className="icon-tile violet"><ArrowLeftRight/></span><div><p className="eyebrow">{demo?'Fictional demonstration':'Verified rules'}</p><h2>{scheme.name}</h2></div></div>
      {mode==='proposal' && <p className="scenario-note"><FlaskConical size={17}/>{demo?'Hypothetical exercise using a fictional revision.':'Scenario only. A proposed rule requires formal enactment.'}</p>}
      <div className={'version-pair '+(mode==='baseline'?'single':'')}><VersionCard result={a} scheme={scheme} label="Baseline rules" date={date}/>
        {mode!=='baseline'&&<VersionCard result={b} scheme={scheme} label={mode==='history'?'Rules on comparison date':'With proposed rules'} date={compareDate}/>}</div>
      {mode==='baseline' ? <><h3>Required rules</h3>{a.proof.predicates.map(n=><p className="rule-line" key={n.id}><strong>{n.label}</strong><span>{ruleText(n)} · {n.result}</span></p>)}</>
        : <><h3>What changed</h3>{a.rule_version_used===b.rule_version_used ? <p className="muted">{mode==='proposal'?'No applicable proposal for this scholarship on the selected date.':'The same rule version applies on both dates.'}</p> : changed.length===0 && <p className="muted">The selected versions have identical predicate requirements.</p>}
        {changed.map(id=>{const old=currentNodes.get(id), latest=viewedNodes.get(id);return <div key={id} className="rule-delta"><strong>{latest?.label??old?.label}</strong><div className="delta-values"><div><small>Baseline</small>{ruleText(old)}{old&&<Citation source={old.source}/>}</div><ChevronRight size={17}/><div><small>Comparison</small>{ruleText(latest)}{latest&&<Citation source={latest.source}/>}</div></div></div>})}
        {a.rule_version_used!==b.rule_version_used&&<p className="muted">{a.state===b.state?'The eligibility outcome stays the same.':'The selected rule version changes this profile’s eligibility outcome.'}</p>}
        {newlyAccessible&&<div className="callout"><strong>Newly accessible annual benefit</strong><p>{mode==='history'?'Historical benefit amounts require period-specific verification.':potential===null?'The value is unknown.':money(potential)+' in potential benefits before expenses and compatibility checks.'}</p></div>}
        <h3>Across this collection</h3>{changedDecisions.length ? <div className="changed-schemes">{changedDecisions.map(r=><button className="inline-action" key={r.scheme_id} onClick={()=>setSchemeId(r.scheme_id)}>{schemes.find(s=>s.id===r.scheme_id)?.name} <ChevronRight size={15}/></button>)}</div> : <p className="muted">No eligibility outcomes changed for this profile.</p>}</>}
      <h3>{mode==='baseline'?'Decision notes':'Decision notes for this comparison'}</h3>
      {mode!=='baseline' && a.counterfactuals.map(c=><p key={c} className="callout">Baseline · {c}</p>)}
      {b.counterfactuals.map(c=><p key={c} className="callout">{c}</p>)}
      {b.missing_information.length>0 && <p>Missing information · {b.missing_information.map(k=>fieldNames[k]).join(', ')}</p>}
      <ul className="limitations">{b.limitations.map(v=><li key={v}>{v}</li>)}</ul>
    </section>}</>}
  </>
}

