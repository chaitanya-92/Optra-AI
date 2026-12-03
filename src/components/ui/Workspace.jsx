import React,{useEffect,useRef} from 'react';
import {motion,AnimatePresence} from 'motion/react';
import {AlertCircle,X,LoaderCircle} from 'lucide-react';
import SelectControl from './SelectControl.jsx';
import {selection,changeSelection} from '../../../shared/filters.js';
import {useStudioMotion} from '../motion/StudioMotionPolicy.jsx';
import {workspaceMotionProps,CONTENT_EASE} from '../motion/PremiumMotion.jsx';
export function WorkspaceMain({page,children}){
 const policy=useStudioMotion();
 return <main key={page} className="workspace-page-frame" data-page={page} data-studio-motion={policy.disabled?'off':'on'} style={policy.css}><motion.div className="workspace-page" {...workspaceMotionProps({mode:'navigation',intensity:policy.amount,reduced:policy.disabled})}>{children}</motion.div></main>;
}
export function WorkspaceHeader({eyebrow,title,description,actions}){
 return <div className="page-head"><div className="section-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="workspace-toolbar">{actions}</div></div>;
}
export function Select({children,value,onChange,'aria-label':label,disabled}){
 const options=React.Children.toArray(children).map(child=>({value:String(child.props.value??child.props.children),label:String(child.props.children),disabled:child.props.disabled}));
 return <SelectControl label={label||'Application status'} value={String(value??'')} options={options} onChange={v=>onChange?.({target:{value:v}})} disabled={disabled}/>;
}
export function MultiSelect({value,options,onChange,label,disabled}){
 const values=selection(value,options);
 return <SelectControl label={label} value={values} multiple options={options.map(value=>({value,label:value}))} onChange={next=>onChange(changeSelection(values,next,options))} disabled={disabled} placeholder={options[0]}/>;
}
export function DetailContent({children,id}){
 const policy=useStudioMotion();
 return <motion.div key={id} className="details-scroll" {...workspaceMotionProps({mode:'selection',intensity:policy.amount,reduced:policy.disabled})}>{children}</motion.div>;
}
export function Feedback({error,notice,onDismiss}){
 const policy=useStudioMotion();
 const props=workspaceMotionProps({mode:'feedback',intensity:policy.amount,reduced:policy.disabled});
 return <AnimatePresence initial={false}>{error&&<motion.div key="error" className="alert" role="alert" {...props} exit={{opacity:0}}><AlertCircle size={17}/>{error}<button className="icon-btn" aria-label="Dismiss error" onClick={onDismiss}><X size={16}/></button></motion.div>}{notice&&<motion.div key="notice" className="notice" role="status" {...props} exit={{opacity:0}}>{notice}</motion.div>}</AnimatePresence>;
}
export function Loading({label}){return <div className="loading-state" role="status"><LoaderCircle size={19} className="loading-icon"/><span>{label}</span><div className="loading-track" aria-hidden="true"><i/></div></div>}
export function MobileNavBackdrop({open,onClose}){
 const policy=useStudioMotion(),closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{if(!open)return;const close=e=>{if(e.key==='Escape')closeRef.current()};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[open]);
 return <AnimatePresence>{open&&<motion.button key="mobile-backdrop" type="button" className="mobile-backdrop" aria-label="Close navigation" initial={policy.disabled?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:policy.disabled?0:.18}} onClick={onClose}/>}</AnimatePresence>;
}
export function ImportDialog({children,onClose,onSubmit}){
 const ref=useRef(null),closeRef=useRef(onClose),policy=useStudioMotion();closeRef.current=onClose;
 useEffect(()=>{
  const previous=document.activeElement,form=ref.current,workspace=document.querySelector('.workspace'),sidebar=document.querySelector('.sidebar');
  workspace?.setAttribute('inert','');sidebar?.setAttribute('inert','');form?.querySelector('input')?.focus();
  function key(e){if(e.key==='Escape'){e.preventDefault();closeRef.current()}if(e.key==='Tab'){const list=[...form.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),[tabindex="0"]')];if(!list.length)return;const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
  document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('keydown',key);workspace?.removeAttribute('inert');sidebar?.removeAttribute('inert');if(previous?.isConnected)previous.focus({preventScroll:true})};
 },[]);
 const t={duration:policy.disabled?0:.18,ease:CONTENT_EASE.ease};
 return <motion.div className="overlay muni-modal-layer" initial={policy.disabled?false:{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={t} onPointerDown={e=>{if(e.target===e.currentTarget)onClose()}}><motion.form ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby="import-title" onSubmit={onSubmit} initial={policy.disabled?false:{y:6,opacity:.85}} animate={{y:0,opacity:1}} exit={{y:4,opacity:0}} transition={t}>{children}</motion.form></motion.div>
}
