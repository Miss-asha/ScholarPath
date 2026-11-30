import scraped from '../../data/scrape/candidates-extracted.json'
import { ExternalLink, FlaskConical, Lock, Scale, ShieldCheck } from 'lucide-react'
import candidates from '../../data/candidates/catalog.json'

type Candidate = typeof candidates[number]
const kindLabel: Record<string, string> = {
  eligibility: 'Eligibility', benefit: 'Benefit', geography: 'Location', documents: 'Documents',
  application: 'Application', compatibility: 'Compatibility',
}

function FactList({ candidate }: { candidate: Candidate }) {
  return <ul style={{ padding: '0 0 0 18px', margin: '8px 0 0', fontSize: '13px', lineHeight: 1.6, color: '#683B2B' }}>
    {candidate.facts.map((fact, i) => <li key={i}>
      <strong>{kindLabel[fact.kind] ?? fact.kind}:</strong> {fact.text}
      {fact.url && <> · <a href={fact.url} target="_blank" rel="noreferrer"
        style={{ color: '#77452F', display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12 }}>
        {fact.locator} <ExternalLink size={12} /></a></>}
    </li>)}
  </ul>
}

function StatusBadge({ status }: { status: string }) {
  const cls = status === 'approved' ? 'review-badge approved' : 'review-badge awaiting'
  return <span className={cls}>{status === 'approved' ? 'Approved' : 'Awaiting human review'}</span>
}



export default function Transparency() {
  const isPrivacy = location.hash.endsWith('/privacy')
  return <div className="transparency-page">
    <header className="view-heading">
      <div>
        <p className="eyebrow">About ScholarPath</p>
        <h1>{isPrivacy ? 'Privacy & data protection' : 'Methodology & data sources'}</h1>
        <p>{isPrivacy
          ? 'What information ScholarPath uses, what it stores, and how it protects you.'
          : 'How scholarship rules are researched, verified and used in eligibility decisions.'}</p>
      </div>
    </header>

    {!isPrivacy && <>
      <section className="plan-card source-section" aria-labelledby="how-it-works">
        <h2 id="how-it-works">How decisions are made</h2>
        <p style={{ color: '#77452F', fontSize: '14px', lineHeight: 1.6, margin: '0 0 12px' }}>
          Every eligibility result is produced by a deterministic rules engine running entirely on your device.
          No machine-learning model participates in the decision.
          Rules are structured TypeScript code evaluated against your profile using three-valued logic:
          a missing detail leaves the outcome unknown rather than forcing an ineligible result.
        </p>
        <p style={{ color: '#77452F', fontSize: '14px', lineHeight: 1.6, margin: '0 0 12px' }}>
          Each predicate in the proof tree carries the primary-source citation it was transcribed from.
          A human verifier checks every field before a scheme enters the approved collection.
          Until that review is complete, extracted facts appear only in the research section below and cannot affect decisions.
        </p>
        <p style={{ color: '#77452F', fontSize: '14px', lineHeight: 1.6, margin: 0 }}>
          <strong>Limitations:</strong> Rules may become stale between verification dates.
          Confirm current terms, deadlines and eligibility at the official provider link before applying.
          ScholarPath is not an official portal and does not make award decisions.
        </p>
      </section>

      <section className="plan-card source-section" aria-labelledby="data-pipeline">
        <h2 id="data-pipeline">Data pipeline</h2>
        <details><summary>{scraped.length} NSP listing entries awaiting review</summary><p>Extracted separately from the researched catalogue. The catalogue already covers {scraped.filter(row=>'catalog_id' in row).length} of these entries. Only independently approved records enter decisions.</p><ul>{scraped.map(row=><li key={row.id}>{row.name} · {row.department} {row.guideline_url && <a href={row.guideline_url} target="_blank" rel="noreferrer">Specifications ↗</a>}</li>)}</ul></details>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginTop: 12 }}>
          {[
            { n: '1', label: 'Primary source', text: 'Human reads official gazette, scheme guideline or government resolution.' },
            { n: '2', label: 'Transcription', text: 'Facts transcribed to JSON with source URL, section locator and retrieval date.' },
            { n: '3', label: 'Verification', text: 'Second person checks every field against the cited section.' },
            { n: '4', label: 'Automated gate', text: 'Zod schema validation and source-completeness check run on every build.' },
          ].map(step => <div key={step.n} style={{ background: '#FAF6F2', border: '1px solid #E5DCD1', borderRadius: 10, padding: '14px 16px' }}>
            <span style={{ display: 'inline-block', background: '#76543F', color: 'white', borderRadius: 99, width: 24, height: 24, textAlign: 'center', lineHeight: '24px', fontSize: 12, fontWeight: 700, marginBottom: 8 }}>{step.n}</span>
            <strong style={{ display: 'block', fontSize: 13, color: '#44291F', marginBottom: 4 }}>{step.label}</strong>
            <span style={{ fontSize: 12.5, color: '#77452F', lineHeight: 1.5 }}>{step.text}</span>
          </div>)}
        </div>
      </section>

      <section className="source-section" aria-labelledby="candidate-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, background: '#faf0d7', color: '#916413', borderRadius: 10 }}><FlaskConical size={18} /></span>
          <div>
            <h2 id="candidate-heading" style={{ fontSize: 18, margin: 0 }}>Research candidates</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#77452F' }}>{candidates.length} schemes under human review — extracted from official sources, not yet approved for decisions</p>
          </div>
        </div>
        <div style={{ overflowX: 'auto', borderRadius: 12, border: '1px solid #E5DCD1' }}>
          <table className="candidate-table">
            <thead>
              <tr>
                <th>Scheme name</th>
                <th>Jurisdiction</th>
                <th>Academic stages</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map(candidate => <tr key={candidate.id}>
                <td>
                  <div style={{ marginBottom: 6 }}>{candidate.name}</div>
                  <div style={{ fontSize: 12, color: '#77452F' }}>{candidate.department}</div>
                  {candidate.guideline_url && <a href={candidate.guideline_url} target="_blank" rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: '#77452F', marginTop: 4 }}>
                    Official source <ExternalLink size={11} /></a>}
                  <FactList candidate={candidate} />
                  {candidate.review_notes.length > 0 && <details style={{ marginTop: 8 }}>
                    <summary style={{ fontSize: 12, color: '#76543F', cursor: 'pointer' }}>Verification notes ({candidate.review_notes.length})</summary>
                    <ul style={{ fontSize: 12, color: '#76543F', paddingLeft: 16, marginTop: 4 }}>
                      {candidate.review_notes.map((note, i) => <li key={i}>{note}</li>)}
                    </ul>
                  </details>}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{candidate.jurisdiction}</td>
                <td>{candidate.stage_tags.join(' / ')}</td>
                <td><StatusBadge status={candidate.review_status} /></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: 12.5, color: '#76543F', marginTop: 10 }}>
          Extracted facts reflect source text as read on the date shown. They are not independently verified and must not be relied on for applications.
          Review notes identify unresolved questions a verifier must answer before the scheme can enter the approved collection.
        </p>
      </section>

      <section className="plan-card source-section" aria-labelledby="official-sources">
        <h2 id="official-sources">Official sources consulted</h2>
        <ul style={{ fontSize: 13.5, lineHeight: 1.75, color: '#683B2B', paddingLeft: 20, margin: '10px 0 0' }}>
          {[
            { label: 'National Scholarship Portal', url: 'https://scholarships.gov.in' },
            { label: 'Maharashtra DBT Portal (MahaDBT)', url: 'https://mahadbt.maharashtra.gov.in' },
            { label: 'Maharashtra Social Welfare Department', url: 'https://socialwelfare.maharashtra.gov.in' },
            { label: 'myScheme — Government of India', url: 'https://www.myscheme.gov.in' },
            { label: 'Ministry of Education, Government of India', url: 'https://www.education.gov.in' },
            { label: 'University Grants Commission (UGC)', url: 'https://www.ugc.gov.in' },
            { label: 'AICTE — All India Council for Technical Education', url: 'https://www.aicte-india.org' },
          ].map(src => <li key={src.url}>
            <a href={src.url} target="_blank" rel="noreferrer"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#77452F' }}>
              {src.label} <ExternalLink size={13} /></a>
          </li>)}
        </ul>
      </section>

      <section className="plan-card source-section" aria-labelledby="disclaimer-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
          <Scale size={20} style={{ color: '#76543F', flexShrink: 0 }} />
          <h2 id="disclaimer-heading" style={{ fontSize: 18, margin: 0 }}>Legal disclaimer</h2>
        </div>
        <p style={{ fontSize: 14, color: '#683B2B', lineHeight: 1.65, margin: 0 }}>
          ScholarPath is an independent planning tool and is not affiliated with any government body.
          Decisions produced here are based on transcribed rules and carry no legal force.
          Scheme terms, eligibility criteria and deadlines may change after the verification date shown.
          Always verify eligibility and application requirements at the official provider's portal before submitting an application.
        </p>
      </section>
    </>}

    {isPrivacy && <section className="privacy-section" aria-labelledby="privacy-heading">
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
        <ShieldCheck size={22} style={{ color: '#3a7e68', flexShrink: 0 }} />
        <h2 id="privacy-heading" style={{ margin: 0 }}>Privacy by design</h2>
      </div>
      <p>ScholarPath stores no personal information and does not require an account.</p>
      <ul>
        <li><strong>No server-side logging of profiles.</strong> When the cloud API option is active, the profile is sent to evaluate rules — it is never recorded.</li>
        <li><strong>All decisions run on your device by default.</strong> No network request is made unless you enable the cloud API toggle.</li>
        <li><strong>No Aadhaar, bank details, certificates or document uploads.</strong> ScholarPath only uses the academic and financial attributes you type.</li>
        <li><strong>Session memory only.</strong> Your profile exists in browser memory and is cleared when you close or reset the workspace. Nothing is written to local storage or cookies.</li>
        <li><strong>No tracking, analytics or third-party scripts.</strong></li>
      </ul>
      <p style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Lock size={15} style={{ flexShrink: 0 }} /> Questions? This project is open-source.
        Review the source code or raise an issue in the project repository.
      </p>
    </section>}
  </div>
}
