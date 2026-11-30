import type { Profile, Scheme, Stage } from '../engine'
import { evaluate } from '../engine'
import { laterStages } from '../engine/roadmap'
import { getPlanningSummary, initialPlanningState, type PlanningState } from './planningState'
import { fieldNames, sampleProfile } from './display'

export type WorkspaceView = 'overview'|'assessment'|'profile'|'results'|'policy'|'funding'|'roadmap'|'methodology'
export type StudyPlan = { academicYear?:string; goal?:Stage }
export type StudentSession = { profile:Profile; study:StudyPlan; planning:PlanningState; assessed:boolean }
export function newSession(demo:boolean): StudentSession {
  return {profile:demo?{...sampleProfile}:{},study:demo?{academicYear:'2026-27',goal:'Postgraduate'}:{},planning:initialPlanningState(demo),assessed:demo}
}
export function dashboardData(session:StudentSession, schemes:Scheme[], asOf:string) {
  const {profile,study,planning}=session
  const evaluations=evaluate(profile,schemes,'in_force',asOf)
  const relevant=evaluations.filter(r=>r.state==='eligible'||r.state==='conditional')
  const basics=['stage','marks_percent','domicile','family_income'] as const
  const complete=basics.filter(k=>profile[k]!==undefined).length
  const required=[...new Set(evaluations.filter(r=>r.state==='insufficient_information').flatMap(r=>r.missing_information))]
  const nextStages=laterStages(profile.stage)
  const goal=study.goal&&nextStages.includes(study.goal)?study.goal:nextStages[0]
  const finance=getPlanningSummary(profile,schemes,asOf,planning,study.academicYear)
  let action:{label:string;view:WorkspaceView;detail:string}
  if(!profile.stage) action={label:'Add academic background',view:'assessment',detail:'Choose your current educational stage to plan the next one.'}
  else if(required.length) action={label:'Complete missing details',view:'assessment',detail:'Some decisions need '+required.map(f=>fieldNames[f].toLowerCase()).join(', ')+'.'}
  else if(finance.totalDocs>finance.readyDocs) action={label:'Prepare required documents',view:'profile',detail:'Review your checklist before opening a provider’s application.'}
  else if(finance.educationCosts===null) action={label:'Set an education budget',view:'funding',detail:'Enter your expected annual expenses to calculate a funding gap.'}
  else action={label:'Explore your next stage',view:'roadmap',detail:'Compare future educational choices with the rules known today.'}
  return {relevant,complete,required,goal,finance,action}
}

export function fullDate(value:string|null|undefined):string {
  if(!value)return 'Unconfirmed'
  const date=new Date(value+'T00:00:00Z')
  return Number.isNaN(date.valueOf())?value:date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
}

