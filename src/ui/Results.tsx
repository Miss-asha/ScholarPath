import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ExternalLink, Fingerprint, ListFilter, Pencil, Search, Server, ShieldCheck } from 'lucide-react'
import { evaluate, type Evaluation, type Profile, type Scheme } from '../engine'
import { annualSchemeBenefit } from '../engine/funding'
import { Citation, fieldNames, money, Outcome, states } from './display'
import { fullDate } from './studentSession'
import ProofTree, { plainResult } from './ProofTree'
const CandidateExplorer=lazy(()=>import('./CandidateExplorer'))

export function DecisionDetails({result,scheme}:{result:Evaluation;scheme:Scheme}) {
  const version=scheme.rule_versions.find(v=>v.id===result.rule_version_used)
  return <div className="decision-body">
    <h4>Decision proof</h4>
    <p className="muted">{version ? 'Version ' + version.id + ' · From ' + fullDate(version.valid_from) + (version.valid_to ? ' to ' + fullDate(version.valid_to) : '') : 'No applicable version for this date.'}</p>
    <ProofTree result={result}/>
    {result.missing_information.length>0 && <p><strong>Missing information</strong> · {result.missing_information.map(f=>fieldNames[f]).join(', ')}</p>}
    {result.counterfactuals.map(c=><p className="callout" key={c}>{c}</p>)}
    <div className="detail-grid"><div><h4>Benefit components</h4>{scheme.benefits.length ? scheme.benefits.map((b,i)=><div className="detail-item" key={i}><strong>{b.component}</strong><p>{b.amount===null?'Amount unknown':money(b.amount)} {b.period==='monthly'?'per month':'per academic year'}{b.cap===null?'':' · cap ' + money(b.cap)}</p><Citation source={b.source}/>{b.duration&&<p>{b.duration.months} months · <Citation source={b.duration.source}/></p>}</div>) : <p>Benefit details unknown.</p>}</div>
      <div><h4>Required documents</h4>{scheme.documents.length ? scheme.documents.map((d,i)=><div className="detail-item" key={i}><strong>{d.name}</strong><p><Citation source={d.source}/></p></div>) : <p>Document requirements unknown.</p>}</div></div>
    <h4>Sources &amp; application</h4><p>Application deadline status: {scheme.deadline.status} as of {fullDate(scheme.deadline.as_of)}.</p>
    {scheme.deadline.source && <Citation source={scheme.deadline.source}/>}
    <ul>{result.limitations.map(c=><li key={c}>{c}</li>)}</ul>
    <div className="source-list">{result.citations.map((c,i)=><div key={i}><Citation source={c}/> <small>· {c.retrieved_on}</small></div>)}</div>
    {scheme.fixture ? <p className="muted">Fictional scheme. Applications are unavailable.</p> : <><p>Read the cited guideline, check the current window and required documents, then follow the issuing provider’s application process.</p><div className="action-row">
      {scheme.source_urls.guideline && <a className="inline-action" href={scheme.source_urls.guideline} target="_blank" rel="noreferrer">Official guidelines <ExternalLink size={14}/></a>}
      {scheme.source_urls.apply ? <a className="inline-action" href={scheme.source_urls.apply} target="_blank" rel="noreferrer">Official application <ExternalLink size={14}/></a> : <span>Application link unconfirmed.</span>}</div></>}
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
  const [facets,setFacets]=useState({stage:'',department:'',jurisdiction:'',deadline:'',benefit:''})
  const changeFacet=(key:keyof typeof facets,v:string)=>setFacets(old=>({...old,[key]:v}))
  function clear(){setQuery('');setFilter('');setFacets({stage:'',department:'',jurisdiction:'',deadline:'',benefit:''})}
  const byId=new Map(schemes.map(s=>[s.id,s]))
  const records=(results??[]).filter(r=>{
    const s=byId.get(r.scheme_id)
    if(!s||(filter&&r.state!==filter)||!s.name.toLowerCase().includes(query.trim().toLowerCase()))return false
    const benefit=annualSchemeBenefit(s)
    return (!facets.stage||s.stage_tags.some(stage=>stage===facets.stage))&&(!facets.department||s.department===facets.department)&&
      (!facets.jurisdiction||s.jurisdiction===facets.jurisdiction)&&(!facets.deadline||s.deadline.status===facets.deadline)&&
      (!facets.benefit||(facets.benefit==='Unknown'?benefit===null:benefit!==null&&(facets.benefit==='Known amount'||benefit>=25000)))
  })
  function facet(key:keyof typeof facets,label:string,values:string[]){
    return <label>{label}<select value={facets[key]} onChange={e=>changeFacet(key,e.target.value)}><option value="">All</option>{[...new Set(values)].sort().map(v=><option key={v}>{v}</option>)}</select></label>
  }
  return <><header className="view-heading heading-row"><div><p className="eyebrow">Eligibility check</p><h1>Your scholarship results</h1><p>Inspect each decision, its requirements and the evidence behind it.</p></div><button className="secondary" onClick={onEdit}><Pencil size={16}/>Edit profile</button></header>
    <div className="result-meta"><span><Fingerprint size={16}/>{enabled?'Cloud API evaluation':'On-device evaluation'}</span><span><ShieldCheck size={16}/>{demo?'Fictional demonstration data':'Human-verified collection'}</span><span>As of {fullDate(asOf)}</span></div>
    {!demo&&Boolean(import.meta.env.VITE_API_URL)&&<div className="option-row"><label><input type="checkbox" checked={enabled} onChange={e=>setCloud(e.target.checked)}/>Send this profile to the cloud API for evaluation</label></div>}
    {enabled&&!results&&!remote.error&&<div role="status" className="empty-panel"><Server/> Evaluating with the cloud API…</div>}
    {remote.error&&enabled&&<div role="alert" className="error-note"><p>{remote.error}</p><div className="action-row"><button onClick={()=>setCloud(false)} className="primary">Use on-device evaluation</button><button className="secondary" onClick={()=>setAttempt(v=>v+1)}>Retry cloud</button></div></div>}
    {results && (schemes.length===0 ? <section className="approved-empty"><ShieldCheck size={22}/><div><h2>Approved assessments await human review</h2><p>Source-grounded research appears below. Only approved records can produce eligibility decisions or funding estimates.</p></div><button className="secondary" onClick={onDemo}>Explore the demo</button></section> : <>
    <div className="filter-row"><label className="search"><Search size={17}/><input aria-label="Search scholarships" type="search" placeholder="Search scholarships" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <label className="filter-label"><ListFilter size={17}/><select aria-label="Filter by eligibility state" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All outcomes</option>{Object.entries(states).map(([key,v])=><option key={key} value={key}>{v}</option>)}</select></label>
      <button className="text-button" onClick={clear}>Reset filters</button></div>
    <details className="explorer-facets"><summary><ListFilter size={15}/>More filters {Object.values(facets).filter(Boolean).length||''}</summary><div>
      {facet('stage','Academic stage',schemes.flatMap(s=>s.stage_tags))}{facet('department','Department',schemes.map(s=>s.department))}{facet('jurisdiction','Government jurisdiction',schemes.map(s=>s.jurisdiction))}
      {facet('deadline','Deadline status',['open','closed','unknown'])}{facet('benefit','Annual benefit',['Known amount','₹25,000 or more','Unknown'])}</div></details>
    <p aria-live="polite" className="record-count">{records.length} of {schemes.length} records</p>
    {records.length===0&&<div className="empty-panel"><h2>No matching results</h2><button className="secondary" onClick={clear}>Clear filters</button></div>}
    <div className="record-stack">{records.map(r=>{const s=byId.get(r.scheme_id)!; return <details key={s.id} className="scheme-card">
      <summary><div className="scheme-overview"><p className="scheme-meta">{s.fixture?'Fictional record':'Verified '+fullDate(s.verified_on)} · {s.academic_year}</p><h2>{s.name}</h2><p className="muted">{s.department} · {s.jurisdiction}</p>
        <dl className="scheme-facts"><div><dt>Academic coverage</dt><dd>{s.stage_tags.join(' / ')}</dd></div><div><dt>Potential annual benefit</dt><dd>{annualSchemeBenefit(s)===null?'Amount unknown':money(annualSchemeBenefit(s)!)}</dd></div><div><dt>Application status</dt><dd>{s.deadline.status}</dd></div></dl><p className="scheme-explanation">{plainResult(r)}</p></div>
        <div className="result-state"><Outcome state={r.state}/><span className="expand-label">Decision details <ChevronDown size={15}/></span></div></summary>
      <DecisionDetails scheme={s} result={r}/></details>})}</div></>)}
    {!demo&&<Suspense fallback={<p role="status">Loading official research…</p>}><CandidateExplorer profile={profile}/></Suspense>}
  </>
}
