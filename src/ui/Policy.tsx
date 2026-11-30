import { useMemo, useState } from 'react'
import { ArrowLeftRight, ArrowRight, CalendarRange, ChevronRight, FlaskConical, History, Pencil, Scale, TrendingUp } from 'lucide-react'
import { evaluate, type Evaluation, type Profile, type Scheme } from '../engine'
import { Citation, fieldNames, money, NoRecords, Outcome, states, valueText } from './display'

type Mode = 'baseline' | 'proposal' | 'history'
type Node = Evaluation['proof']['predicates'][number]

const ruleText = (node: Node | undefined) =>
  node ? fieldNames[node.attr] + ' ' + node.op + ' ' + valueText(node.attr, node.value) : 'No requirement'

function VersionCard({ label, result, scheme, date }: { label: string; result: Evaluation; scheme: Scheme; date: string }) {
  const v = scheme.rule_versions.find(item => item.id === result.rule_version_used)
  return <article className="version-card">
    <p className="eyebrow">{label}</p>
    <Outcome state={result.state} />
    <dl>
      <div><dt>As of</dt><dd>{date}</dd></div>
      <div><dt>Version</dt><dd>{v?.id ?? 'Unavailable'}</dd></div>
      {v && <>
        <div><dt>Status</dt><dd>{v.status.replace('_', ' ')}</dd></div>
        <div><dt>Validity</dt><dd>{v.valid_from} → {v.valid_to ?? 'open-ended'}</dd></div>
      </>}
    </dl>
    {v && <Citation source={v.source} />}
  </article>
}

function RuleDiff({ id, before, after }: { id: string; before: Node | undefined; after: Node | undefined }) {
  const beforeText = ruleText(before)
  const afterText = ruleText(after)
  if (beforeText === afterText) return null
  return <div className="rule-delta">
    <strong>{after?.label ?? before?.label}</strong>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 10, alignItems: 'start' }}>
      <div>
        <div className="delta-label">Current rule</div>
        <div className="delta-before">{beforeText}{before && <><br /><Citation source={before.source} /></>}</div>
      </div>
      <ChevronRight size={17} className="arrow-change" style={{ marginTop: 28 }} />
      <div>
        <div className="delta-label">Under comparison</div>
        <div className="delta-after">{afterText}{after && <><br /><Citation source={after.source} /></>}</div>
      </div>
    </div>
  </div>
}

export default function Policy({ profile, schemes, demo, asOf, onDemo, onEdit }: {
  profile: Profile; schemes: Scheme[]; demo: boolean; asOf: string; onDemo: () => void; onEdit: () => void
}) {
  const [schemeId, setSchemeId] = useState(schemes.find(s => s.rule_versions.some(v => v.status === 'proposed'))?.id ?? '')
  const [mode, setMode] = useState<Mode>('baseline')
  const [date, setDate] = useState(asOf)
  const [otherDate, setOtherDate] = useState(
    schemes.find(s => s.id === schemeId)?.rule_versions.find(v => v.status === 'superseded')?.valid_from ?? asOf
  )

  const validDate = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) && value >= '0001-01-01' && value <= '9999-12-31'
  const ready = validDate(date) && (mode !== 'history' || validDate(otherDate))
  const compareDate = mode === 'history' ? otherDate : date

  const before = useMemo(() => ready ? evaluate(profile, schemes, 'in_force', date) : [],
    [profile, schemes, date, ready])
  const after = useMemo(() => ready ? evaluate(profile, schemes, mode === 'proposal' ? 'with_proposed' : 'in_force', compareDate) : [],
    [profile, schemes, compareDate, mode, ready])

  const scheme = schemes.find(s => s.id === schemeId) ?? schemes[0]
  const a = before.find(r => r.scheme_id === scheme?.id)
  const b = after.find(r => r.scheme_id === scheme?.id)

  const currentNodes = new Map(a?.proof.predicates.map(n => [n.id, n]))
  const viewedNodes = new Map(b?.proof.predicates.map(n => [n.id, n]))
  const allIds = [...new Set([...currentNodes.keys(), ...viewedNodes.keys()])]
  const changed = allIds.filter(id => ruleText(currentNodes.get(id)) !== ruleText(viewedNodes.get(id)))

  const changedDecisions = before.filter(r => r.state !== after.find(s => s.scheme_id === r.scheme_id)?.state)
  const qualifying = (r: Evaluation) => r.state === 'conditional' || r.state === 'eligible'

  const potential = scheme && scheme.benefits.length > 0 && scheme.benefits.every(i => i.amount !== null)
    ? scheme.benefits.reduce((v, i) => v + Math.min(i.amount!, i.cap ?? Infinity), 0) : null
  const newlyAccessible = Boolean(a && b && a.state === 'ineligible' && qualifying(b))
  const stateChanged = a && b && a.state !== b.state

  return <>
    <header className="view-heading heading-row">
      <div>
        <p className="eyebrow">Policy simulator</p>
        <h1>Regulation Time Machine</h1>
        <p>Hold your student profile fixed and compare the decisions under different rule versions.</p>
      </div>
      <button className="secondary" onClick={onEdit}><Pencil size={16} />Edit profile</button>
    </header>

    {schemes.length === 0 ? <NoRecords demo={demo} onDemo={onDemo} /> : <>
      <section className="policy-toolbar surface">
        <div className="policy-controls">
          <label>Scholarship
            <select value={scheme.id} onChange={e => setSchemeId(e.target.value)}>
              {schemes.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label>Baseline as of
            <input type="date" min="0001-01-01" max="9999-12-31" value={date} onChange={e => setDate(e.target.value)} />
          </label>
          {mode === 'history' && <label>Comparison date
            <input type="date" min="0001-01-01" max="9999-12-31" value={otherDate} onChange={e => setOtherDate(e.target.value)} />
          </label>}
        </div>
        <div role="group" aria-label="Policy comparison mode" className="segments">
          <button aria-pressed={mode === 'baseline'} onClick={() => setMode('baseline')}>
            <CalendarRange size={16} />Baseline
          </button>
          <button aria-pressed={mode === 'proposal'} onClick={() => setMode('proposal')}>
            <FlaskConical size={16} />{demo ? 'Fictional proposal' : 'Proposed rules'}
          </button>
          <button aria-pressed={mode === 'history'} onClick={() => setMode('history')}>
            <History size={16} />Compare dates
          </button>
        </div>
      </section>

      {!ready && <p className="error-note" role="status">Enter a valid date to evaluate this comparison.</p>}

      {a && b && <section className="policy-output surface" aria-live="polite">
        <div className="policy-caption">
          <span className="icon-tile violet"><ArrowLeftRight /></span>
          <div>
            <p className="eyebrow">{demo ? 'Fictional demonstration' : 'Verified rules'}</p>
            <h2>{scheme.name}</h2>
          </div>
        </div>

        {mode === 'proposal' && <p className="scenario-note">
          <FlaskConical size={17} />
          {demo
            ? 'Hypothetical exercise using a fictional revision. This is a scenario, not an entitlement.'
            : 'Scenario only. A proposed revision requires formal enactment before it has legal force.'}
        </p>}

        {mode !== 'baseline' && stateChanged && <div className={'newly-accessible' + (newlyAccessible ? '' : '')} role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <TrendingUp size={18} style={{ color: newlyAccessible ? '#1b4d3e' : '#7a2b2b', flexShrink: 0 }} />
            <strong>{newlyAccessible ? 'Outcome changes — newly accessible' : 'Outcome changes under this comparison'}</strong>
          </div>
          <p>{a.state === 'ineligible' && qualifying(b)
            ? (potential === null
              ? 'This student would become eligible under the comparison rules. Benefit amount requires verification.'
              : 'This student would become eligible under the comparison rules. Potential benefit: ' + money(potential) + ' (before expenses and compatibility checks).')
            : 'The eligibility outcome differs between the current and comparison rules.'}</p>
        </div>}

        <div className={'version-pair ' + (mode === 'baseline' ? 'single' : '')}>
          <VersionCard result={a} scheme={scheme} label="Baseline rules" date={date} />
          {mode !== 'baseline' && <VersionCard result={b} scheme={scheme}
            label={mode === 'history' ? 'Rules on comparison date' : 'With proposed rules'} date={compareDate} />}
        </div>

        {mode === 'baseline'
          ? <>
            <h3>Required rules</h3>
            {a.proof.predicates.map(n => <p className="rule-line" key={n.id}>
              <strong>{n.label}</strong>
              <span>{ruleText(n)} · {n.result}</span>
            </p>)}
          </>
          : <>
            {changed.length > 0 && <>
              <div className="policy-diff-heading">
                <h3>What changed between these rule versions</h3>
                <span className="diff-badge"><Scale size={12} />{changed.length} rule{changed.length === 1 ? '' : 's'}</span>
              </div>
              {changed.map(id => <RuleDiff key={id} id={id} before={currentNodes.get(id)} after={viewedNodes.get(id)} />)}
            </>}
            {a.rule_version_used === b.rule_version_used
              ? <p className="muted">{mode === 'proposal'
                ? 'No applicable proposal for this scholarship on the selected date.'
                : 'The same rule version applies on both dates.'}</p>
              : changed.length === 0 && <p className="muted">The selected versions have identical predicate requirements.</p>}
            {!stateChanged && a.rule_version_used !== b.rule_version_used && <p className="muted">
              The eligibility outcome stays the same despite the rule version change.
            </p>}

            {changedDecisions.length > 0 && <>
              <h3>Other scholarships affected by this comparison</h3>
              <div style={{ display: 'grid', gap: 2, marginBottom: 10 }}>
                {changedDecisions.map(r => {
                  const s = schemes.find(x => x.id === r.scheme_id)
                  const after2 = after.find(x => x.scheme_id === r.scheme_id)
                  return <div key={r.scheme_id} className="timeline-change">
                    <strong>{s?.name}</strong>
                    <div className="policy-summary-states">
                      <span className={'outcome ' + r.state} style={{ fontSize: 11 }}>{states[r.state]}</span>
                      <ArrowRight size={13} className="arrow-change" />
                      {after2 && <span className={'outcome ' + after2.state} style={{ fontSize: 11 }}>{states[after2.state]}</span>}
                    </div>
                    <button className="inline-action" onClick={() => setSchemeId(r.scheme_id)} style={{ fontSize: 12 }}>
                      Inspect <ChevronRight size={13} />
                    </button>
                  </div>
                })}
              </div>
            </>}
            {changedDecisions.length === 0 && a.rule_version_used !== b.rule_version_used && <p className="muted">
              No other eligibility outcomes change for this profile under this comparison.
            </p>}
          </>}

        <h3>{mode === 'baseline' ? 'Decision notes' : 'Decision notes for this comparison'}</h3>
        {mode !== 'baseline' && a.counterfactuals.map(c => <p key={c} className="callout">Baseline · {c}</p>)}
        {b.counterfactuals.map(c => <p key={c} className="callout">{c}</p>)}
        {b.missing_information.length > 0 && <p>
          Missing information · {b.missing_information.map(k => fieldNames[k]).join(', ')}
        </p>}
        <ul className="limitations">{b.limitations.map(v => <li key={v}>{v}</li>)}</ul>
      </section>}
    </>}
  </>
}
