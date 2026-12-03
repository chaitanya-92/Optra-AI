import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanIndexedExcerpt,normalizeResults} from '../shared/domain.js';
test('hide LinkedIn guest page noise without guessing the post text',()=>{
 const noisy='Sign inJoin now Bangla Czech Danish Dutch Greek English Spanish Persian Finnish French Hindi Hungarian Indonesian Italian Hebrew Japanese Korean Marathi Agree & Join LinkedIn By clicking Continue to join';
 assert.equal(cleanIndexedExcerpt(noisy),'');
 const r=normalizeResults([{url:'https://linkedin.com/posts/example-activity-123',title:'Hiring AI engineer | LinkedIn',description:noisy}]);
 assert.equal(r.length,1);assert.equal(r[0].title,'Hiring AI engineer');assert.equal(r[0].snippet,'');assert.equal(r[0].excerptStatus,'unavailable');
});
test('preserve real excerpts with useful text',()=>{
 assert.equal(cleanIndexedExcerpt('Hiring a French-speaking Java engineer in Pune. Apply now.'),'Hiring a French-speaking Java engineer in Pune. Apply now.');
});
