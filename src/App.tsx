import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, FlaskConical, GraduationCap, Menu, ShieldCheck, UserRound, X } from 'lucide-react'
import { schemeSchema, type Scheme } from './engine'
import production from './generated/pack.json'
import Overview from './ui/Overview'
import ProfileForm from './ui/ProfileForm'
import Results from './ui/Results'
import Policy from './ui/Policy'
import { safeToday } from './ui/display'
import StudentWorkspace from './ui/StudentWorkspace'
import { newSession, type WorkspaceView as View } from './ui/studentSession'
import { initialPlanningState, type PlanningState } from './ui/planningState'
import './ui/workspace.css'

const verifiedSchemes = production.map(s=>schemeSchema.parse(s))
if (verifiedSchemes.some(s=>s.fixture)) throw new Error('Invalid verified collection')
const Planning = lazy(()=>import('./ui/Planning'))
const Transparency = lazy(()=>import('./ui/Transparency'))
const views = ['overview','assessment','profile','results','policy','funding','roadmap','methodology'] as const
const navItems: {id:View;label:string}[] = [
  {id:'overview',label:'Overview'},{id:'results',label:'Eligibility'},{id:'policy',label:'Time Machine'},
  {id:'funding',label:'Funding'},{id:'roadmap',label:'Roadmap'},
]
const getView=():View=>views.find(v=>v===location.hash.slice(1).split('/')[0])??'overview'
function Brand(){return <span className="brand"><span className="brand-mark"><GraduationCap size={23} strokeWidth={1.8}/></span>Scholar<span>Path</span></span>}
class ViewBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed ? <div role="alert" className="empty-panel"><h2>This view could not load</h2><p>Return to the overview to choose another tool, or retry this view.</p><button className="secondary" onClick={()=>this.setState({failed:false})}>Retry view</button></div> : this.props.children}
}

export default function App(){
  const [view,setView]=useState<View>(getView)
  const [menu,setMenu]=useState(false)
  const [student,setStudent]=useState(()=>newSession(false))
  const [demoStudent,setDemoStudent]=useState(()=>newSession(true))
  const [demoPack,setDemoPack]=useState<Scheme[]|null>(null)
  const [demo,setDemo]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [asOf]=useState(safeToday)
  const main=useRef<HTMLElement>(null)
  const prevView=useRef(view)
  useEffect(()=>{
    const change=()=>{setView(getView());setMenu(false)}
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  useEffect(()=>{
    document.title=({profile:'My profile',assessment:'Student assessment',methodology:'Methodology & sources'}[view as string]??navItems.find(n=>n.id===view)?.label??'Workspace')+' · ScholarPath'
    if(prevView.current!==view){window.scrollTo(0,0); main.current?.focus({preventScroll:true});prevView.current=view}
  },[view])
  const navigate=(v:View)=>{setMenu(false);if(getView()!==v)location.hash=v;setView(v)}
  async function enterDemo(next:View){
    if(busy)return
    setError('');setBusy(true)
    try {
      const pack=demoPack??(await import('./generated/demo-pack.json')).default.map(s=>schemeSchema.parse(s))
      if(pack.some(s=>!s.fixture))throw new Error('Invalid demo collection')
      setDemoPack(pack);setDemo(true);navigate(next)
    }catch{setError('The fictional demo collection could not load. Please try again.')}
    finally{setBusy(false)}
  }
  function exitDemo(){setDemo(false);setError('');setMenu(false)}
  const schemes=demo?demoPack??[]:verifiedSchemes
  const session=demo?demoStudent:student
  const setSession=demo?setDemoStudent:setStudent
  const updatePlanning=(planning:PlanningState)=>setSession(old=>({...old,planning}))
  const common={profile:session.profile,schemes,asOf,demo}
  const workspace={session,schemes,asOf,demo,go:navigate}
  const current=(id:View)=>view===id
  return <><a href="#workspace" className="skip-link" onClick={e=>{e.preventDefault();main.current?.focus()}}>Skip to content</a>
    <header className="app-header"><div className="header-inner">
      <a href="#overview" className="brand-anchor" aria-label="ScholarPath overview"><Brand/></a>
      <nav className={'navigation '+(menu?'is-open':'')} id="primary-nav" aria-label="Main navigation">{navItems.map(item=><a aria-current={current(item.id)?'page':undefined} href={'#'+item.id} key={item.id} onClick={()=>setMenu(false)}>{item.label}</a>)}</nav>
      <div className="header-actions"><a href="#profile" className="profile-link" aria-current={view==='profile'||view==='assessment'?'page':undefined} onClick={()=>setMenu(false)}><UserRound size={16}/> <span>My profile</span></a><button className="menu-button" onClick={()=>setMenu(!menu)} aria-label={menu?'Close navigation':'Open navigation'} aria-expanded={menu} aria-controls="primary-nav">{menu?<X size={22}/>:<Menu size={22}/>}</button></div>
    </div></header>
    <main id="workspace" tabIndex={-1} ref={main} className={'main-shell view-'+view}>
    {demo?<div className="demo-banner"><span><FlaskConical size={17}/><strong>Demo mode</strong> <span>Fictional records and student profile</span></span><button onClick={exitDemo}>Exit demo <X size={14}/></button></div>
      :view!=='overview'&&<div className="context-row"><a href="#overview"><ArrowLeft size={14}/> Workspace</a><button disabled={busy} onClick={()=>void enterDemo(view)}><FlaskConical size={14}/> Explore fictional demo</button></div>}
    {busy&&<div className="status-note" role="status">Loading the fictional demo…</div>}
    {error&&<div role="alert" className="error-note">{error}</div>}
    <ViewBoundary key={view+String(demo)}>
    {view==='overview'&&<Overview {...workspace} enterDemo={()=>void enterDemo('results')} verifiedCount={verifiedSchemes.length}/>}
    {view==='profile'&&<StudentWorkspace {...workspace} onPlanningChange={updatePlanning} onReset={()=>setSession({...newSession(false),planning:initialPlanningState(false)})}/>}
    {view==='assessment'&&<ProfileForm profile={session.profile} study={session.study} schemes={schemes} onCancel={()=>navigate('profile')} onSubmit={(profile,study)=>{setSession(old=>({...old,profile,study,assessed:true}));navigate('profile')}}/>}
    {view==='results'&&<Results {...common} onEdit={()=>navigate('assessment')} onDemo={()=>void enterDemo('results')}/>}
    {view==='policy'&&<Policy {...common} onDemo={()=>void enterDemo('policy')} onEdit={()=>navigate('assessment')}/>}
    {(view==='funding'||view==='roadmap')&&<Suspense fallback={<p role="status" className="status-note">Loading planner…</p>}><Planning {...common} planning={session.planning} onPlanningChange={updatePlanning} goal={session.study.goal} academicYear={session.study.academicYear} view={view}/></Suspense>}
    {view==='methodology'&&<Suspense fallback={<p className="status-note" role="status">Loading sources…</p>}><Transparency/></Suspense>}
    </ViewBoundary></main>
    <footer className="app-footer"><div className="footer-inner"><span className="footer-wordmark"><BookOpen size={16}/>ScholarPath</span><p>Independent scholarship planning. Confirm details with the official provider.</p><nav aria-label="About ScholarPath"><a href="#methodology">Methodology &amp; data sources</a><a href="#methodology/privacy"><ShieldCheck size={14}/> Privacy</a></nav></div></footer>
  </>
}

