import {cleanText,canonicalPost,postKey} from '../shared/domain.js';
import {roleOptions,levelOptions,typeOptions,selection} from '../shared/filters.js';
import {analyze,planTerms} from './providers.js';
import {searchWithProvider,searchConfig} from './search-provider.js';

export const LIMITS=Object.freeze({quick:2,balanced:5,deep:10,bulk:5,cacheMs:600000,cacheSize:120,workers:2});
const groups=[
 ['Software engineering','AI & machine learning'],
 ['Business & consulting','Product & project'],
 ['Data & analytics','Cloud & DevOps'],
 ['Cybersecurity','QA & automation'],
 ['IT & implementation','Tech business']
];
const aliases={
 'Software engineering':['software engineer','software developer','full stack','frontend developer','backend developer','graduate engineer','mobile developer'],
 'AI & machine learning':['AI engineer','ML engineer','generative AI','LLM engineer','AI automation','RAG','machine learning'],
 'Business & consulting':['business analyst','IT consultant','functional consultant','associate consultant','business systems analyst'],
 'Product & project':['product analyst','product management','project coordinator','PMO analyst','product operations'],
 'Data & analytics':['data analyst','data engineer','business intelligence','data scientist','BI analyst'],
 'Cloud & DevOps':['DevOps','cloud engineer','SRE','network engineer','cloud support'],
 'Cybersecurity':['security analyst','SOC analyst','cybersecurity','VAPT','security engineer'],
 'QA & automation':['QA engineer','software tester','SDET','automation testing','quality analyst'],
 'IT & implementation':['technical support','application support','implementation consultant','ServiceNow','SAP'],
 'Tech business':['customer success','solutions engineer','presales','business operations','technical sales']
};
function literal(value,max=75){return cleanText(value,max).replace(/[^\p{L}\p{N} +#.&/-]/gu,' ').replace(/\s+/g,' ').trim();}
function quoted(value){return '"'+value+'"'}
function disjunction(terms){return '('+terms.map(quoted).join(' OR ')+')'}
export function normalizeFilters(raw={}){
 const locations=[...new Set((Array.isArray(raw.location)?raw.location:typeof raw.location==='string'?raw.location.split(','):[]).map(x=>literal(x,32)).filter(Boolean))].slice(0,4);
 return {category:selection(raw.category,roleOptions),query:literal(raw.query,180),location:locations.join(', '),level:selection(raw.level,levelOptions,'Early career'),type:selection(raw.type,typeOptions),freshness:['pd','pw','pm'].includes(raw.freshness)?raw.freshness:'pw',mode:['quick','balanced','deep'].includes(raw.mode)?raw.mode:'balanced',aiPlan:raw.aiPlan===true};
}
export function makePlan(raw={}, extra=[]){
 const f=normalizeFilters(raw),limit=LIMITS[f.mode],custom=f.query,all=f.category.includes('All technology');
 const customTerms=[...new Set([custom,...extra.map(t=>literal(t,70)).filter(Boolean)])].filter(Boolean);
 let batches;
 if(custom){
  batches=[[custom],...customTerms.slice(1).map(t=>[t]),[custom]];
 }else if(!all&&f.category.length===1){
  const a=aliases[f.category[0]];batches=[a.slice(0,3),a.slice(3),a.slice(0,2)];
 }else if(!all){
  // Allocate every selected category a slot before adding synonyms, without increasing the request cap.
  const count=Math.min(limit,f.category.length);
  batches=Array.from({length:count},()=>[]);
  f.category.forEach((name,i)=>batches[i%count].push(aliases[name][0]));
  if(f.category.length<count*2)f.category.forEach((name,i)=>batches[i%count].push(aliases[name][1]));
 }else if(f.mode==='deep'){
  batches=Object.values(aliases).map(a=>a.slice(0,4));
 }else if(f.mode==='quick'){
  batches=[['software engineer','AI engineer','business analyst','product analyst','data analyst'],['DevOps','security analyst','QA engineer','technical support','customer success']];
 }else{
  batches=groups.map(g=>g.flatMap(n=>aliases[n].slice(0,2)));
 }
 const hiring='(hiring OR referral OR opening OR internship)';
 const locations=f.location.split(', ').filter(Boolean);
 const loc=locations.length&&!locations.some(x=>x.toLowerCase()==='india')?(locations.length===1?quoted(locations[0]):disjunction(locations)):'';
 const senior=f.level.length===1?(f.level[0]==='Early career'?'(fresher OR intern OR junior OR associate OR graduate)':f.level[0]==='Experienced'?'(experienced OR senior OR lead)':''):'';
 const employment=f.type.length===1?(f.type[0]==='Internship'?'internship':f.type[0]==='Full-time'?'("full time" OR "full-time")':''):'';
 const entries=batches.filter(b=>b.length).map((terms,i)=>{
  const relaxed=(custom||(!all&&f.category.length===1))&&i===batches.length-1&&i>0;
  const roles=custom&&terms[0]===custom?custom:disjunction(terms);
  const parts=['site:linkedin.com/posts/',hiring,roles,loc,relaxed?'':senior,employment];
  // Never truncate a quoted search expression. Drop optional experience terms first if necessary.
  if(parts.filter(Boolean).join(' ').length>390)parts[4]='';
  if(parts.filter(Boolean).join(' ').length>390)parts[3]='';
  return {query:parts.filter(Boolean).join(' '),terms,relaxed};
 });
 return [...new Map(entries.map(x=>[x.query,x])).values()].slice(0,limit);
}
export function quality(post){
 const s=(post.title+' '+post.snippet).toLowerCase();
 const hiring=/\b(hiring|we.re hiring|vacanc(?:y|ies)|opening[s]?|referral[s]?|apply now|job opportunity|internship|join our team|looking for)\b/i.test(s);
 const seeking=/\b(open to work|looking for a job|seeking opportunities|please refer me|looking for an internship)\b/i.test(s);
 const risk=/\b(registration fee|security deposit|pay to apply|training fee|processing fee)\b/i.test(s);
 return {signal:hiring&&!seeking?'hiring signal':seeking?'job-seeker signal':'unclear',risk:risk?['Possible fee-related language; verify before applying.']:[]};
}
export function mergeResults(batches){
 const map=new Map();let rawCount=0;
 for(const {items,query} of batches){
  for(const post of items){
   rawCount++;const url=canonicalPost(post.url),id=postKey(url);if(!id)continue;
   const old=map.get(id);
   const candidate={...post,id,url};
   if(old){
    const next=candidate.snippet.length>old.snippet.length?candidate:old;
    map.set(id,{...next,discoveredAt:old.discoveredAt,queries:[...new Set([...old.queries,query])]});
   }else map.set(id,{...candidate,queries:[query]});
  }
 }
 const items=[...map.values()].map(p=>({...p,quality:quality(p)})).sort((a,b)=>{
  const score=p=>p.quality.signal==='hiring signal'?2:p.quality.signal==='unclear'?1:0;
  return score(b)-score(a)||(Date.parse(b.indexDate)||0)-(Date.parse(a.indexDate)||0)||b.queries.length-a.queries.length;
 });
 return {items,duplicates:rawCount-items.length,rawCount};
}
export async function boundedMap(items,workers,fn){
 const results=new Array(items.length);let next=0;
 await Promise.all(Array.from({length:Math.min(workers,items.length)},async()=>{while(next<items.length){const i=next++;try{results[i]={ok:true,value:await fn(items[i],i)}}catch(e){results[i]={ok:false,error:e instanceof Error?e.message:'Request failed'}}}}));
 return results;
}
export function createDiscovery({search=searchWithProvider,planner=planTerms,now=Date.now,ttl=LIMITS.cacheMs}={}){
 const cache=new Map(),inflight=new Map();let running=false;
 async function cached(query,freshness){
  const k=JSON.stringify([searchConfig().id,query,freshness]),hit=cache.get(k);
  if(hit&&now()-hit.time<ttl)return {...hit.value,cached:true};
  if(inflight.has(k))return {...await inflight.get(k),cached:true};
  const promise=Promise.resolve().then(()=>search(query,freshness)).then(value=>{
   cache.delete(k);cache.set(k,{time:now(),value});
   while(cache.size>LIMITS.cacheSize)cache.delete(cache.keys().next().value);
   return value;
  }).finally(()=>inflight.delete(k));
  inflight.set(k,promise);return {...await promise,cached:false};
 }
 return async function discoverV2(raw={}){
  if(running)throw new Error('A discovery run is already active. Try again once it completes.');
  running=true;
  try{
   const filters=normalizeFilters(raw);
   let extra=[],plannerStatus='rules';
   if(filters.aiPlan&&filters.query){try{extra=await planner(filters);plannerStatus='AI-assisted'}catch{plannerStatus='rules (AI unavailable)'}}
   const plan=makePlan(filters,extra);
   const outcomes=await boundedMap(plan,LIMITS.workers,entry=>cached(entry.query,filters.freshness));
   const successes=outcomes.flatMap((r,i)=>r.ok?[{...r.value,query:plan[i].query}]:[]);
   const failures=outcomes.flatMap((r,i)=>r.ok?[]:[{query:plan[i].query,error:r.error}]);
   if(!successes.length)throw new Error(failures[0]?.error||'No searches could run.');
   return {...mergeResults(successes),searchedAt:new Date(now()).toISOString(),plan:plan.map((p,i)=>({...p,status:outcomes[i].ok?(outcomes[i].value.cached?'cached':'complete'):'failed'})),failures,plannerStatus,provider:successes[0]?.provider||searchConfig().label,requested:plan.length,completed:successes.length,cacheHits:successes.filter(x=>x.cached).length,liveRequests:plan.length-successes.filter(x=>x.cached).length,scope:'Publicly indexed LinkedIn posts only'};
  }finally{running=false}
 };
}
export const discoverV2=createDiscovery();
let bulkRunning=false;
export async function analyzeBulk(raw={},analyzer=analyze){
 if(bulkRunning)throw new Error('A bulk analysis is already running.');
 if(!Array.isArray(raw.posts)||!raw.posts.length||raw.posts.length>LIMITS.bulk)throw new Error('Select between 1 and 5 posts.');
 const seen=new Set();
 const posts=raw.posts.map(p=>{
  const id=postKey(p?.url);
  if(!id||seen.has(id))throw new Error('Each post must have a unique valid LinkedIn URL.');
  seen.add(id);
  const title=cleanText(p.title,240),snippet=cleanText(p.snippet,6000);
  if(!title&&!snippet)throw new Error('Post evidence is empty.');
  return {id,title,snippet};
 });
 bulkRunning=true;
 try{
  const profile=cleanText(raw.profile,2500),outcomes=await boundedMap(posts,LIMITS.workers,p=>analyzer({...p,profile}));
  return {items:outcomes.map((r,i)=>({id:posts[i].id,...(r.ok?{analysis:r.value}:{error:r.error})})),completed:outcomes.filter(r=>r.ok).length};
 }finally{bulkRunning=false}
}
