import React from 'react';
import {Sparkles,ChevronDown,AlertCircle,CheckCircle2,LoaderCircle,Search,Inbox} from 'lucide-react';
import {Select} from './Workspace.jsx';
import {AnimatedSegmentedControl} from '../motion/PremiumMotion.jsx';
export function DiscoveryOptions({filters,field,disabled,aiConfigured}){
 const labels=[{value:'quick',label:'Quick · ≤2'},{value:'balanced',label:'Balanced · ≤5'},{value:'deep',label:'Deep · ≤10'}];
 return <div className="discovery-options"><div className="discovery-budget"><span>Search depth</span><AnimatedSegmentedControl ariaLabel="Search budget" namespace="search-budget" items={labels.map(x=>({...x,disabled}))} value={filters.mode} onChange={v=>field('mode',v)} rounded={false}/></div><label className="planner-toggle"><input type="checkbox" checked={filters.aiPlan} disabled={disabled||!aiConfigured||!filters.query.trim()} onChange={e=>field('aiPlan',e.target.checked)}/> AI role expansion <small className="planner-hint">{!aiConfigured?'Requires Groq':!filters.query.trim()?'Requires custom query':'Optional AI call'}</small></label></div>
}
export function DiscoveryReport({data}){
 return <details className="discovery-report"><summary><span><b>Run details</b><small>{data.completed}/{data.requested} queries · {data.items.length} posts · {data.cacheHits} cached{data.failures?.length?` · ${data.failures.length} failed`:""}</small></span><ChevronDown size={17}/></summary><div className="report-body"><div className="run-meta"><span>{data.provider}</span><span>{data.plannerStatus}</span><span>{data.liveRequests} provider attempts</span><span>10-minute cache</span></div>{data.plan?.map(p=><div className="query-result" key={p.query}>{p.status==='failed'?<AlertCircle size={16}/>:<CheckCircle2 size={16}/>}<div><b>{p.terms.join(' · ')}</b><small>{p.query}</small></div><span>{p.status}</span></div>)}{data.failures?.map(f=><p className="muted" key={f.query}>{f.error}</p>)}<small className="muted">Coverage is limited to publicly indexed LinkedIn posts. Successful requests can return no results.</small></div></details>
}
export function SourceQuality({post,analysis,compact=false}){
 const status=analysis?.classification==='hiring'?'AI: likely hiring':analysis?.classification==='not_hiring'?'AI: not hiring':analysis?'AI: unclear':post.quality?.signal||'Unclassified';
 return <div className={'source-quality '+(compact?'compact':'')}><span>{status}</span>{post.quality?.risk?.length>0&&<span className="risk-label">Fee language</span>}{!compact&&post.quality?.risk?.map(x=><small className="risk-detail" key={x}>{x}</small>)}{!compact&&<small>Signals are advisory, not verified job availability.</small>}</div>
}

export function SearchActivity({busy,meta,provider}){
 return <div className="search-activity" role="status" aria-live="polite">{busy?<><LoaderCircle className="loading-icon" size={15}/><span>Searching public posts via {provider||'search provider'}…</span><span className="activity-caption">Results appear when the search finishes.</span><div className="activity-progress" aria-hidden="true"><i/></div></>:meta?<><CheckCircle2 size={15}/><span>{meta.items.length} {meta.items.length===1?'opportunity':'opportunities'} found</span><span className="activity-caption">{meta.completed}/{meta.requested} searches complete · {meta.provider}</span></>:<><Search size={14}/><span>Search publicly indexed LinkedIn posts</span><span className="activity-caption">Publication dates may be unknown.</span></>}</div>
}
export function FeedEmpty({busy,hasRun,filtered,saved}){
 const Icon=busy?LoaderCircle:filtered?Search:Inbox;
 return <div className="empty feed-empty"><Icon size={28} className={busy?'loading-icon':undefined}/><h3>{busy?'Finding opportunities…':filtered?'No matching results':saved?'Your shortlist is empty':hasRun?'No posts found':'Discover your next opportunity'}</h3><p>{busy?'Searching the public index. This may take several seconds.':filtered?'Try a different local filter.':saved?'Bookmark posts to see them here.':hasRun?'Try a broader role or time window. No results does not mean no vacancies exist.':'Choose your roles and click Discover.'}</p></div>
}
