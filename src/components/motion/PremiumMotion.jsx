import React, { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';

import {useStudioMotion} from './StudioMotionPolicy.jsx';

/** Munnicato's shared visual response — deliberately brief and low-bounce. */
export const PREMIUM_SPRING = { type: 'spring', stiffness: 420, damping: 36, mass: 0.8 };
export const CONTENT_EASE = { duration: 0.22, ease: [0.2, 0.75, 0.25, 1] };

/**
 * Place inside an interactive item. Independent "selected" and "hover"
 * layout IDs let the hover surface travel without changing selection.
 * The enclosing LayoutGroup MUST have a distinct id for each independent group.
 */
export function SlidingIndicator({
  active = false,
  hovered = false,
  className = '',
  rounded = true,
  radius,
  layoutKey = '',
}) {
  const reduce = useStudioMotion().disabled;
  return (
    <>
      {hovered && !active && (
        <motion.span
          aria-hidden="true"
          className={'motion-pill-indicator motion-pill-hover ' + className}
          layoutId={reduce?undefined:layoutKey + "hover"}
          initial={false}
          transition={reduce ? { duration: 0 } : PREMIUM_SPRING}
          style={{ borderRadius: radius ?? (rounded ? 999 : 10) }}
        />
      )}
      {active && (
        <motion.span
          aria-hidden="true"
          className={'motion-pill-indicator motion-pill-active ' + className}
          layoutId={reduce?undefined:layoutKey + "selection"}
          initial={false}
          transition={reduce ? { duration: 0 } : PREMIUM_SPRING}
          style={{ borderRadius: radius ?? (rounded ? 999 : 10) }}
        />
      )}
    </>
  );
}

/** A single persistent hover surface for scrollable, hierarchical navigation.
 * Coordinates are supplied by the owning list; selection stays independent.
 * Keeping this node mounted lets the shared spring travel across gaps and
 * selected rows instead of restarting its layout animation on each hover.
 */
export function MovingHoverSurface({target,className=''}) {
  const reduce=useStudioMotion().disabled;
  const position=target;
  return <motion.span aria-hidden="true" className={'motion-pill-indicator motion-pill-hover '+className}
    initial={false}
    animate={{x:position?.x||0,y:position?.y||0,width:position?.width||0,height:position?.height||0,opacity:target?.visible?1:0}}
    transition={reduce?{duration:0}:{...PREMIUM_SPRING,opacity:{duration:0.12}}}
    style={{borderRadius:9,pointerEvents:'none'}}/>;
}

/** Persistent hover geometry shared by tabs and portalled dropdowns.
 * The animated surface is positioned in the scroll container's coordinates. */
export function useMovingHoverTarget(ref, revision) {
 const [target,setTarget]=useState(null);
 const measure=useCallback(()=>{
  const root=ref.current,row=root?.querySelector('[data-motion-hover="true"]');
  if(!root||!row){setTarget(old=>old?.visible?{...old,visible:false}:old);return;}
  const a=root.getBoundingClientRect(),b=row.getBoundingClientRect();
  const next={x:b.left-a.left-root.clientLeft+root.scrollLeft,y:b.top-a.top-root.clientTop+root.scrollTop,width:b.width,height:b.height,visible:true};
  setTarget(old=>old&&Object.keys(next).every(key=>old[key]===next[key])?old:next);
 },[ref]);
 useLayoutEffect(()=>{measure();},[measure,revision]);
 useLayoutEffect(()=>{
  const root=ref.current;if(!root)return;
  root.addEventListener('scroll',measure,{passive:true});
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(root);
  return()=>{root.removeEventListener('scroll',measure);observer?.disconnect();};
 },[measure,revision,ref]);
 return target;
}

/**
 * Accessible, controlled pill nav. Pass href/route actions through onChange;
 * it doesn't own URL state or mutate selection independently of the parent.
 */
export function AnimatedNavGroup({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
  itemClassName = '',
  role = 'navigation',
  selectionMode = 'current',
  rounded = true,
  namespace,
  activeClassName = '',
  scroll = false,
  heading,
}) {
  const instance = useId();
  const [hovered, setHovered] = useState(null);
  // Focus is indicated by the focus-visible outline, never a persistent hover fill.
  const groupRef=useRef(null);
  useLayoutEffect(()=>setHovered(null),[value]);
  const hoverTarget=useMovingHoverTarget(groupRef,JSON.stringify([hovered,value,items.map(item=>item.value)]));
  const Tag = role === 'navigation' ? motion.nav : motion.div;
  return (
    <LayoutGroup id={(namespace || 'navgroup') + '-' + instance}>
      <Tag
        ref={groupRef}
        layoutScroll={scroll}
        className={'motion-pill-group muni-moving-tab-group ' + className}
        aria-label={ariaLabel}
        role={role === 'navigation' ? undefined : role}
        onPointerLeave={() => setHovered(null)}
        onPointerCancel={() => setHovered(null)}
        onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setHovered(null);}}
        onKeyDown={event=>{
          if(role!=='tablist'||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
          const tabs=[...groupRef.current.querySelectorAll('[role="tab"]:not(:disabled)')];
          const index=tabs.indexOf(event.target);if(index<0||!tabs.length)return;
          event.preventDefault();
          const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
          tabs[next]?.focus();
        }}
      >
        <MovingHoverSurface target={hoverTarget} className="muni-tab-moving-hover"/>
        {heading}
        {items.map(({ value: key, label, icon: Icon, disabled = false }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              className={'motion-pill-item ' + itemClassName + (selected ? ' is-current ' + activeClassName : '')}
              disabled={disabled}
              data-motion-hover={hovered===key&&!disabled&&!selected}
              aria-current={selectionMode === 'current' && selected ? 'page' : undefined}
              role={role === 'tablist' ? 'tab' : undefined}
              tabIndex={role==='tablist'?(selected||(!items.some(item=>item.value===value&&!item.disabled)&&items.find(item=>!item.disabled)?.value===key)?0:-1):undefined}
              aria-selected={role === 'tablist' ? selected : undefined}
              aria-pressed={
                role !== 'tablist' && selectionMode === 'pressed' ? selected : undefined
              }
              onPointerEnter={(event) => {
                if (!disabled && event.pointerType !== 'touch') setHovered(key);
              }}
              onClick={() => {setHovered(null);onChange(key);}}
            >
              <SlidingIndicator active={selected} hovered={false} rounded={rounded} radius={role !== 'navigation' ? 7 : undefined} />
              <span className="motion-pill-content">
                {Icon && <Icon size={15} strokeWidth={1.8} aria-hidden="true" />}
                {label}
              </span>
            </button>
          );
        })}
      </Tag>
    </LayoutGroup>
  );
}

export function AnimatedTabs(props) {
  return <AnimatedNavGroup {...props} role="tablist" selectionMode="pressed" />;
}

export function AnimatedSegmentedControl(props) {
  return <AnimatedNavGroup {...props} className={["muni-segmented", props.className].filter(Boolean).join(" ")} role="group" selectionMode="pressed" />;
}

/** A compact content transition. Avoid layout animation on entire long lists. */
export function MotionContent({ id, children, className = '' }) {
  const reduce = useStudioMotion().disabled;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={id}
        className={className}
        initial={reduce ? false : { opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 1 } : { opacity: 0, y: -5 }}
        transition={reduce ? { duration: 0 } : CONTENT_EASE}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/** Content-only motion tokens. Navigation primitives above retain their existing behavior. */
export const WORKSPACE_MOTION = Object.freeze({
  entrance: {duration: .18, distance: 4},
  selection: {duration: .18, distance: 0},
  navigation: {duration: .16, distance: 4},
  feedback: {duration: .14, distance: 0},
  overlay: {duration: .18, distance: 6},
  progress: {duration: .22, distance: 0},
  demonstration: {duration: .25, distance: 8},
  stagger: .035,
  ease: CONTENT_EASE.ease,
});
export function workspaceMotionProps({mode='entrance',intensity=70,reduced=false,disabled=false,direction=1}={}) {
 const token=WORKSPACE_MOTION[mode]||WORKSPACE_MOTION.entrance;
 const amount=Math.max(0,Math.min(1,Number(intensity)/100||0));
 if(reduced||disabled||amount===0)return {initial:false,animate:{opacity:1,y:0},transition:{duration:0}};
 return {initial:{opacity:.85,y:token.distance*amount*direction},animate:{opacity:1,y:0},transition:{duration:token.duration,ease:WORKSPACE_MOTION.ease}};
}
export function WorkspaceEntrance({children,intensity=70,disabled=false,mode='entrance',...props}){
 const reduced=useStudioMotion().disabled;
 return <motion.div {...props} {...workspaceMotionProps({mode,intensity,reduced,disabled})}>{children}</motion.div>;
}
export function WorkspaceProgress({value,max=100,label,intensity=70}){
 const policy=useStudioMotion(),reduced=policy.disabled;
 const ratio=max>0?Math.max(0,Math.min(1,value/max)):0;
 return <div className="muni-workspace-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max>0?max:100} aria-valuenow={Math.max(0,Math.min(max>0?max:100,value))}><motion.span initial={false} animate={{scaleX:ratio}} transition={{duration:reduced||!intensity?0:policy.duration(220),ease:WORKSPACE_MOTION.ease}}/></div>;
}
