import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import {Radar,LogIn,RefreshCw} from 'lucide-react';
const CloudContext=createContext({client:null,user:null,values:{},config:{}});
let accessToken=null;
export function authHeader(){return accessToken?{Authorization:'Bearer '+accessToken}:{}}
export function useCloud(){return useContext(CloudContext)}
const keys={'optra.saved.v1':'saved','optra.profile.v1':'profile','optra.discovery.history.v2':'history','optra.dark.v1':'appearance','optra.motion.v1':'appearance'};
const appearanceKeys={'optra.dark.v1':'dark','optra.motion.v1':'motion'};
export function useWorkspaceValue(key,initial){
 const cloud=useCloud(),remoteKey=keys[key],subkey=appearanceKeys[key];
 const [value,setValue]=useState(()=>{
  if(cloud.user&&remoteKey){const v=cloud.values[remoteKey];return (subkey?v?.[subkey]:v)??initial}
  try{return JSON.parse(localStorage.getItem(key))??initial}catch{return initial}
 });
 const last=useRef(JSON.stringify(value));
 useEffect(()=>{
  if(cloud.user&&remoteKey){
   const serialized=JSON.stringify(value);
   if(serialized!==last.current){last.current=serialized;cloud.save(remoteKey,value,subkey)}
  }else if(!cloud.user){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
 },[value,cloud.user,remoteKey,subkey,key,cloud.save]);
 return [value,setValue];
}
export function CloudGate({children}){
 const [state,setState]=useState({loading:true}),[session,setSession]=useState(null),[values,setValues]=useState(null),[message,setMessage]=useState(''),[sync,setSync]=useState(''),[retry,setRetry]=useState(0);
 const queue=useRef(Promise.resolve()),latest=useRef({}),pending=useRef(0),identity=useRef(null);
 useEffect(()=>{
  let alive=true,subscription;
  (async()=>{
   try{
    const response=await fetch('/api/cloud/config');if(!response.ok)throw Error('Cloud configuration unavailable');
    const config=await response.json();if(!alive)return;
    if(!config.cloudConfigured){accessToken=null;setSession(null);setState({loading:false,config});return}
    const client=createClient(config.url,config.publishableKey,{auth:{flowType:'pkce'}});
    subscription=client.auth.onAuthStateChange((_event,next)=>{if(!alive)return;accessToken=next?.access_token||null;setSession(next)}).data.subscription;
    const {data,error}=await client.auth.getSession();if(error)throw error;
    if(!alive)return;accessToken=data.session?.access_token||null;setSession(data.session);setState({loading:false,config,client});
   }catch(e){if(alive)setState({loading:false,error:e.message})}
  })();
  return()=>{alive=false;subscription?.unsubscribe()};
 },[retry]);
 const uid=session?.user?.id;
 useEffect(()=>{
  setValues(null);setSync('');identity.current=uid||null;
  if(!state.client||!uid)return;
  let alive=true;
  state.client.from('optra_workspace').select('key,value').eq('user_id',uid).then(({data,error})=>{
   if(!alive)return;
   if(error){setMessage('Workspace could not load: '+error.message);return}
   const next=Object.fromEntries(data.map(x=>[x.key,x.value]));latest.current=next;setValues(next);setMessage('');
  });
  return()=>{alive=false};
 },[state.client,uid]);
 function save(key,value,subkey){
  const client=state.client,userId=uid;
  if(!client||!userId)return;
  const payload=subkey?{...latest.current[key],[subkey]:value}:value;latest.current={...latest.current,[key]:payload};
  pending.current++;setSync('Saving…');
  queue.current=queue.current.catch(()=>{}).then(async()=>{
   if(identity.current!==userId)return;
   const {error}=await client.from('optra_workspace').upsert({user_id:userId,key,value:payload,updated_at:new Date().toISOString()},{onConflict:'user_id,key'});
   if(error)throw error;
  }).then(()=>{if(identity.current===userId)setSync('Saved to cloud')},e=>{if(identity.current===userId)setSync('Sync failed: '+e.message)}).finally(()=>{pending.current--});
 }
 async function signOut(){await queue.current.catch(()=>{});const {error}=await state.client.auth.signOut();if(error)setSync(error.message)}
 async function signIn(){setMessage('');const {error}=await state.client.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin}});if(error)setMessage(error.message)}
 if(state.loading)return <div className="auth-screen"><Radar size={40}/><h1>Opening Optra AI</h1></div>;
 if(state.error)return <div className="auth-screen"><h1>Unable to connect</h1><p>{state.error}</p><button className="primary" onClick={()=>setRetry(x=>x+1)}><RefreshCw size={16}/> Retry</button></div>;
 if(state.client&&!session)return <div className="optra-landing"><header><span className="landing-brand"><Radar size={26}/> optraAI</span><button className="primary" onClick={signIn}>Sign in <LogIn size={16}/></button></header><main><div className="landing-hero"><span className="eyebrow">AI OPPORTUNITY INTELLIGENCE</span><h1>Discover opportunities.<br/>Move with intent.</h1><p>Find original hiring announcements, understand their requirements and manage your career journey in one focused workspace.</p><button className="primary" onClick={signIn}><LogIn size={17}/> Continue with Google</button><small>Publicly indexed posts and company career boards. Coverage and eligibility are not guaranteed.</small>{message&&<p role="alert">{message}</p>}</div><div className="landing-features">{[['Discover','Search across ten technology categories with source links.'],['Understand','Extract stated requirements and compare skill mentions.'],['Track','Save opportunities, track applications and prepare outreach.'],['Scout','Configure scheduled discovery when the worker is enabled.']].map(([title,body])=><article key={title}><h2>{title}</h2><p>{body}</p></article>)}</div></main></div>;
 if(state.client&&(!values||identity.current!==uid))return <div className="auth-screen"><h1>Loading your workspace</h1>{message&&<><p role="alert">{message}</p><button className="secondary" onClick={()=>setRetry(x=>x+1)}>Retry connection</button></>}<button className="secondary" onClick={signOut}>Sign out</button></div>;
 return <CloudContext.Provider value={{client:state.client,user:session?.user||null,config:state.config,values:values||{},save,sync,signOut}}><React.Fragment key={uid||'local'}>{children}</React.Fragment></CloudContext.Provider>;
}
