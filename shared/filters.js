import {categories} from './domain.js';
export const roleOptions=categories.map(([value])=>value);
export const levelOptions=['Any level','Early career','Experienced'];
export const typeOptions=['Any type','Internship','Full-time'];
// Accept older saved single values and current arrays. The first option is exclusive.
export function selection(value,options,fallback=options[0]){
 const items=[...new Set((Array.isArray(value)?value:[value]).filter(v=>options.includes(v)))];
 if(items.includes(options[0]))return [options[0]];
 return items.length?items:[fallback];
}
export function changeSelection(previous,next,options){
 const all=options[0],before=selection(previous,options);
 if(next.includes(all)&&!before.includes(all))return [all];
 const specific=next.filter(x=>x!==all);
 return selection(specific,options);
}
