export const STUDIO_TIMING=Object.freeze({press:90,hover:140,reveal:180,feedback:180,menu:150,dialog:200,progress:220});
export function studioMotionPolicy(intensity=70,reduced=false){
 const numeric=Number(intensity),amount=Number.isFinite(numeric)?Math.max(0,Math.min(100,numeric)):70;
 const disabled=Boolean(reduced)||amount===0;
 const factor=disabled?0:.8+.2*amount/70;
 return {disabled,amount,duration:ms=>Math.round(ms*factor)/1000,css:Object.fromEntries(Object.entries(STUDIO_TIMING).map(([name,ms])=>['--studio-'+name,Math.round(ms*factor)+'ms']))};
}
