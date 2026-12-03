import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LayoutGroup, motion } from 'motion/react';
import { SlidingIndicator, MovingHoverSurface, useMovingHoverTarget } from '../motion/PremiumMotion.jsx';
import { Check, ChevronDown } from 'lucide-react';
import {useStudioMotion} from '../motion/StudioMotionPolicy.jsx';
import useAnchoredPopover from '../../hooks/useAnchoredPopover.js';
import '../../styles/shared-controls.css';

export default function SelectControl({ label, value, options = [], onChange, disabled = false, className = '', upward = false, placeholder = 'Select an option', size = 'normal', multiple = false }) {
  const { id, open, show, close, triggerRef, popupRef, placement, theme, portalHost } = useAnchoredPopover({ disabled: disabled || !options.length, preferAbove: upward });
  const policy=useStudioMotion();
  const values = multiple && Array.isArray(value) ? value : [];
  const isSelected = option => multiple ? values.includes(option.value) : option.value === value;
  const selected = options.findIndex(isSelected);
  const [active, setActive] = useState(-1);
  const hoverTarget=useMovingHoverTarget(popupRef,JSON.stringify([open,Boolean(placement),active,value,options.map(o=>o.value)]));
  const search = useRef({ text: '', time: 0 });
  const enabled = options.map((o,i) => o.disabled ? -1 : i).filter(i => i >= 0);
  const listId = id + '-options';
  function start(last = false) { setActive(enabled.includes(selected) ? selected : (last ? enabled.at(-1) : enabled[0]) ?? -1); show(); }
  function choose(index) {
    const option = options[index];
    if (!option || option.disabled) return;
    if (multiple) { onChange(isSelected(option) ? values.filter(v=>v!==option.value) : [...values,option.value]); return; }
    close(true);
    if (option.value !== value) onChange(option.value);
  }
  useEffect(() => {
    if (!open || active < 0) return;
    const list = popupRef.current, row = list?.querySelector('[data-option-index="'+active+'"]');
    if (row && (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)) {
      list.scrollTop = row.offsetTop < list.scrollTop ? row.offsetTop : row.offsetTop + row.offsetHeight - list.clientHeight;
    }
  }, [active, open, placement, popupRef]);
  function keyDown(e) {
    if (e.key === 'Tab') { close(); return; }
    if (!open && ['ArrowDown','ArrowUp','Enter',' '].includes(e.key)) { e.preventDefault(); start(e.key === 'ArrowUp'); return; }
    if (!open) return;
    if (['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'Enter' || e.key === ' ') choose(active);
      else if (e.key === 'Home') setActive(enabled[0] ?? -1);
      else if (e.key === 'End') setActive(enabled.at(-1) ?? -1);
      else if (enabled.length) setActive(enabled[(enabled.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length]);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now();
      search.current.text = (now - search.current.time > 600 ? '' : search.current.text) + e.key.toLowerCase();
      search.current.time = now;
      const found = enabled.find(i => String(options[i].label).toLowerCase().startsWith(search.current.text));
      if (found !== undefined) setActive(found);
    }
  }
  return <div className={'muni-select ' + className} data-size={size}>
    <button id={id} ref={triggerRef} type="button" role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 ? listId+'-'+active : undefined} disabled={disabled || !options.length} className="muni-select-trigger" onClick={() => open ? close() : start()} onKeyDown={keyDown} onBlur={e => { if (e.relatedTarget && !popupRef.current?.contains(e.relatedTarget)) close(); }}>
      <span title={multiple?options.filter(isSelected).map(o=>o.label).join(', '):undefined}>{multiple ? (values.length>1 ? options.find(isSelected)?.label+' +'+(values.length-1) : options.find(isSelected)?.label??placeholder) : (options[selected]?.label ?? placeholder)}</span><ChevronDown size={15} aria-hidden="true" className={open?'is-open':''}/>
    </button>
    {open && placement && createPortal(<LayoutGroup id={id+'-option-motion'}><motion.div layoutRoot layoutScroll ref={popupRef} id={listId} role="listbox" aria-multiselectable={multiple||undefined} aria-label={label} data-theme={theme} data-muni-popover-owner={id} data-studio-motion={policy.disabled?'off':'on'} className="muni-popover muni-select-list" onPointerLeave={e=>{if(e.pointerType!=='touch')setActive(selected)}} style={{...placement,...policy.css}}>
      {options.map((option,i)=><div key={String(option.value)} id={listId+'-'+i} role="option" aria-selected={isSelected(option)} aria-disabled={option.disabled || undefined} data-option-index={i} data-active={i===active} data-motion-hover={i===active&&!option.disabled&&!isSelected(option)} className={"muni-popover-option"+(multiple?" muni-multi-option":"")+(multiple&&isSelected(option)?" is-multi-selected":"")} onPointerDown={e=>{if(e.pointerType!=='touch')e.preventDefault();}} onPointerEnter={e=>{if(e.pointerType!=='touch'&&!option.disabled)setActive(i);}} onClick={()=>choose(i)}><SlidingIndicator active={!multiple&&i===selected} hovered={false} rounded={false} radius={7}/><span className="muni-option-content">{multiple&&<span className="muni-multi-check" aria-hidden="true">{isSelected(option)&&<Check size={12}/>}</span>}<span className="muni-option-label">{option.label}</span>{!multiple&&isSelected(option)&&<Check size={15} aria-hidden="true"/>}</span></div>)}
      <MovingHoverSurface target={hoverTarget} className="muni-dropdown-moving-hover"/>
    </motion.div></LayoutGroup>,portalHost)}
  </div>;
}
