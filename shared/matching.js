// Deterministic compatibility hints; no hiring probability or guessed mandatory requirements.
const fold=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}+#.]+/gu,' ').trim();
const skills=['react','node.js','javascript','typescript','python','java','sql','postgresql','mongodb','aws','azure','docker','kubernetes','excel','power bi','tableau','rag','llm','langchain','machine learning','rest api','jira','agile','selenium','servicenow','sap','linux','git','figma','business analysis','project management'];
function includes(text,term){return (' '+fold(text)+' ').includes(' '+fold(term)+' ')}
export function matchEvidence(profile,post,analysis){
 const text=[post?.title,post?.snippet].filter(Boolean).join(' '), required=skills.filter(s=>includes(text,s));
 const matched=required.filter(s=>includes(profile,s)),missing=required.filter(s=>!includes(profile,s));
 const degree=analysis?.fields?.education||null,experience=analysis?.fields?.experience||null;
 return {matched,missing,required,degree,experience,score:required.length&&String(profile||'').trim()?Math.round(matched.length/required.length*100):null,notice:'Skill overlap only; missing mentions are not proof of a skills gap. Degree, experience and eligibility require manual verification.'};
}
