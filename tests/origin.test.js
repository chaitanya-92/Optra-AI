import test from 'node:test';
import assert from 'node:assert/strict';
import {isAllowedOrigin} from '../server/origin.js';
test('local frontend through proxy with backend host is accepted',()=>{
 assert.equal(isAllowedOrigin('http://127.0.0.1:5173','127.0.0.1:8787',{}),true);
 assert.equal(isAllowedOrigin('http://localhost:5173','127.0.0.1:8787',{}),true);
});
test('same origin and non-browser requests are accepted',()=>{
 assert.equal(isAllowedOrigin('https://optra.example','optra.example',{OPTRA_PUBLIC_MODE:'true'}),true);
 assert.equal(isAllowedOrigin(undefined,'127.0.0.1:8787',{}),true);
});
test('unrelated origins, opaque origins and spoofed loopback origins are rejected',()=>{
 for(const origin of ['https://evil.example','null','http://localhost.evil.example:5173','http://127.0.0.1:9999','http://localhost:5173.evil.example',''])assert.equal(isAllowedOrigin(origin,'127.0.0.1:8787',{}),false);
});
test('local exception disabled in production or public bind',()=>{
 for(const env of [{OPTRA_PUBLIC_MODE:'true'},{NODE_ENV:'production'},{HOST:'0.0.0.0'}])assert.equal(isAllowedOrigin('http://127.0.0.1:5173','optra.example',env),false);
});
