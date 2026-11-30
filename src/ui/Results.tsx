import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, CircleHelp, ExternalLink, Fingerprint, ListFilter, Pencil, Search, Server, ShieldCheck, X } from 'lucide-react'
import { evaluate, type Evaluation, type Profile, type Scheme } from '../engine'
import { Citation, fieldNames, money, NoRecords, Outcome, states, valueText } from './display'

export function DecisionDetails({result,scheme}:{result:Evaluation;scheme:Scheme}) {
  const version=scheme.rule_versions.find(v=>v.id===result.rule_version_used)
  return <div className="decision-body">
    <h4>Decision proof</h4>
    <p className="muted">All required rules must pass. {version ? 'Version ' + version.id + ' · From ' + version.valid_from + (version.valid_to ? ' to ' + version.valid_to : '') : 'No applicable version for this date.'}</p>
    <ul className="proof-tree">{result.proof.predicates.map(p=>{
      const Icon = p.result==='TRUE'?Check:p.result==='FALSE'?X:CircleHelp
      return <li key={p.id}><span className={'truth '+p.result.toLowerCase()}><Icon size={14}/></span><div><strong>{p.label}</strong>
        <p>{p.result === 'TRUE' ? 'Passed' : p.result === 'FALSE' ? 'Failed' : 'Unknown'} · Required {p.op} {valueText(p.attr,p.value)} · Your profile {valueText(p.attr,p.actual)}</p>
        <Citation source={p.source}/></div></li>})}</ul>
    {result.missing_information.length>0 && <p><strong>Missing information</strong> · {result.missing_information.map(f=>fieldNames[f]).join(', ')}</p>}
    {result.counterfactuals.map(c=><p className="callout" key={c}>{c}</p>)}
    <div className="detail-grid"><div><h4>Annual benefits</h4>{scheme.benefits.length ? scheme.benefits.map((b,i)=><div className="detail-item" key={i}><strong>{b.component}</strong><p>{b.amount===null?'Amount unknown':money(b.amount)}{b.cap===null?'':' · capped at ' + money(b.cap)}</p><Citation source={b.source}/></div>) : <p>Benefit details unknown.</p>}</div>
      <div><h4>Required documents</h4>{scheme.documents.length ? scheme.documents.map((d,i)=><div className="detail-item" key={i}><strong>{d.name}</strong><p><Citation source={d.source}/></p></div>) : <p>Document requirements unknown.</p>}</div></div>
    <h4>Sources &amp; limitations</h4><p>Application deadline status: {scheme.deadline.status} as of {scheme.deadline.as_of}.</p>
    {scheme.deadline.source && <Citation source={scheme.deadline.source}/>}
    <ul>{result.limitations.map(c=><li key={c}>{c}</li>)}</ul>
    <div className="source-list">{result.citations.map((c,i)=><div key={i}><Citation source={c}/> <small>· {c.retrieved_on}</small></div>)}</div>
    {scheme.fixture ? <p className="muted">Fictional scheme. Applications are unavailable.</p> : <div className="action-row">
      {scheme.source_urls.guideline && <a className="inline-action" href={scheme.source_urls.guideline} target="_blank" rel="noreferrer">Official guidelines <ExternalLink size={14}/></a>}
      {scheme.source_urls.apply ? <a className="inline-action" href={scheme.source_urls.apply} target="_blank" rel="noreferrer">Official application <ExternalLink size={14}/></a> : <span>Application link unconfirmed.</span>}</div>}
  </div>
}

function useCloudResults(profile:Profile, asOf:string, local:Evaluation[], enabled:boolean, attempt:number) {
  const [state,setState]=useState<{data?:Evaluation[];error?:string;key?:string}>({})
  const key=JSON.stringify([profile,asOf,attempt])
  useEffect(()=>{
    if (!enabled) return
    const controller=new AbortController()
    let ignore=false
    const timeout=window.setTimeout(()=>controller.abort(),12000)
    async function run() {
      try {
        setState({})
        const response=await fetch(import.meta.env.VITE_API_URL.replace(/\/$/,'')+'/evaluate',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({profile,scenario:'in_force',asOf}),
          credentials:'omit',cache:'no-store',signal:controller.signal,
        })
        if(!response.ok) throw new Error('The cloud API could not complete this evaluation.')
        const payload=await response.json()
        const meta=(await import('../generated/pack-meta.json')).default
        if(payload.packSha256!==meta.sha256) throw new Error('The cloud API uses a different rule pack. Use this device until the deployment is updated.')
        if(JSON.stringify(payload.results)!==JSON.stringify(local)) throw new Error('The cloud result could not be verified against this rule pack.')
        if(!ignore) setState({key,data:payload.results})
      } catch(e) {
        if(!ignore) setState({key,error:e instanceof Error && !(e instanceof TypeError) && e.name!=='AbortError'?e.message:'The cloud API is unavailable. Retry or evaluate on this device.'})
      } finally {clearTimeout(timeout)}
    }
    void run()
    return ()=>{ignore=true;controller.abort();clearTimeout(timeout)}
  },[enabled,profile,asOf,local,key])
  return enabled&&state.key===key?state:{}
}

export default function Results({profile,schemes,demo,asOf,onEdit,onDemo}:{profile:Profile;schemes:Scheme[];demo:boolean;asOf:string;onEdit:()=>void;onDemo:()=>void}) {
  const local=useMemo(()=>evaluate(profile,schemes,'in_force',asOf),[profile,schemes,asOf])
  const [cloud,setCloud]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const enabled=cloud&&!demo&&Boolean(import.meta.env.VITE_API_URL)
  const remote=useCloudResults(profile,asOf,local,enabled,attempt)
  const results=enabled ? remote.data : local
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState('')
  const byId=new Map(schemes.map(s=>[s.id,s]))
  const records=(results??[]).filter(r=>(!filter||r.state===filter)&&byId.get(r.scheme_id)?.name.toLowerCase().includes(query.trim().toLowerCase()))
  return <><header className="view-heading heading-row"><div><p className="eyebrow">Eligibility check</p><h1>Your scholarship results</h1><p>Inspect each decision, its requirements and the evidence behind it.</p></div><button className="secondary" onClick={onEdit}><Pencil size={16}/>Edit profile</button></header>
    <div className="result-meta"><span><Fingerprint size={16}/>{enabled?'Cloud API evaluation':'On-device evaluation'}</span><span><ShieldCheck size={16}/>{demo?'Fictional demonstration data':'Human-verified collection'}</span><span>As of {asOf}</span></div>
    {!demo&&Boolean(import.meta.env.VITE_API_URL)&&<div className="option-row"><label><input type="checkbox" checked={enabled} onChange={e=>setCloud(e.target.checked)}/>Send this profile to the cloud API for evaluation</label></div>}
    {enabled&&!results&&!remote.error&&<div role="status" className="empty-panel"><Server/> Evaluating with the cloud API…</div>}
    {remote.error&&enabled&&<div role="alert" className="error-note"><p>{remote.error}</p><div className="action-row"><button onClick={()=>setCloud(false)} className="primary">Use on-device evaluation</button><button className="secondary" onClick={()=>setAttempt(v=>v+1)}>Retry cloud</button></div></div>}
    {results && (schemes.length===0 ? <NoRecords demo={demo} onDemo={onDemo}/> : <>
    <div className="filter-row"><label className="search"><Search size={17}/><input aria-label="Search scholarships" type="search" placeholder="Search scholarships" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="filter-label"><ListFilter size={17}/><select aria-label="Filter by eligibility state" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All outcomes</option>{Object.entries(states).map(([key,v])=><option key={key} value={key}>{v}</option>)}</select></label></div>
    <p aria-live="polite" className="record-count">{records.length} of {schemes.length} records</p>
    {records.length===0&&<div className="empty-panel"><h2>No matching results</h2><button className="secondary" onClick={()=>{setFilter('');setQuery('')}}>Clear filters</button></div>}
    <div className="record-stack">{records.map(r=>{const s=byId.get(r.scheme_id)!; return <details key={s.id} className="scheme-card">
      <summary><div><p className="scheme-meta">{s.fixture?'Fictional record':`Verified ${s.verified_on}`} · {s.academic_year}</p><h2>{s.name}</h2><p className="muted">{s.department}</p></div>
        <div className="result-state"><Outcome state={r.state}/><span className="expand-label">Decision details <ChevronDown size={15}/></span></div></summary>
      <DecisionDetails scheme={s} result={r}/></details>})}</div></>)}
  </>
}
