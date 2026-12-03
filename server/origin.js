const LOCAL_DEV_ORIGINS=new Set(['http://127.0.0.1:5173','http://localhost:5173']);
// The browser talks to Vite on 5173, while the proxy may forward a backend Host on 8787.
// Permit only those exact local frontend origins when the server is loopback-bound.
export function isAllowedOrigin(origin,host,env=process.env){
 if(origin===undefined||origin===null)return true;
 if(typeof origin!=='string'||!origin)return false;
 if(host&&(origin==='http://'+host||origin==='https://'+host))return true;
 const bind=env.HOST||'127.0.0.1';
 const local=env.OPTRA_PUBLIC_MODE!=='true'&&env.NODE_ENV!=='production'&&['127.0.0.1','localhost'].includes(bind);
 return local&&LOCAL_DEV_ORIGINS.has(origin);
}
