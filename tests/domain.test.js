import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalPost,postKey,normalizeResults,evidenceFields,buildQuery,categories} from '../shared/domain.js';
import {discover,analyze} from '../server/providers.js';
const url='https://www.linkedin.com/posts/test_hiring-activity-123456789?utm_source=share';
test('accept individual posts, reject jobs, credentials and spoof domains',()=>{
 assert.equal(canonicalPost(url),'https://www.linkedin.com/posts/test_hiring-activity-123456789');
 for(const bad of ['https://linkedin.com.evil.test/posts/a','https://linkedin.com/jobs/view/123','http://linkedin.com/posts/a','https://user@linkedin.com/posts/a','https://linkedin.com/in/user','https://linkedin.com/feed/update/'])assert.equal(canonicalPost(bad),null);
 assert.equal(postKey(url),postKey('https://linkedin.com/feed/update/urn:li:activity:123456789'));
});
test('deduplicate and do not infer publication date',()=>{const items=normalizeResults([{url,title:'Hiring',page_age:'2026-12-01'},{url:'https://linkedin.com/feed/update/urn:li:activity:123456789',title:'Same'},{url:'https://example.org',title:'Other'}]);assert.equal(items.length,1);assert.equal(items[0].publishedAt,null);assert.equal(items[0].verified,false)});
test('fields require exact evidence',()=>{const f=evidenceFields({salary:'₹50k',role:'AI Engineer',company:'Unknown Co'},'Hiring AI Engineer');assert.equal(f.role,'AI Engineer');assert.equal(f.salary,null);assert.equal(f.company,null)});
test('all categories produce scoped queries',()=>{for(const [category] of categories)assert.match(buildQuery({category}),/site:linkedin\.com\/posts\//);assert.match(buildQuery({category:'Business & consulting'}),/business analyst/)});
test('search provider adapter with fixture',async()=>{const result=await discover({freshness:'pd'},'test-key',async(u,opts)=>{assert.equal(u.searchParams.get('freshness'),'pd');assert.equal(opts.headers['X-Subscription-Token'],'test-key');return {ok:true,json:async()=>({web:{results:[{url,title:'Hiring engineer',description:'Apply now'}]}})}});assert.equal(result.items.length,1)});
test('AI adapter discards unsupported claims',async()=>{const result=await analyze({title:'Hiring AI Engineer',snippet:'Pune',profile:'BCA'},'key',async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({role:'AI Engineer',location:'Pune',salary:'100k',classification:'hiring',missing:['Degree']})}}]})}));assert.equal(result.fields.salary,null);assert.equal(result.fields.location,'Pune');assert.equal(result.classification,'hiring')});
