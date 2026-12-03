import test from 'node:test';
import assert from 'node:assert/strict';
import {searchConfig,searchWithProvider} from '../server/search-provider.js';
const url='https://www.linkedin.com/posts/hiring-activity-123456789';
test('select provider and never silently fall back',()=>{assert.equal(searchConfig({TAVILY_API_KEY:'x',SERPER_API_KEY:'y'}).id,'tavily');assert.equal(searchConfig({OPTRA_SEARCH_PROVIDER:'serper',TAVILY_API_KEY:'x'}).configured,false)});
test('Tavily uses basic search and normalizes only individual LinkedIn posts',async()=>{
 const result=await searchWithProvider('site:linkedin.com/posts/ hiring','pd',{TAVILY_API_KEY:'key'},async(u,o)=>{assert.equal(u,'https://api.tavily.com/search');const b=JSON.parse(o.body);assert.equal(b.search_depth,'basic');assert.equal(b.auto_parameters,false);assert.equal(b.time_range,'day');return {ok:true,json:async()=>({results:[{url,title:'Hiring',content:'Apply now'},{url:'https://linkedin.com/jobs/view/123',title:'Job'}]})}});
 assert.equal(result.items.length,1);assert.equal(result.provider,'Tavily');assert.equal(result.items[0].publishedAt,null);
});
test('Serper maps organic results and uses recent-search filter',async()=>{
 const r=await searchWithProvider('hiring','pw',{OPTRA_SEARCH_PROVIDER:'serper',SERPER_API_KEY:'key'},async(u,o)=>{assert.equal(u,'https://google.serper.dev/search');assert.equal(JSON.parse(o.body).tbs,'qdr:w');return {ok:true,json:async()=>({organic:[{link:url,title:'Hiring',snippet:'Apply now'}]})}});
 assert.equal(r.items.length,1);assert.equal(r.provider,'Serper');
});
