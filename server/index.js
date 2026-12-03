import express from 'express';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {isAllowedOrigin} from './origin.js';
import {analyze} from './providers.js';
import {searchConfig} from './search-provider.js';
import {discoverV2,analyzeBulk,LIMITS,normalizeFilters} from './discovery.js';
import {authenticate,mountCloud,startScout,reserveSearch,reserveAi,publicConfig} from './cloud.js';
import {companyJobs,careerAdvice} from './career.js';
const app=express(), port=Number(process.env.PORT||8787);
app.disable('x-powered-by');
app.use(express.json({limit:'128kb'}));
app.use('/api',(req,res,next)=>{
 res.set('Cache-Control','no-store');
 const origin=req.get('origin'), host=req.get('host');
 if(!isAllowedOrigin(origin,host)) return res.status(403).json({error:'Cross-origin API access is disabled.'});
 next();
});
const buckets=new Map();
function throttle(req,res,next){
 const now=Date.now(),key=req.user?.id||req.ip;
 for(const [ip,v] of buckets)if(now-v.start>60000)buckets.delete(ip);
 const b=buckets.get(key)||{start:now,count:0}; b.count++;buckets.set(key,b);
 if(b.count>10)return res.status(429).json({error:'Too many requests. Try again in a minute.'});
 next();
}
app.get('/api/health',(_req,res)=>res.json({ok:true,searchConfigured:searchConfig().configured,searchProvider:searchConfig().label,aiConfigured:!!process.env.GROQ_API_KEY,mode:'local',discoveryVersion:2,limits:LIMITS}));
app.post('/api/discover',authenticate,throttle,async(req,res)=>{
 try{const f=normalizeFilters(req.body||{});if(!searchConfig().configured)throw new Error('Configure a search provider API key first.');if(f.aiPlan&&f.query&&process.env.GROQ_API_KEY&&!await reserveAi(1))f.aiPlan=false;if(!await reserveSearch(LIMITS[f.mode]))return res.status(429).json({error:'Daily search budget exhausted.'});res.json(await discoverV2(f));}catch(e){res.status(502).json({error:e instanceof Error?e.message:'Discovery failed'});}
});
app.post('/api/analyze',authenticate,throttle,async(req,res)=>{
 try{if(!process.env.GROQ_API_KEY)throw new Error('Configure GROQ_API_KEY first.');if(!await reserveAi(1))return res.status(429).json({error:'Daily AI budget exhausted.'});res.json(await analyze(req.body||{}));}catch(e){res.status(502).json({error:e instanceof Error?e.message:'Analysis failed'});}
});
app.post('/api/analyze-bulk',authenticate,throttle,async(req,res)=>{
 try{const n=req.body?.posts?.length;if(!Number.isInteger(n)||n<1||n>5)throw new Error('Select 1–5 posts.');if(!process.env.GROQ_API_KEY)throw new Error('Configure GROQ_API_KEY first.');if(!await reserveAi(n))return res.status(429).json({error:'Daily AI budget exhausted.'});res.json(await analyzeBulk(req.body||{}));}catch(e){res.status(400).json({error:e instanceof Error?e.message:'Bulk analysis failed'});}
});
app.post('/api/company-jobs',authenticate,throttle,async(req,res)=>{try{res.json(await companyJobs(req.body||{}))}catch(e){res.status(400).json({error:e.message})}});
app.post('/api/career',authenticate,throttle,async(req,res)=>{try{if(!process.env.GROQ_API_KEY)throw new Error('Configure GROQ_API_KEY first.');if(!await reserveAi(1))return res.status(429).json({error:'Daily AI budget exhausted.'});res.json(await careerAdvice(req.body||{}))}catch(e){res.status(400).json({error:e.message})}});
mountCloud(app,throttle);
app.use('/api',(_req,res)=>res.status(404).json({error:'Unknown API route'}));
if(existsSync(resolve('dist/index.html'))){app.use(express.static(resolve('dist')));app.get('*',(_req,res)=>res.sendFile(resolve('dist/index.html')));}
app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.status===413?'Request too large':'Invalid request'}));
const host=process.env.HOST||'127.0.0.1';
if(host!=='127.0.0.1'&&host!=='localhost'&&(!publicConfig().cloudConfigured||process.env.OPTRA_PUBLIC_MODE!=='true'))throw new Error('Refusing public bind without cloud authentication and OPTRA_PUBLIC_MODE=true.');
app.listen(port,host,()=>{console.log('Optra AI server: '+host+':'+port);startScout()});
