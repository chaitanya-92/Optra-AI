import {createClient} from '@supabase/supabase-js';
import {normalizeFilters,discoverV2,LIMITS} from './discovery.js';
import {cleanText} from '../shared/domain.js';
import {searchConfig} from './search-provider.js';
const url=process.env.SUPABASE_URL, pub=process.env.SUPABASE_PUBLISHABLE_KEY, secret=process.env.SUPABASE_SECRET_KEY;
if(pub&&!pub.startsWith('sb_publishable_'))throw new Error('SUPABASE_PUBLISHABLE_KEY must be a publishable key, not a server secret or legacy JWT.');
if(Boolean(url)!==Boolean(pub))throw new Error('Configure both SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, or neither.');
export const cloudConfigured=Boolean(url&&pub);
const authOptions={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const authClient=cloudConfigured?createClient(url,pub,authOptions):null;
const admin=cloudConfigured&&secret?createClient(url,secret,authOptions):null;
const scoutEnabled=Boolean(admin&&process.env.OPTRA_ENABLE_SCOUT==='true'&&searchConfig().configured);
const dailyLimit=Math.min(1000,Math.max(1,Math.floor(Number(process.env.OPTRA_DAILY_SEARCH_LIMIT)||20)));
const dailyAiLimit=Math.min(1000,Math.max(1,Math.floor(Number(process.env.OPTRA_DAILY_AI_LIMIT)||50)));
const admins=new Set((process.env.OPTRA_ADMIN_USER_IDS||'').split(',').map(x=>x.trim()).filter(Boolean));
export const publicConfig=()=>({cloudConfigured,url:cloudConfigured?url:null,publishableKey:cloudConfigured?pub:null,scoutEnabled});
function result(r){if(r.error)throw new Error('Cloud operation failed: '+r.error.message);return r.data}
export async function authenticate(req,res,next){
 if(!cloudConfigured){if(process.env.OPTRA_PUBLIC_MODE==='true')return res.status(503).json({error:'Cloud authentication must be configured.'});return next()}
 try{
 const token=req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
 if(!token)return res.status(401).json({error:'Sign in to continue.'});
 const {data,error}=await authClient.auth.getUser(token);
 if(error||!data.user)return res.status(401).json({error:'Session expired. Sign in again.'});
 req.user=data.user;req.db=createClient(url,pub,{...authOptions,global:{headers:{Authorization:'Bearer '+token}}});next();
 }catch{return res.status(503).json({error:'Authentication service unavailable.'})}
}
export async function reserveSearch(count){
 if(!cloudConfigured)return true;
 if(!admin)throw new Error('Cloud search budget requires a server secret key.');
 return result(await admin.rpc('optra_reserve_search',{p_day:new Date().toISOString().slice(0,10),p_count:count,p_limit:dailyLimit}));
}
export async function reserveAi(count){
 if(!cloudConfigured)return true;
 if(!admin)throw new Error('Cloud AI budget requires a server secret key.');
 return result(await admin.rpc('optra_reserve_ai',{p_day:new Date().toISOString().slice(0,10),p_count:count,p_limit:dailyAiLimit}));
}
export function mountCloud(app,throttle){
 const route=fn=>async(req,res)=>{try{if(!req.user||!req.db)return res.status(503).json({error:'Connect a dedicated Supabase project first.'});res.json(await fn(req))}catch(e){res.status(400).json({error:e.message||'Cloud request failed'})}};
 app.get('/api/cloud/config',(_req,res)=>res.json(publicConfig()));
 app.get('/api/cloud/me',authenticate,route(async req=>({admin:admins.has(req.user.id)})));
 app.get('/api/cloud/scout',authenticate,route(async req=>{
  const config=result(await req.db.from('optra_scouts').select('*').eq('user_id',req.user.id).maybeSingle());
  const inbox=result(await req.db.from('optra_inbox').select('post_id,post,discovered_at,read_at').order('discovered_at',{ascending:false}).limit(100));
  return {config,inbox,enabled:scoutEnabled};
 }));
 app.put('/api/cloud/scout',authenticate,throttle,route(async req=>{
  if(!admin||(!scoutEnabled&&req.body?.enabled===true))throw new Error('Server scout is disabled. Configure its worker and search key.');
  const enabled=req.body?.enabled===true,filters=normalizeFilters({...req.body?.filters,mode:'quick',aiPlan:false});
  const interval=[360,720,1440,10080].includes(Number(req.body?.interval_minutes))?Number(req.body.interval_minutes):360;
  const old=result(await admin.from('optra_scouts').select('next_run').eq('user_id',req.user.id).maybeSingle());
  const next=old?.next_run||new Date().toISOString();
  const config=result(await admin.from('optra_scouts').upsert({user_id:req.user.id,enabled,filters,interval_minutes:interval,next_run:next,updated_at:new Date().toISOString()},{onConflict:'user_id'}).select().single());
  return {config};
 }));
 app.post('/api/cloud/read',authenticate,throttle,route(async req=>{
  const id=cleanText(req.body?.id,240);if(!id)throw new Error('Missing post ID');
  result(await req.db.from('optra_inbox').update({read_at:new Date().toISOString()}).eq('post_id',id).eq('user_id',req.user.id));return {ok:true};
 }));
 app.get('/api/cloud/admin',authenticate,route(async req=>{
  if(!admin||!admins.has(req.user.id))throw new Error('Administrator access required.');
  const usage=result(await admin.from('optra_usage').select('*').order('day',{ascending:false}).limit(14));
  const scouts=await admin.from('optra_scouts').select('user_id',{count:'exact',head:true}).eq('enabled',true);
  const inbox=await admin.from('optra_inbox').select('post_id',{count:'exact',head:true});
  if(scouts.error||inbox.error)throw new Error('Unable to read operational metrics.');
  return {usage,activeScouts:scouts.count,inboxRecords:inbox.count,dailyLimit,dailyAiLimit};
 }));
}
let running=false;
async function tick(){
 if(!scoutEnabled||running)return;running=true;
 try{
  const now=new Date().toISOString();
  const due=result(await admin.from('optra_scouts').select('*').eq('enabled',true).lte('next_run',now).order('next_run').limit(1));
  if(!due.length)return;
  const s=due[0],next=new Date(Date.now()+s.interval_minutes*60000).toISOString();
  // Claim with compare-and-set. A crash delays the next attempt rather than duplicating spend.
  const claimed=result(await admin.from('optra_scouts').update({next_run:next}).eq('user_id',s.user_id).eq('next_run',s.next_run).eq('enabled',true).select('user_id'));
  if(!claimed.length)return;
  try{
   if(!await reserveSearch(LIMITS.quick))throw new Error('Daily search budget exhausted.');
   const found=await discoverV2({...s.filters,mode:'quick',aiPlan:false});
   // Save references and minimal metadata only; do not redistribute indexed excerpts.
   const rows=found.items.filter(p=>p.quality?.signal==='hiring signal').slice(0,40).map(p=>({user_id:s.user_id,post_id:p.id,post:{id:p.id,url:p.url,title:'LinkedIn hiring announcement',snippet:'',source:'LinkedIn',origin:'scout',publishedAt:null,indexDate:p.indexDate,discoveredAt:p.discoveredAt,quality:p.quality}}));
   if(rows.length)result(await admin.from('optra_inbox').upsert(rows,{onConflict:'user_id,post_id',ignoreDuplicates:true}));
   result(await admin.from('optra_scouts').update({last_run:new Date().toISOString(),last_error:found.failures.length?'Partial search results':null}).eq('user_id',s.user_id));
  }catch(e){await admin.from('optra_scouts').update({last_error:String(e.message).slice(0,300)}).eq('user_id',s.user_id)}
 }catch(e){console.error('Scout tick failed:',e.message)}finally{running=false}
}
export function startScout(){if(!scoutEnabled)return;const timer=setInterval(tick,60000);timer.unref();void tick()}
