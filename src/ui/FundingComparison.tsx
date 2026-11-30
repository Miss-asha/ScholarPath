import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { costLines, type CostLine, type Scheme } from '../engine'
import { type Costs, type FundingPlan } from '../engine/funding'
import { money, Citation } from './display'

export const lineNames: Record<CostLine, string> = {
  tuition: 'Tuition', exam: 'Exam fees', hostel: 'Hostel', maintenance: 'Maintenance', other: 'Other expenses',
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

export function FundingComparison({ costs, plan, schemes }: {costs: Costs; plan: FundingPlan; schemes: Scheme[]}) {
  const [mode, setMode] = useState<'none' | 'individual' | 'combination'>('combination')
  const [choice, setChoice] = useState('')
  const reduced = useReducedMotion()
  const eligible = plan.individuals.filter(award => award.eligibleForEstimate)
  const best = eligible.find(award => award.knownCoverage === plan.bestSingle)
  const single = eligible.find(award => award.id === choice) ?? best
  const singleCost = single?.knownCoverage == null ? null : plan.spending - single.knownCoverage
  const options = [
    { id: 'none', label: 'Without assistance', gap: plan.spending },
    { id: 'individual', label: 'Individual award', gap: singleCost },
    { id: 'combination', label: 'Supported selection', gap: plan.gap },
  ] as const
  const covered = mode === 'none' ? 0 : mode === 'individual' ? single?.knownCoverage ?? null : plan.knownCoverage
  const lines = mode === 'individual' ? single?.byLine : plan.byLine
  const chart = covered === null ? [] : costLines.map(line => {
    const supported = mode === 'none' ? 0 : lines![line]
    return { name: lineNames[line], supported, remaining: costs[line] - supported }
  })
  return <>
    <p className="plan-comparison-caption">Compare the amount you would still need to fund.</p>
    <div className="plan-comparison-options" role="group" aria-label="Compare annual funding scenarios">{options.map(option =>
      <button type="button" key={option.id} aria-pressed={mode === option.id} onClick={() => setMode(option.id)}>
        <span>{option.label}</span><strong>{option.gap === null ? 'Unresolved' : money(option.gap)}</strong>
      </button>)}</div>
    {mode === 'individual' && eligible.length > 0 && <label className="plan-label">Compare an eligible award
      <select value={single?.id ?? ''} onChange={event => setChoice(event.target.value)}>{eligible.map(award =>
        <option key={award.id} value={award.id}>{schemes.find(s => s.id === award.id)?.name}</option>)}</select></label>}
    {chart.length ? <figure className="plan-chart">
      <figcaption>Spending by cost line <span>· {covered === null ? 'Unresolved' : money(covered)} supported</span></figcaption>
      <div aria-hidden="true" className="plan-chart-wrap"><ResponsiveContainer width="100%" height={215} minWidth={0}>
        <BarChart data={chart} layout="vertical" margin={{ top: 2, right: 16, bottom: 0, left: 0 }} barSize={12} accessibilityLayer={false}>
          <CartesianGrid stroke="#E5DCD1" horizontal={false}/>
          <XAxis type="number" tick={{ fill: '#77452F', fontSize: 11 }} tickFormatter={n => n >= 1000 ? '₹' + n / 1000 + 'k' : '₹' + n} axisLine={false} tickLine={false}/>
          <YAxis type="category" dataKey="name" tick={{ fill: '#77452F', fontSize: 11 }} width={87} axisLine={false} tickLine={false}/>
          <Tooltip formatter={value => money(Number(value))} cursor={{ fill: '#FAF6F2' }}/>
          <Bar dataKey="supported" name="Supported" stackId="cost" fill="#76543F" isAnimationActive={!reduced} animationDuration={220}/>
          <Bar dataKey="remaining" name="Remaining" stackId="cost" fill="#DED1BD" isAnimationActive={!reduced} animationDuration={220}/>
        </BarChart></ResponsiveContainer></div>
      <div className="plan-legend" aria-hidden="true"><span>Supported</span><span>Remaining</span></div>
      <details className="plan-chart-table"><summary>View exact amounts</summary><table><thead><tr><th>Cost line</th><th>Supported</th><th>Remaining</th></tr></thead>
        <tbody>{chart.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{money(row.supported)}</td><td>{money(row.remaining)}</td></tr>)}</tbody>
      </table></details>
    </figure> : <p>No supported figure is available for this comparison.</p>}
  </>
}

export function CompatibilityGraph({ plan, schemes }: { plan: FundingPlan; schemes: Scheme[] }) {
  const [focus, setFocus] = useState('')
  const node = schemes.find(scheme => scheme.id === focus) ?? schemes.find(scheme => scheme.id === plan.selected[0]) ?? schemes[0]
  if (!node || schemes.length < 2) return null
  const neighbors = plan.pairs.filter(pair => pair.left === node.id || pair.right === node.id)
  return <div className="plan-graph">
    <label className="plan-label">Explore award compatibility
      <select value={node.id} onChange={event => setFocus(event.target.value)}>{schemes.map(scheme => <option key={scheme.id} value={scheme.id}>{scheme.name}</option>)}</select>
    </label>
    <p>Connections describe receiving awards together. Application rules may differ.</p>
    <ul className="plan-edges">{neighbors.map(pair => {
      const id = pair.left === node.id ? pair.right : pair.left
      return <li className={'plan-edge ' + pair.type} key={id}><details>
        <summary><strong>{schemes.find(scheme => scheme.id === id)?.name}</strong><span>{pair.type === 'compatible' ? 'Supported' : pair.type === 'exclusive' ? 'Exclusive' : 'Unknown'}</span></summary>
        {pair.sources.length ? pair.sources.map((source, i) => <Citation key={i} source={source}/>) : <p>Neither scheme supplies evidence supporting this combination.</p>}
      </details></li>
    })}</ul>
  </div>
}
