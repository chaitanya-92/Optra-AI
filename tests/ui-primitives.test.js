import test from 'node:test';
import assert from 'node:assert/strict';
import {placePopover} from '../src/lib/popoverPlacement.js';
import {studioMotionPolicy,STUDIO_TIMING} from '../src/components/motion/studioMotionPolicy.js';
test('popover stays within viewport and opens upward near bottom',()=>{
 const p=placePopover({width:180,left:740,right:920,top:570,bottom:606},{width:800,height:640});
 assert.equal(p.left,612);assert.ok(p.bottom>0);assert.equal(p.maxHeight,280);
});
test('popover fits narrow viewport',()=>{const p=placePopover({width:400,left:0,right:400,top:30,bottom:66},{width:320,height:640});assert.equal(p.width,304);assert.equal(p.left,8);assert.equal(p.top,72)});
test('motion preference respects reduced motion',()=>{assert.equal(studioMotionPolicy(70,true).disabled,true);assert.equal(studioMotionPolicy(0,false).duration(180),0);assert.equal(studioMotionPolicy(70,false).duration(STUDIO_TIMING.reveal),.18)});
