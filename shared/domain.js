export const categories = [
['All technology','software engineer OR AI engineer OR business analyst OR data analyst OR product analyst OR QA engineer'],
['Software engineering','software engineer OR frontend developer OR backend developer OR full stack developer OR mobile developer'],
['AI & machine learning','AI engineer OR machine learning OR generative AI OR RAG OR LLM'],
['Business & consulting','business analyst OR IT consultant OR technical consultant OR functional consultant'],
['Product & project','product analyst OR product management OR project coordinator OR PMO'],
['Data & analytics','data analyst OR data engineer OR business intelligence OR data scientist'],
['Cloud & DevOps','cloud engineer OR DevOps OR SRE OR network engineer'],
['Cybersecurity','security analyst OR SOC analyst OR cybersecurity'],
['QA & automation','QA engineer OR software tester OR SDET OR automation testing'],
['IT & implementation','technical support OR application support OR implementation engineer OR ServiceNow OR SAP'],
['Tech business','customer success OR solutions engineer OR presales OR business operations']
];
export const statuses=['Saved','Applied','Screening','Interview','Offer','Closed'];
export function canonicalPost(value){
 try {
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!(/^(?:[a-z0-9-]+\.)?linkedin\.com$/i.test(u.hostname))) return null;
  if(!/^\/(?:posts\/[^/]+|feed\/update\/urn:li:(?:activity|ugcPost|share):\d+)\/?$/i.test(u.pathname)) return null;
  const path=u.pathname.replace(/\/$/,'');
  return 'https://www.linkedin.com'+path;
 }catch{return null;}
}
export function postKey(url){
 const canonical=canonicalPost(url); if(!canonical)return null;
 const id=canonical.match(/(?:activity[-:]|ugcPost:|share:)(\d+)/i);
 return id?('linkedin:'+id[1]):canonical;
}
export function cleanText(value,max=1600){return typeof value==='string'?value.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,max):'';}
export function buildQuery({category='All technology',query='',location='India',level='Early career',type='Any type'}={}){
 const roles=categories.find(x=>x[0]===category)?.[1]||categories[0][1];
 const custom=cleanText(query,180);
 const locationText=cleanText(location,60).replace(/["\\]/g,'');
 const senior=level==='Early career'?'(fresher OR junior OR graduate OR intern OR associate)':level==='Experienced'?'(engineer OR manager OR lead)':'';
 const employment=type==='Internship'?'internship':type==='Full-time'?'("full time" OR "full-time" OR hiring)':'';
 return ['site:linkedin.com/posts/','(hiring OR referral OR opening OR vacancy)',custom||'('+roles+')',locationText&&'"'+locationText+'"',senior,employment].filter(Boolean).join(' ').slice(0,550);
}
// Indexed guest pages may contain language menus or sign-in/legal chrome instead of the post.
// Do not manufacture a summary from that chrome or infer any requirements from it.
export function cleanIndexedExcerpt(value){
 const text=cleanText(value,8000);
 const languages=(text.match(/\b(?:Bangla|Czech|Danish|Dutch|Greek|English|Spanish|Persian|Finnish|French|Hindi|Hungarian|Indonesian|Italian|Hebrew|Japanese|Korean|Marathi|Norwegian|Polish|Portuguese|Romanian|Swedish|Thai|Turkish|Ukrainian|Vietnamese)\b/gi)||[]).length;
 const guest=/sign\s*in\s*join\s*now|agree\s*&\s*join\s*linkedin|by clicking continue to join|join linkedin to see/i;
 const legal=/user agreement|privacy policy|cookie policy/i;
 if((guest.test(text)&&(languages>=4||legal.test(text)))||languages>=12)return '';
 return text.replace(/\s*(?:\| LinkedIn|See more|Show more)\s*$/i,'').trim().slice(0,1600);
}
export function normalizeResults(items=[]){
 const seen=new Set(), result=[];
 for(const x of items){
  const url=canonicalPost(x.url), id=postKey(url);
  if(!url||seen.has(id))continue;
  const title=cleanText(x.title,240).replace(/\s*\|\s*LinkedIn\s*$/i,''), snippet=cleanIndexedExcerpt(x.description);
  if(!title&&!snippet)continue;
  seen.add(id);
  result.push({id,url,title:title||'LinkedIn hiring post',snippet,excerptStatus:snippet?'available':'unavailable',source:'LinkedIn',discoveredAt:new Date().toISOString(),publishedAt:null,indexDate:typeof x.page_age==='string'&&Number.isFinite(Date.parse(x.page_age))?x.page_age:null,origin:'search',verified:false});
 }
 return result;
}
export function evidenceFields(raw,evidence){
 const fields={};
 for(const key of ['role','company','location','employment','experience','education','salary','application','recruiter','contact','deadline','batch']){
  const v=raw?.[key];
  fields[key]=typeof v==='string'&&v.trim()&&evidence.toLowerCase().includes(v.trim().toLowerCase())?v.trim().slice(0,240):null;
 }
 return fields;
}
