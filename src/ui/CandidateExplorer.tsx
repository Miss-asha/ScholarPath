import { useState } from 'react'
import { ArrowRight, ExternalLink, FlaskConical } from 'lucide-react'
import type { Profile } from '../engine'
import candidates from '../../data/candidates/catalog.json'

type Candidate = typeof candidates[number]

const stageMatches = (candidate: Candidate, profile: Profile): boolean => {
  if (!profile.stage) return true
  return candidate.stage_tags.some(tag => tag === profile.stage)
}

export default function CandidateExplorer({ profile }: { profile: Profile }) {
  const [expanded, setExpanded] = useState(false)
  const relevant = candidates.filter(c => stageMatches(c, profile))
  const shown = expanded ? relevant : relevant.slice(0, 3)
  if (!relevant.length) return null
  return <section className="candidate-explorer" aria-labelledby="candidate-explorer-heading">
    <div className="candidate-explorer-header">
      <span className="candidate-explorer-icon" aria-hidden="true"><FlaskConical size={18} /></span>
      <div>
        <h2 id="candidate-explorer-heading">Schemes under research</h2>
        <p>These candidates were extracted from official sources and are awaiting human verification.
          They <strong>cannot</strong> produce eligibility decisions or funding estimates until approved.
          Inspect the extracted facts and their citations to inform your own research.</p>
      </div>
    </div>
    <div className="candidate-stack">
      {shown.map(candidate => <details key={candidate.id} className="candidate-card">
        <summary>
          <div className="candidate-summary-row">
            <div>
              <p className="candidate-meta">{candidate.jurisdiction} · {candidate.stage_tags.join(' / ')}</p>
              <strong className="candidate-name">{candidate.name}</strong>
              <p className="candidate-dept">{candidate.department}</p>
            </div>
            <span className="candidate-badge">Awaiting review</span>
          </div>
        </summary>
        <div className="candidate-body">
          <ul className="candidate-facts">
            {candidate.facts.map((fact, i) => <li key={i}>
              <span className={'fact-kind fact-kind-' + fact.kind}>{fact.kind}</span>
              <span className="fact-text">{fact.text}</span>
              {fact.url && <a href={fact.url} target="_blank" rel="noreferrer" className="citation">
                <ExternalLink size={12} />{fact.locator}
              </a>}
            </li>)}
          </ul>
          {candidate.review_notes.length > 0 && <div className="candidate-notes">
            <strong>Verification needed:</strong>
            <ul>{candidate.review_notes.map((note, i) => <li key={i}>{note}</li>)}</ul>
          </div>}
          <div className="candidate-actions">
            {candidate.guideline_url && <a href={candidate.guideline_url} target="_blank" rel="noreferrer" className="inline-action">
              Official source <ExternalLink size={13} />
            </a>}
            {candidate.application_url && <a href={candidate.application_url} target="_blank" rel="noreferrer" className="inline-action">
              Application portal <ExternalLink size={13} />
            </a>}
          </div>
        </div>
      </details>)}
    </div>
    {relevant.length > 3 && <button className="candidate-show-more" onClick={() => setExpanded(v => !v)}>
      {expanded ? 'Show fewer candidates' : `Show all ${relevant.length} candidates`} <ArrowRight size={14} style={expanded ? { transform: 'rotate(90deg)' } : {}} />
    </button>}
    <p className="candidate-disclaimer">
      These facts are extracted from official sources. They are not independently verified.
      Do not use them as the basis of an application decision.
      <a href="#methodology" className="inline-action" style={{ marginLeft: 8 }}>About our research process <ArrowRight size={12} /></a>
    </p>
  </section>
}
