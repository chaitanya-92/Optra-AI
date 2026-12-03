import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlan,normalizeFilters,mergeResults,quality,createDiscovery,analyzeBulk,LIMITS,boundedMap} from '../server/discovery.js';
const p=(id,snippet='We are hiring AI engineers')=>({id:'linkedin:'+id,url:'https://www.linkedin.com/posts/hiring-activity-'+id,title:'Hiring',snippet,indexDate:null,publishedAt:null,discoveredAt:'2026-12-01T00:00:00Z'});
test('search budgets and complete deep category coverage',()=>{
 assert.equal(makePlan({mode:'quick'}).length,2);
 assert.equal(makePlan({mode:'balanced'}).length,5);
 assert.equal(makePlan({mode:'deep'}).length,10);
 const all=makePlan({mode:'deep'}).map(x=>x.query).join(' ');
 for(const term of ['business analyst','product analyst','cybersecurity','DevOps','technical support','customer success'])assert.ok(all.includes(term),term);
 assert.ok(makePlan({category:'AI & machine learning',location:'Pune',type:'Internship'}).every(x=>x.query.startsWith('site:linkedin.com/posts/')&&x.query.includes('"Pune"')&&x.query.includes('internship')));
});
test('custom AI terms are bounded and user query is retained',()=>{
 const plan=makePlan({query:'business analyst',mode:'deep'},['systems analyst','IT business analyst']);
 assert.ok(plan[0].query.includes('business analyst'));
 assert.ok(plan.some(x=>x.query.includes('systems analyst')));
 assert.ok(plan.length<=LIMITS.deep);
 assert.equal(normalizeFilters({mode:'unlimited',freshness:'bad'}).mode,'balanced');
});
test('merge exact duplicates, preserve source provenance and uncertainty',()=>{
 const first=p(123,'Hiring');const second=p(123,'We are hiring data analysts');
 const merged=mergeResults([{query:'a',items:[first,p(456)]},{query:'b',items:[second]}]);
 assert.equal(merged.items.length,2);assert.equal(merged.duplicates,1);
 const combined=merged.items.find(x=>x.id==='linkedin:123');
 assert.equal(combined.snippet,second.snippet);assert.deepEqual(combined.queries,['a','b']);assert.equal(combined.publishedAt,null);
});
test('quality flags are advisory and fee language is detected',()=>{
 assert.equal(quality({title:'Open to work',snippet:'Looking for a job'}).signal,'job-seeker signal');
 assert.equal(quality({title:'Hiring now',snippet:'Registration fee required'}).risk.length,1);
 assert.equal(quality({title:'Discussion',snippet:'A technical article'}).signal,'unclear');
});
test('bounded concurrency, partial failures, cache reuse and expiry',async()=>{
 let calls=0,active=0,peak=0,clock=1000;
 const run=createDiscovery({now:()=>clock,ttl:100,search:async(query)=>{
  calls++;active++;peak=Math.max(peak,active);
  await new Promise(r=>setTimeout(r,4));active--;
  if(query.includes('DevOps'))throw new Error('provider quota');
  return {items:[p(123)]};
 }});
 const a=await run({mode:'quick'});assert.equal(a.completed,1);assert.equal(a.failures.length,1);assert.equal(a.items.length,1);assert.ok(peak<=2);
 const b=await run({mode:'quick'});assert.equal(b.cacheHits,1);assert.equal(calls,3);
 clock+=101;await run({mode:'quick'});assert.equal(calls,5);
});
test('AI planner failure gracefully falls back to deterministic queries',async()=>{
 const run=createDiscovery({search:async()=>({items:[]}),planner:async()=>{throw new Error('no key')}});
 const result=await run({query:'AI engineer',aiPlan:true});assert.equal(result.plannerStatus,'rules (AI unavailable)');assert.ok(result.completed>0);
});
test('bulk AI validates inputs, limits volume and preserves per-post failure',async()=>{
 const analyze=async({id})=>{if(id==='linkedin:456')throw new Error('AI quota');return {classification:'hiring'}};
 const result=await analyzeBulk({posts:[p(123),p(456)]},analyze);assert.equal(result.completed,1);assert.ok(result.items[1].error);
 await assert.rejects(analyzeBulk({posts:Array.from({length:6},(_,i)=>p(i))},analyze),/between 1 and 5/);
 await assert.rejects(analyzeBulk({posts:[p(123),p(123)]},analyze),/unique/);
 await assert.rejects(analyzeBulk({posts:[{url:'https://linkedin.com/jobs/view/123',title:'Hiring'}]},analyze),/valid LinkedIn/);
});
