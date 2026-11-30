import HeroCarousel from './HeroCarousel'
import { ArrowRight, ArrowUpRight, CalendarRange, ChartNoAxesColumnIncreasing, FlaskConical, Landmark, MapPin, Route } from 'lucide-react'
import { SessionSnapshot, type WorkspaceProps } from './StudentWorkspace'

export default function Overview(props: WorkspaceProps & {enterDemo:()=>void;verifiedCount:number}) {
  const {go,enterDemo,verifiedCount,demo,session}=props
  return <>
    <section className="hero">
      <HeroCarousel/>
      <div className="hero-content">
        <p className="hero-meta"><MapPin size={15}/> Central &amp; Maharashtra schemes</p>
        <h1>A clearer path to<br/><em>education funding.</em></h1>
        <p className="hero-lead">Understand which scholarships fit, see the rules behind each decision, and plan for what comes next.</p>
        <div className="action-row"><button className="hero-primary" onClick={()=>go(session.assessed?'profile':'assessment')}>{session.assessed?'Continue my assessment':'Check my eligibility'} <ArrowRight size={17}/></button>
          {demo?<button className="hero-secondary" onClick={()=>go('policy')}><CalendarRange size={16}/>Compare policies</button>:<button className="hero-secondary" onClick={enterDemo}><FlaskConical size={16}/>Explore demo</button>}</div>
      </div>
    </section>

    {session.assessed && <SessionSnapshot {...props}/>}
    <section className="workspace-section">
      <div className="section-title"><div><p className="eyebrow">Decision tools</p><h2>Your planning workspace</h2></div></div>
      <div className="tool-grid">
        <button className="tool-card violet" onClick={()=>go('policy')}>
          <div className="tool-top"><span className="tool-symbol"><CalendarRange/></span><span className="go-round"><ArrowUpRight size={17}/></span></div>
          <h3>Regulation Time Machine</h3><p>Compare rule versions and see exactly which decisions would change.</p>
          <span className="card-link">Compare rules <ArrowRight size={15}/></span>
        </button>
        <button className="tool-card teal" onClick={()=>go('funding')}>
          <div className="tool-top"><span className="tool-symbol"><ChartNoAxesColumnIncreasing/></span><span className="go-round"><ArrowUpRight size={17}/></span></div>
          <h3>Funding planner</h3><p>Check scholarship compatibility, estimate costs and find your funding gap.</p>
          <span className="card-link">Plan funding <ArrowRight size={15}/></span>
        </button>
        <button className="tool-card ochre" onClick={()=>go('roadmap')}>
          <div className="tool-top"><span className="tool-symbol"><Route/></span><span className="go-round"><ArrowUpRight size={17}/></span></div>
          <h3>Education roadmap</h3><p>Map your next academic stages and see what you can prepare today.</p>
          <span className="card-link">Explore stages <ArrowRight size={15}/></span>
        </button>
      </div>
    </section>
    <section className="coverage"><div className="coverage-icon"><Landmark size={24}/></div><div className="coverage-copy"><h2>Scholarship coverage</h2><p>{verifiedCount > 0 ? verifiedCount + ' human-verified scheme records in the current collection.' : 'Central and Maharashtra government records are awaiting human verification.'}</p></div>
      <button className="inline-action" onClick={()=>go('results')}>{demo ? 'View demo results' : 'Explore scholarships'} <ArrowRight size={15}/></button>
    </section>
    <div className="stage-coverage"><div><strong>Academic-stage model</strong><p>Source coverage varies by stage.</p></div><div className="stage-range"><span>School · Class 1–12</span><span>Diploma</span><span>Undergraduate</span><span>Postgraduate</span><span>Doctoral</span></div><button className="inline-action" onClick={()=>go('methodology')}>See coverage <ArrowRight size={14}/></button></div>
  </>
}

