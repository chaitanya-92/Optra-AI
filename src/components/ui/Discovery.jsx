import React from 'react';
import {Sparkles,ChevronDown,AlertCircle,CheckCircle2} from 'lucide-react';
import {Select} from './Workspace.jsx';
import {AnimatedSegmentedControl} from '../motion/PremiumMotion.jsx';
export function DiscoveryOptions({filters,field,disabled,aiConfigured}){
 const labels=[{value:'quick',label:'Quick · ≤2'},{value:'balanced',label:'Balanced · ≤5'},{value:'deep',label:'Deep · ≤10'}];
 return <div className="discovery-options"><div className="discovery-budget"><span>Search budget</span><AnimatedSegmentedControl ariaLabel="Search budget" namespace="search-budget" items={labels.map(x=>({...x,disabled}))} value={filters.mode} onChange={v=>field('mode',v)} rounded={false}/></div><label className="planner-toggle"><input type="checkbox" checked={filters.aiPlan} disabled={disabled||!aiConfigured||!filters.query.trim()} onChange={e=>field('aiPlan',e.target.checked)}/> AI role expansion <small>{!aiConfigured?'Requires Groq':!filters.query.trim()?'Enter a custom role query':'One optional AI planning call'}</small></label></div>
}
export function DiscoveryReport({data}){
 return <details className="discovery-report"><summary><span><b>Discovery run</b><small>{data.completed}/{data.requested} queries · {data.items.length} unique posts · {data.duplicates} cross-query duplicates · {data.cacheHits} cached</small></span><ChevronDown size={17}/></summary><div className="report-body"><div className="run-meta"><span>{data.provider}</span><span>{data.plannerStatus}</span><span>{data.liveRequests} provider attempts</span><span>10-minute cache</span></div>{data.plan?.map(p=><div className="query-result" key={p.query}>{p.status==='failed'?<AlertCircle size={16}/>:<CheckCircle2 size={16}/>}<div><b>{p.terms.join(' · ')}</b><small>{p.query}</small></div><span>{p.status}</span></div>)}{data.failures?.map(f=><p className="muted" key={f.query}>{f.error}</p>)}<small className="muted">Coverage is limited to publicly indexed LinkedIn posts. Successful requests can return no results.</small></div></details>
}
export function SourceQuality({post,analysis,compact=false}){
 const status=analysis?.classification==='hiring'?'AI: likely hiring':analysis?.classification==='not_hiring'?'AI: not hiring':analysis?'AI: unclear':post.quality?.signal||'Unclassified';
 return <div className={'source-quality '+(compact?'compact':'')}><span>{status}</span>{post.quality?.risk?.length>0&&<span className="risk-label">Fee language</span>}{!compact&&post.quality?.risk?.map(x=><small className="risk-detail" key={x}>{x}</small>)}{!compact&&<small>Signals are advisory, not verified job availability.</small>}</div>
}
