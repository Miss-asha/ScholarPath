import { Check, ChevronDown, CircleHelp, X } from 'lucide-react'
import type { Evaluation } from '../engine'
import { Citation, fieldNames, valueText } from './display'

type Leaf=Evaluation['proof']['predicates'][number]
type Tree={kind:'predicate';result:Leaf['result'];predicate:Leaf}|{kind:'all'|'any';result:Leaf['result'];children:Tree[]}
const labels={TRUE:'Passed',FALSE:'Failed',UNKNOWN:'Unknown'}
const words:Record<string,string>={'==':'must equal','in':'must be one of','<=':'must be at most','<':'must be below','>=':'must be at least','>':'must be above'}
export function plainResult(r:Evaluation) {
  if(!r.rule_version_used)return 'There is no applicable regulation for this date.'
  if(r.state==='eligible')return 'The profile satisfies the applicable eligibility rules. The provider makes the final award decision.'
  if(r.state==='conditional')return 'The rules are satisfied, subject to the proposal or external checks described below.'
  if(r.state==='insufficient_information')return 'A required decision depends on details that are still unknown.'
  return r.counterfactuals[0]??'The profile does not satisfy the required combination of conditions.'
}
function LeafView({leaf}:{leaf:Leaf}){
  const Icon=leaf.result==='TRUE'?Check:leaf.result==='FALSE'?X:CircleHelp
  return <div className="proof-leaf"><span className={'truth '+leaf.result.toLowerCase()}><Icon size={14}/></span><div><strong>{leaf.label}</strong><p>{labels[leaf.result]} · {fieldNames[leaf.attr]} {words[leaf.op]} {valueText(leaf.attr,leaf.value)}.</p>
    <small>{leaf.actual===null?'Your profile has no value for this requirement.':'Your profile · '+valueText(leaf.attr,leaf.actual)}</small><Citation source={leaf.source}/></div></div>
}
function Branch({node}:{node:Tree}){
  if(node.kind==='predicate')return <LeafView leaf={node.predicate}/>
  return <details open className="proof-group"><summary><ChevronDown size={15}/><strong>{node.kind==='all'?'All of these requirements':'Any one of these alternatives'}</strong><span>{labels[node.result]}</span></summary><div>{node.children.map((child,i)=><Branch key={child.kind==='predicate'?child.predicate.id:i} node={child}/>)}</div></details>
}
export default function ProofTree({result}:{result:Evaluation}){
  const tree=(result.proof as typeof result.proof & {tree?:Tree}).tree
  return tree?<Branch node={tree}/>:<div className="proof-list">{result.proof.predicates.map(p=><LeafView leaf={p} key={p.id}/>)}</div>
}

