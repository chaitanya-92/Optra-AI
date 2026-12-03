import test from 'node:test';
import assert from 'node:assert/strict';
import {companyJobs,careerAdvice} from '../server/career.js';
import {matchEvidence} from '../shared/matching.js';
test('company boards restrict provider, slug and source hosts',async()=>{
 await assert.rejects(companyJobs({provider:'lever',board:'https://example.org'}),/valid public board/);
 const result=await companyJobs({provider:'lever',board:'example',query:'engineer'},async url=>{
 assert.ok(url.startsWith('https://api.lever.co/v0/postings/example?'));
 return {ok:true,json:async()=>[{id:'1',text:'Software Engineer',hostedUrl:'https://jobs.lever.co/example/1',categories:{location:'India'}},{id:'2',text:'Software Engineer',hostedUrl:'https://evil.example/a'}]}});
 assert.equal(result.items.length,1);assert.equal(result.items[0].publishedAt,null);
});
test('profile matching uses known skill mentions only',()=>{const m=matchEvidence('React and SQL',{title:'Developer',snippet:'React, Python and SQL'});assert.equal(m.score,67);assert.deepEqual(m.missing,['python']);assert.equal(matchEvidence('',{title:'Python'}).score,null)});
test('career advice validates mode and uses explicit input',async()=>{
 await assert.rejects(careerAdvice({mode:'unknown'},'key'),/supported/);
 const r=await careerAdvice({mode:'resume',resume:'React project'},'key',async(_url,opts)=>{assert.ok(opts.body.includes('React project'));return {ok:true,json:async()=>({choices:[{message:{content:'Describe the project.'}}]})}});
 assert.equal(r.answer,'Describe the project.');
});
