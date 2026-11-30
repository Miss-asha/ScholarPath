import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CalendarDays, Check, ChevronRight, GitFork, GraduationCap, Layers3, Wallet } from 'lucide-react'
import { costLines, evaluate, profileSchema, stages, type CostLine, type Profile, type Scheme, type Stage } from '../engine'
import { exactSearchLimit, optimizeFunding, type Costs } from '../engine/funding'
import { buildRoadmap, laterStages, type StageAssumptions, type StagePlan } from '../engine/roadmap'
import { Citation, NoRecords, Outcome, money, valueText } from './display'
import './planning.css'

interface PlanningProps {
  profile: Profile
  schemes: Scheme[]
  asOf: string
  demo: boolean
  view: 'funding' | 'roadmap'
}

type PlanningInputs = Omit<PlanningProps, 'view'>
const lineNames: Record<CostLine, string> = {
  tuition: 'Tuition', exam: 'Exam fees', hostel: 'Hostel', maintenance: 'Maintenance', other: 'Other expenses',
}
const demoBudget: Record<CostLine, string> = { tuition: '60000', exam: '3000', hostel: '24000', maintenance: '12000', other: '1000' }
const blankBudget: Record<CostLine, string> = { tuition: '', exam: '', hostel: '', maintenance: '', other: '' }

function Heading({ view, demo, asOf }: Pick<PlanningProps, 'view' | 'demo' | 'asOf'>) {
  const funding = view === 'funding'
  const Icon = funding ? Wallet : GraduationCap
  return <header className="plan-heading">
    <div className="plan-context"><Icon size={17} aria-hidden="true"/>{demo ? 'Fictional demo' : 'Verified catalogue'}</div>
    <h1>{funding ? 'Funding planner' : 'Education roadmap'}</h1>
    <p>{funding ? 'Compare your annual education costs with the awards you could use together.' :
      'Explore the next stages of your education and the requirements you can prepare for today.'}</p>
    <span className="plan-asof"><CalendarDays size={15} aria-hidden="true"/>Rules as of {asOf} · On-device calculation</span>
  </header>
}

function Funding({ schemes, profile, asOf, demo }: PlanningInputs) {
  const years = [...new Set(schemes.map(scheme => scheme.academic_year))].sort().reverse()
  const [chosenYear, setYear] = useState(years[0] || '')
  const year = years.includes(chosenYear) ? chosenYear : years[0] || ''
  const [draft, setDraft] = useState({ ...(demo ? demoBudget : blankBudget) })
  const evaluations = useMemo(() => evaluate(profile, schemes, 'in_force', asOf), [profile, schemes, asOf])
  const costs = Object.fromEntries(costLines.map(line => [line, Number(draft[line])])) as Costs
  const validCost = (line: CostLine) => /^\d{1,10}$/.test(draft[line]) && costs[line] <= 1_000_000_000
  const ready = costLines.every(validCost)
  const plan = useMemo(() => ready && schemes.length ? optimizeFunding(schemes, evaluations, costs, year) : null,
    [schemes, evaluations, draft, ready, year])
  const records = new Map(schemes.map(scheme => [scheme.id, scheme]))
  const chart = plan?.byLine ? costLines.map(line => ({
    name: lineNames[line], supported: plan.byLine![line], remaining: costs[line] - plan.byLine![line],
  })) : []
  return <>
    <Heading view="funding" demo={demo} asOf={asOf}/>
    {!schemes.length ? <NoRecords demo={demo}/> : <>
      <div className="plan-budget-layout">
        <section className="plan-card plan-inputs" aria-labelledby="cost-heading">
          <h2 id="cost-heading">Annual education costs</h2>
          <p>{demo ? 'Edit the sample budget. Enter 0 for costs you do not pay.' : 'Enter the costs you expect in rupees. Use 0 for a cost you do not pay.'}</p>
          <label className="plan-label">Academic year
            <select value={year} onChange={event => setYear(event.target.value)}>{years.map(option => <option key={option}>{option}</option>)}</select>
          </label>
          {costLines.map(line => <div key={line}>
            <label className="plan-cost-row"><span>{lineNames[line]}</span><span className="plan-currency"><span aria-hidden="true">₹</span>
              <input type="text" inputMode="numeric" autoComplete="off" aria-label={lineNames[line] + ' cost in rupees'}
                placeholder="Amount" value={draft[line]} aria-invalid={Boolean(draft[line]) && !validCost(line)}
                onChange={event => setDraft({ ...draft, [line]: event.target.value })}/>
            </span></label>
            {draft[line] && !validCost(line) && <small className="plan-error">Enter a whole amount from 0 to 1,00,00,00,000.</small>}
          </div>)}
        </section>
        <section className="plan-card plan-estimate" aria-labelledby="estimate-heading">
          <div className="plan-section-heading"><div className="plan-heading-icon"><Layers3 size={20}/></div><h2 id="estimate-heading">Coverage estimate</h2></div>
          {!plan ? <p>Fill in all five cost lines to calculate your estimate.</p> : <>
            <div className="plan-totals">
              <div><span>Annual spend</span><strong>{money(plan.spending)}</strong></div>
              <div><span>Supported coverage</span><strong>{plan.knownCoverage === null ? 'Unresolved' : money(plan.knownCoverage)}</strong></div>
              <div><span>Remaining gap</span><strong>{plan.gap === null ? 'Unresolved' : money(plan.gap)}</strong></div>
            </div>
            {!plan.completeSearch && <p className="plan-note" role="status">This year exceeds the exact search limit of {exactSearchLimit} priced, eligible awards. See the individual estimates below.</p>}
            {plan.hasUnpricedEligibleBenefits && <p className="plan-note">An eligible award has an unknown benefit. The estimates cover priced components only. Your final gap could be smaller.</p>}
            {chart.length > 0 && <figure className="plan-chart">
              <figcaption>Spending by cost line</figcaption>
              <div aria-hidden="true" className="plan-chart-wrap">
                <ResponsiveContainer width="100%" height={215} minWidth={0}>
                  <BarChart data={chart} layout="vertical" margin={{ top: 2, right: 16, bottom: 0, left: 0 }} barSize={12} accessibilityLayer={false}>
                    <CartesianGrid stroke="#e6e9f1" horizontal={false}/>
                    <XAxis type="number" tick={{ fill: '#546078', fontSize: 11 }} tickFormatter={n => n >= 1000 ? '₹' + n / 1000 + 'k' : '₹' + n} axisLine={false} tickLine={false}/>
                    <YAxis type="category" dataKey="name" tick={{ fill: '#46536d', fontSize: 11 }} width={87} axisLine={false} tickLine={false}/>
                    <Tooltip formatter={value => money(Number(value))} cursor={{ fill: '#f6f6fb' }}/>
                    <Bar dataKey="supported" name="Supported" stackId="cost" fill="#5b4dc3" isAnimationActive={false}/>
                    <Bar dataKey="remaining" name="Remaining" stackId="cost" fill="#cdd3e5" isAnimationActive={false}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="plan-legend" aria-hidden="true"><span>Supported</span><span>Remaining</span></div>
              <details className="plan-chart-table"><summary>View exact amounts</summary><table><thead><tr><th>Cost line</th><th>Supported</th><th>Remaining</th></tr></thead>
                <tbody>{chart.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{money(row.supported)}</td><td>{money(row.remaining)}</td></tr>)}</tbody>
              </table></details>
            </figure>}
          </>}
        </section>
      </div>
      {plan && <>
        <section className="plan-card">
          <div className="plan-section-heading"><div className="plan-heading-icon"><GitFork size={20}/></div><h2>Supported selection</h2></div>
          {plan.selected.length ? <div className="plan-selected">{plan.selected.map(id => <span key={id}><Check size={14}/>{records.get(id)!.name}</span>)}</div>
            : <p>{plan.completeSearch ? 'No eligible, priced award adds coverage to this budget.' : 'An optimal selection is unavailable for this year.'}</p>}
          {plan.bestSingle !== null && <p>Best individual coverage <strong>{money(plan.bestSingle)}</strong>
            {plan.knownCoverage !== null && <> · Additional coverage from combining awards <strong>{money(plan.knownCoverage - plan.bestSingle)}</strong></>}</p>}
          <p>Each component can cover its own expense line up to your cost and the scheme cap. A pair needs compatibility recorded by both schemes. Equal estimates favour fewer awards, then scheme ID.</p>
          <details className="plan-details"><summary>Compatibility evidence ({plan.pairs.length} pairs)</summary>
            <ul className="plan-relationships">{plan.pairs.map(pair => <li key={pair.left + '/' + pair.right}>
              <div><strong>{records.get(pair.left)!.name} + {records.get(pair.right)!.name}</strong>
                <span>{pair.type === 'compatible' ? 'Combination supported' : pair.type === 'exclusive' ? 'Exclusive' : 'Compatibility unknown'}</span></div>
              {pair.sources.length ? pair.sources.map((source, i) => <Citation key={i} source={source}/>) : <small>No recorded pair evidence.</small>}
            </li>)}</ul>{!plan.pairs.length && <p>There is one award in this academic year.</p>}
            {plan.excludedGroups.length > 0 && <><h4>Excluded groups</h4><ul className="plan-relationships">
              {plan.excludedGroups.map(group => <li key={group.scheme_ids.join('/')}><strong>{group.scheme_ids.map(id => records.get(id)?.name ?? id).join(' + ')}</strong>
                <p>These awards cannot all be held together.</p>{group.sources.map((source, i) => <Citation key={i} source={source}/>)}</li>)}
            </ul></>}
          </details>
        </section>
        <section className="plan-card"><h2>Individual award estimates</h2>
          <p>Amounts show potential coverage for the costs entered. Only eligible, priced components enter the selection.</p>
          {plan.individuals.map(row => <details key={row.id} className="plan-award">
            <summary><span>{records.get(row.id)!.name}</span><strong>{row.knownCoverage === null ? 'Amount unknown' : money(row.knownCoverage)}<ChevronRight size={15}/></strong></summary>
            <p>{row.reason}</p>{row.state && <Outcome state={row.state}/>}
            <ul>{records.get(row.id)!.benefits.map((benefit, i) => <li key={i}>{benefit.component} · {benefit.amount === null ? 'Amount unknown' : money(benefit.amount)}
              {benefit.cap !== null && ' · cap ' + money(benefit.cap)} · {lineNames[benefit.cost_line]} <Citation source={benefit.source}/></li>)}</ul>
            {row.unpriced.length > 0 && <p>Unpriced components: {row.unpriced.join(', ')}.</p>}
          </details>)}
        </section>
      </>}
    </>}
  </>
}

type DraftStage = { stage?: Stage; family_income?: string; marks_percent?: string }

function stageValues(draft: DraftStage) {
  const assumptions: StageAssumptions = { stage: draft.stage }
  const invalid: string[] = []
  for (const field of ['family_income', 'marks_percent'] as const) {
    const raw = draft[field]
    if (raw === undefined) continue
    const value = raw.trim() === '' ? undefined : Number(raw)
    if (profileSchema.shape[field].safeParse(value).success) assumptions[field] = value
    else { assumptions[field] = undefined; invalid.push(field) }
  }
  return { assumptions, invalid }
}

function Preparation({ matches }: { matches: StagePlan['matches'] }) {
  if (!matches.length) return <p className="plan-no-stage">No applicable rules for this stage in the selected catalogue.</p>
  return <div className="plan-matches">{matches.map(({ scheme, evaluation }) => {
    const version = scheme.rule_versions.find(v => v.id === evaluation.rule_version_used)!
    const requirements = evaluation.proof.predicates.filter(p => p.attr === 'marks_percent' || (p.attr !== 'stage' && p.result !== 'TRUE'))
    return <details className="plan-match" key={scheme.id}>
      <summary><span><strong>{scheme.name}</strong><Outcome state={evaluation.state}/></span><ChevronRight size={16}/></summary>
      <div className="plan-match-body">
        {requirements.length > 0 && <ul>{requirements.map(p => <li key={p.id}>{p.label} <b>{p.op} {valueText(p.attr, p.value)}</b>
          <span> · {p.result === 'UNKNOWN' ? 'Information needed' : p.result === 'TRUE' ? 'Met' : 'Unmet'} </span><Citation source={p.source}/></li>)}</ul>}
        {evaluation.counterfactuals.map(message => <p key={message}>{message}</p>)}
        {version.requires_external.map((condition, i) => <p key={i}>{condition.label} <Citation source={condition.source}/></p>)}
        <h4>Document checklist</h4>
        {scheme.documents.length ? scheme.documents.map((doc, i) => <div className="plan-document" key={i}>
          <label><input type="checkbox"/>{doc.name}</label><Citation source={doc.source}/></div>) : <p>Document requirements are unavailable.</p>}
        <Citation source={version.source}/>
      </div>
    </details>
  })}</div>
}

function Roadmap({ profile, schemes, asOf, demo }: PlanningInputs) {
  const [starting, setStarting] = useState<Stage>()
  const [future, setFuture] = useState<[DraftStage, DraftStage]>([{}, {}])
  const first = stageValues(future[0])
  const second = stageValues(future[1])
  const current = profile.stage ?? starting
  const plans = useMemo(() => buildRoadmap({ ...profile, stage: current }, schemes, asOf, [first.assumptions, second.assumptions]),
    [profile, current, schemes, asOf, future])
  function edit(index: number, values: DraftStage) {
    setFuture(old => index === 0 ? [{ ...old[0], ...values }, old[1]] : [old[0], { ...old[1], ...values }])
  }
  return <>
    <Heading view="roadmap" demo={demo} asOf={asOf}/>
    <p className="plan-note">Projections use currently known rules as of {asOf}. Future eligibility and funding can change. Future stages start with your current profile assumptions.</p>
    {!profile.stage && <label className="plan-label plan-start-stage">Current educational stage
      <select value={starting ?? ''} onChange={event => setStarting(event.target.value as Stage || undefined)}>
        <option value="">Choose a stage</option>{stages.map(stage => <option key={stage}>{stage}</option>)}</select>
    </label>}
    <div className="plan-timeline">{plans.map((step, i) => {
      const assumption = i ? future[i - 1] : null
      const invalid = i === 1 ? first.invalid : i === 2 ? second.invalid : []
      return <section className="plan-stop" key={i}>
        <span className="plan-marker" aria-hidden="true">{i + 1}</span>
        <div className="plan-card"><div className="plan-stage-label">{['Current stage', 'Next stage', 'Following stage'][i]}</div>
          <h2>{step.profile.stage || 'Choose your starting stage'}</h2>
          {assumption && <fieldset className="plan-assumptions"><legend>Future assumptions</legend>
            <label>Educational stage<select value={step.profile.stage} onChange={event => edit(i - 1, { stage: event.target.value as Stage })}>
              {laterStages(plans[i - 1].profile.stage).map(stage => <option key={stage}>{stage}</option>)}</select></label>
            <label>Annual family income (₹)<input type="number" min="0" max="1000000000" step="1" placeholder="Unknown"
              value={assumption.family_income ?? profile.family_income ?? ''} aria-invalid={invalid.includes('family_income')}
              onChange={event => edit(i - 1, { family_income: event.target.value })}/></label>
            <label>Academic marks (%)<input type="number" min="0" max="100" step="0.01" placeholder="Unknown"
              value={assumption.marks_percent ?? profile.marks_percent ?? ''} aria-invalid={invalid.includes('marks_percent')}
              onChange={event => edit(i - 1, { marks_percent: event.target.value })}/></label>
          </fieldset>}
          {invalid.length ? <p className="plan-error" role="status">Check the highlighted assumptions. Enter a whole income up to ₹1,00,00,00,000 and marks from 0 to 100 with up to two decimal places.</p>
            : step.profile.stage && <Preparation key={step.profile.stage} matches={step.matches}/>}
        </div>
      </section>
    })}</div>
    {current && plans.length < 3 && <p className="plan-note">Doctoral studies and research fellowships are the final stage in this roadmap.</p>}
  </>
}

export function Planning(props: PlanningProps) {
  return <div className="scholar-planning" key={String(props.demo)}>{props.view === 'funding' ? <Funding {...props}/> : <Roadmap {...props}/>}</div>
}

export default Planning
