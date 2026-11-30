import { useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronRight, Flag, GitFork, GraduationCap, Layers3, Wallet } from 'lucide-react'
import { costLines, evaluate, profileSchema, stages, type Profile, type Scheme, type Stage } from '../engine'
import { annualBenefit, annualSchemeBenefit, exactSearchLimit } from '../engine/funding'
import { applicableDocuments } from '../engine/documents'
import { buildRoadmap, laterStages, type StageAssumptions, type StagePlan } from '../engine/roadmap'
import { Citation, Outcome, money, valueText } from './display'
import { DocumentChecklist } from './DocumentReadiness'
import { CompatibilityGraph, FundingComparison, lineNames } from './FundingComparison'
import { financialWorkspace, validBudgetLine, type DraftStage, type PlanningState } from './planningState'
import './planning.css'

interface PlanningProps {
  profile: Profile
  schemes: Scheme[]
  asOf: string
  demo: boolean
  view: 'funding' | 'roadmap'
  planning: PlanningState
  onPlanningChange: (next: PlanningState) => void
  academicYear?: string
  goal?: Stage
}

type PlanningInputs = Omit<PlanningProps, 'view'>

function Heading({ view, demo, asOf }: Pick<PlanningProps, 'view' | 'demo' | 'asOf'>) {
  const funding = view === 'funding'
  const Icon = funding ? Wallet : GraduationCap
  return <header className="plan-heading">
    <div className="plan-context"><Icon size={17} aria-hidden="true"/>{demo ? 'Fictional demo' : 'Verified catalogue'}</div>
    <h1>{funding ? 'Funding planner' : 'Education roadmap'}</h1>
    <p>{funding ? 'Compare your annual education costs with the awards you could use together.' :
      'Explore the next stages of your education and the requirements you can prepare for today.'}</p>
    <span className="plan-asof"><CalendarDays size={15} aria-hidden="true"/>Rules as of {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(asOf))} · On-device calculation</span>
  </header>
}

function Funding({ schemes, profile, asOf, demo, planning, onPlanningChange, academicYear }: PlanningInputs) {
  const draft = planning.budget
  const evaluations = useMemo(() => evaluate(profile, schemes, 'in_force', asOf), [profile, schemes, asOf])
  const { costs, plan, years, year, spending, records: available } = useMemo(
    () => financialWorkspace(schemes, evaluations, planning, academicYear), [schemes, evaluations, planning, academicYear])
  const records = new Map(schemes.map(scheme => [scheme.id, scheme]))
  return <>
    <Heading view="funding" demo={demo} asOf={asOf}/>
      <div className="plan-budget-layout">
        <section className="plan-card plan-inputs" aria-labelledby="cost-heading">
          <h2 id="cost-heading">Annual education costs</h2>
          <p>{demo ? 'Edit the sample budget. Enter 0 for costs you do not pay.' : 'Enter the costs you expect in rupees. Use 0 for a cost you do not pay.'}</p>
          {academicYear ? <p>Academic year <strong>{academicYear}</strong> · <a href="#profile">Edit profile</a></p> : years.length > 0 && <label className="plan-label">Academic year
            <select value={year} onChange={event => onPlanningChange({ ...planning, year: event.target.value })}>{years.map(option => <option key={option}>{option}</option>)}</select>
          </label>}
          {costLines.map(line => <div key={line}>
            <label className="plan-cost-row"><span>{lineNames[line]}</span><span className="plan-currency"><span aria-hidden="true">₹</span>
              <input type="text" inputMode="numeric" autoComplete="off" aria-label={lineNames[line] + ' cost in rupees'}
                placeholder="Amount" value={draft[line]} aria-invalid={Boolean(draft[line]) && !validBudgetLine(draft[line])}
                onChange={event => onPlanningChange({ ...planning, budget: { ...draft, [line]: event.target.value } })}/>
            </span></label>
            {draft[line] && !validBudgetLine(draft[line]) && <small className="plan-error">Enter a whole amount from 0 to 1,00,00,00,000.</small>}
          </div>)}
        </section>
        <section className="plan-card plan-estimate" aria-labelledby="estimate-heading">
          <div className="plan-section-heading"><div className="plan-heading-icon"><Layers3 size={20}/></div><h2 id="estimate-heading">Coverage estimate</h2></div>
          {!available.length && <p>No {demo ? 'fictional' : 'approved'} awards are available for this academic year. You can still enter your education budget.</p>}
          {!plan ? <p>{spending === null ? 'Fill in all five cost lines to calculate your annual spending.' : 'Your annual spend is ' + money(spending) + '. Award coverage is unavailable.'}</p> : <>
            <div className="plan-totals">
              <div><span>Annual spend</span><strong>{money(plan.spending)}</strong></div>
              <div><span>Supported coverage</span><strong>{plan.knownCoverage === null ? 'Unresolved' : money(plan.knownCoverage)}</strong></div>
              <div><span>Remaining gap</span><strong>{plan.gap === null ? 'Unresolved' : money(plan.gap)}</strong></div>
            </div>
            {!plan.completeSearch && <p className="plan-note" role="status">This year exceeds the exact search limit of {exactSearchLimit} priced, eligible awards. See the individual estimates below.</p>}
            {plan.hasUnpricedEligibleBenefits && <p className="plan-note">An eligible award has an unknown benefit. The estimates cover priced components only. Your final gap could be smaller.</p>}
            {costs && <FundingComparison costs={costs} plan={plan} schemes={available}/>}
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
          <CompatibilityGraph plan={plan} schemes={available}/>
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
              {benefit.period === 'monthly' ? ' per month' : ' per academic year'}{benefit.cap !== null && ' · cap ' + money(benefit.cap)} · {lineNames[benefit.cost_line]} <Citation source={benefit.source}/>
              {benefit.period === 'monthly' && <p>{benefit.duration ? benefit.duration.months + ' payable months' : 'Payable months unknown'} · {annualBenefit(benefit) === null ? 'Annual amount unknown' : money(annualBenefit(benefit)!) + ' annually'}
                {benefit.duration && <Citation source={benefit.duration.source}/>}</p>}</li>)}</ul>
            {row.unpriced.length > 0 && <p>Unpriced components: {row.unpriced.join(', ')}.</p>}
          </details>)}
        </section>
      </>}
  </>
}

function stageValues(draft: DraftStage) {
  const assumptions: StageAssumptions = { stage: draft.stage, course_type: draft.course_type || undefined }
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
        <h4>Financial considerations</h4>
        <p>{annualSchemeBenefit(scheme) === null ? 'An annual amount is unavailable for this award.' :
          'Potential annual benefit under the recorded terms: ' + money(annualSchemeBenefit(scheme)!) + '. Education costs and eligibility can affect the amount.'}</p>
        {scheme.benefits.map((benefit, i) => <span key={i}><Citation source={benefit.source}/> {benefit.duration && <Citation source={benefit.duration.source}/>}</span>)}
        <Citation source={version.source}/>
      </div>
    </details>
  })}</div>
}

function Roadmap({ profile, schemes, asOf, demo, planning, onPlanningChange, goal, academicYear }: PlanningInputs) {
  const [focused, setFocused] = useState(0)
  const current = profile.stage
  const future = planning.future
  const first = stageValues(future[0])
  const second = stageValues(future[1])
  const plans = useMemo(() => {
    const records = academicYear ? schemes.filter(scheme => scheme.academic_year === academicYear) : schemes
    const assumptions: [StageAssumptions, StageAssumptions] = [first.assumptions, second.assumptions]
    if (goal && laterStages(current).includes(goal) && !second.assumptions.stage) assumptions[1] = { ...assumptions[1], stage: goal }
    return buildRoadmap(profile, records, asOf, assumptions)
  }, [profile, current, schemes, academicYear, goal, asOf, future])
  const index = Math.min(focused, plans.length - 1)
  const step = plans[index]
  const assumption = index > 0 ? future[index - 1] : null
  const invalid = index === 1 ? first.invalid : index === 2 ? second.invalid : []
  const documents = applicableDocuments(step.matches.map(match => match.scheme), step.matches.map(match => match.evaluation))
  const eligible = step.matches.filter(({ evaluation }) => ['eligible', 'conditional'].includes(evaluation.state))
  const courseOptions = new Set(['General', 'Professional', 'Technical', ...(step.profile.stage === 'Doctoral / research' ? ['Research'] : [])])
  for (const { evaluation } of step.matches) for (const predicate of evaluation.proof.predicates) {
    if (predicate.attr === 'course_type') for (const item of Array.isArray(predicate.value) ? predicate.value : [predicate.value]) {
      if (typeof item === 'string') courseOptions.add(item)
    }
  }
  function edit(index: number, values: DraftStage) {
    onPlanningChange({ ...planning, future: index === 0 ? [{ ...future[0], ...values }, future[1]] : [future[0], { ...future[1], ...values }] })
  }
  return <>
    <Heading view="roadmap" demo={demo} asOf={asOf}/>
    {!current ? <section className="plan-card"><h2>Choose your starting stage</h2><p>Add your current educational stage to see your pathway and preparation priorities.</p><a className="secondary" href="#profile">Open my profile</a></section> : <>
    <div className="plan-pathway"><div><GraduationCap aria-hidden="true" size={24}/><span>Current stage<strong>{current}</strong></span></div>
      {goal && <div><Flag aria-hidden="true" size={20}/><span>Education goal<strong>{goal}</strong></span></div>}
      <details><summary>Full education pathway</summary><ol>{['Class 1–5','Class 6–8','Class 9–10 / SSC','Class 11–12 / HSC','Diploma','Undergraduate','Postgraduate','Doctoral / research'].map(label => <li key={label}>{label}</li>)}</ol></details>
    </div>
    <p className="plan-note">Projections use currently known regulations. Future eligibility and funding can change. Income and marks start with your current values. Future course and institution details remain unknown until specified.</p>
    <div className="plan-nodes" role="group" aria-label="Academic milestones">{plans.map((stop, i) =>
      <button key={i} type="button" aria-pressed={index === i} onClick={() => setFocused(i)}>
        <span className="plan-node-dot" aria-hidden="true">{i + 1}</span><span><small>{['Current stage','Next stage','Following stage'][i]}</small><strong>{stop.profile.stage}</strong></span>
      </button>)}</div>
    <section className="plan-stage-panel plan-card" key={index}>
          <div className="plan-stage-label">{['Current stage', 'Next stage', 'Following stage'][index]}</div>
          <h2>{step.profile.stage}</h2>
          {assumption && <fieldset className="plan-assumptions"><legend>Future assumptions</legend>
            <label>Educational stage<select value={step.profile.stage} onChange={event => edit(index - 1, { stage: event.target.value as Stage, course_type: undefined })}>
              {laterStages(plans[index - 1].profile.stage).map(stage => <option key={stage}>{stage}</option>)}</select></label>
            {step.profile.stage && stages.indexOf(step.profile.stage) >= stages.indexOf('Diploma') && <label>Future course type<select value={assumption.course_type ?? ''}
              onChange={event => edit(index - 1, {course_type:event.target.value})}><option value="">Undecided</option>
              {[...courseOptions].map(course => <option key={course}>{course}</option>)}</select></label>}
            <label>Annual family income (₹)<input type="number" min="0" max="1000000000" step="1" placeholder="Unknown"
              value={assumption.family_income ?? profile.family_income ?? ''} aria-invalid={invalid.includes('family_income')}
              onChange={event => edit(index - 1, { family_income: event.target.value })}/>
              {invalid.includes('family_income') && <small className="plan-error">Use a whole number from 0 to 1,00,00,00,000.</small>}</label>
            <label>Academic marks (%)<input type="number" min="0" max="100" step="0.01" placeholder="Unknown"
              value={assumption.marks_percent ?? profile.marks_percent ?? ''} aria-invalid={invalid.includes('marks_percent')}
              onChange={event => edit(index - 1, { marks_percent: event.target.value })}/>
              {invalid.includes('marks_percent') && <small className="plan-error">Use 0–100 with up to two decimal places.</small>}</label>
          </fieldset>}
          {invalid.length ? <p role="status">Update the highlighted assumptions to recalculate this stage.</p> : <>
            <h3>Scholarship opportunities</h3>
            {step.matches.length > 0 && <p>{eligible.length} of {step.matches.length} stage-specific awards are eligible or conditional under these assumptions.</p>}
            <Preparation key={step.profile.stage} matches={step.matches}/>
            <h3>Documents to prepare</h3><DocumentChecklist documents={documents} planning={planning} onPlanningChange={onPlanningChange}/>
          </>}
    </section></>}
    {current && plans.length < 3 && <p className="plan-note">Doctoral studies and research fellowships are the final stage in this roadmap.</p>}
  </>
}

export function Planning(props: PlanningProps) {
  return <div className="scholar-planning" key={String(props.demo)}>{props.view === 'funding' ? <Funding {...props}/> : <Roadmap {...props}/>}</div>
}

export default Planning
