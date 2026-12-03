import express from 'express';
import {resolve} from 'node:path';
import {existsSync} from 'node:fs';
import {analyze} from './providers.js';
import {discoverV2,analyzeBulk,LIMITS} from './discovery.js';
const app=express(), port=Number(process.env.PORT||8787);
app.disable('x-powered-by');
app.use(express.json({limit:'48kb'}));
app.use('/api',(req,res,next)=>{
 res.set('Cache-Control','no-store');
 const origin=req.get('origin'), host=req.get('host');
 if(origin && origin!=='http://'+host && origin!=='https://'+host) return res.status(403).json({error:'Cross-origin API access is disabled.'});
 next();
});
const buckets=new Map();
function throttle(req,res,next){
 const now=Date.now(),key=req.ip;
 for(const [ip,v] of buckets)if(now-v.start>60000)buckets.delete(ip);
 const b=buckets.get(key)||{start:now,count:0}; b.count++;buckets.set(key,b);
 if(b.count>10)return res.status(429).json({error:'Too many requests. Try again in a minute.'});
 next();
}
app.get('/api/health',(_req,res)=>res.json({ok:true,searchConfigured:!!process.env.BRAVE_SEARCH_API_KEY,aiConfigured:!!process.env.GROQ_API_KEY,mode:'local',discoveryVersion:2,limits:LIMITS}));
app.post('/api/discover',throttle,async(req,res)=>{
 try{res.json(await discoverV2(req.body||{}));}catch(e){res.status(502).json({error:e instanceof Error?e.message:'Discovery failed'});}
});
app.post('/api/analyze',throttle,async(req,res)=>{
 try{res.json(await analyze(req.body||{}));}catch(e){res.status(502).json({error:e instanceof Error?e.message:'Analysis failed'});}
});
app.post('/api/analyze-bulk',throttle,async(req,res)=>{
 try{res.json(await analyzeBulk(req.body||{}));}catch(e){res.status(400).json({error:e instanceof Error?e.message:'Bulk analysis failed'});}
});
app.use('/api',(_req,res)=>res.status(404).json({error:'Unknown API route'}));
if(existsSync(resolve('dist/index.html'))){app.use(express.static(resolve('dist')));app.get('*',(_req,res)=>res.sendFile(resolve('dist/index.html')));}
app.use((err,_req,res,_next)=>res.status(err.status||500).json({error:err.status===413?'Request too large':'Invalid request'}));
app.listen(port,'127.0.0.1',()=>console.log('Optra AI local server: http://127.0.0.1:'+port));
