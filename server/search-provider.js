import {normalizeResults} from '../shared/domain.js';
import {searchLinkedIn} from './providers.js';
const specs={tavily:['Tavily','TAVILY_API_KEY'],serper:['Serper','SERPER_API_KEY'],brave:['Brave Search','BRAVE_SEARCH_API_KEY']};
export function searchConfig(env=process.env){
 const requested=String(env.OPTRA_SEARCH_PROVIDER||'auto').toLowerCase();
 const id=requested==='auto'?Object.keys(specs).find(x=>env[specs[x][1]]):requested;
 const spec=specs[id];
 return {id:spec?id:null,label:spec?.[0]||'Search provider',configured:Boolean(spec&&env[spec[1]])};
}
export async function searchWithProvider(query,freshness,env=process.env,request=fetch){
 const cfg=searchConfig(env);
 if(!cfg.configured)throw Error('Configure TAVILY_API_KEY or SERPER_API_KEY (or BRAVE_SEARCH_API_KEY) and select a valid OPTRA_SEARCH_PROVIDER.');
 if(cfg.id==='brave')return {...await searchLinkedIn(query,freshness,env.BRAVE_SEARCH_API_KEY,request),provider:cfg.label};
 let data,rows;
 if(cfg.id==='tavily'){
  const r=await request('https://api.tavily.com/search',{method:'POST',headers:{Authorization:'Bearer '+env.TAVILY_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(16000),body:JSON.stringify({query:query.slice(0,390),search_depth:'basic',auto_parameters:false,max_results:20,topic:'general',time_range:{pd:'day',pw:'week',pm:'month'}[freshness]||'week',include_domains:['linkedin.com'],include_answer:false,include_raw_content:false,include_images:false})});
  if(!r.ok)throw Error('Tavily returned '+r.status+'. Check quota and API key.');
  data=await r.json();if(!Array.isArray(data.results))throw Error('Unexpected Tavily search response.');
  rows=data.results.map(x=>({url:x.url,title:x.title,description:x.content}));
 }else{
  const r=await request('https://google.serper.dev/search',{method:'POST',headers:{'X-API-KEY':env.SERPER_API_KEY,'Content-Type':'application/json'},signal:AbortSignal.timeout(16000),body:JSON.stringify({q:query,gl:'in',hl:'en',num:10,tbs:{pd:'qdr:d',pw:'qdr:w',pm:'qdr:m'}[freshness]||'qdr:w'})});
  if(!r.ok)throw Error('Serper returned '+r.status+'. Check quota and API key.');
  data=await r.json();if(!Array.isArray(data.organic)&&data.organic!==undefined)throw Error('Unexpected Serper search response.');
  rows=(data.organic||[]).map(x=>({url:x.link,title:x.title,description:x.snippet}));
 }
 return {items:normalizeResults(rows),query,searchedAt:new Date().toISOString(),provider:cfg.label};
}
