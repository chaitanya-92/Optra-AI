import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { lockOverlayScroll } from '../lib/overlayScrollLock.js';
import { placePopover } from '../lib/popoverPlacement.js';

let activePopover = null;
export function isOwnedPopoverTarget(owner, target) {
  const popup = typeof Element !== 'undefined' && target instanceof Element ? target.closest('[data-muni-popover-owner]') : null;
  return Boolean(popup && owner?.contains(document.getElementById(popup.dataset.muniPopoverOwner)));
}
export default function useAnchoredPopover({ disabled = false, preferAbove = false, align = 'start', minWidth = 0, maxHeight = 280 } = {}) {
  const id = useId();
  const triggerRef = useRef(null), popupRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState(null);
  const close = useCallback((restore = false) => {
    setOpen(false);
    if (restore) triggerRef.current?.focus({ preventScroll: true });
  }, []);
  const show = useCallback(() => {
    if (disabled) return;
    activePopover?.();
    activePopover = close;
    setOpen(true);
  }, [disabled, close]);
  useEffect(() => { if (disabled) close(); }, [disabled, close]);
  useLayoutEffect(() => {
    if (!open) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect || !rect.width || rect.bottom <= 0 || rect.top >= window.innerHeight) { close(); return; }
      setPlacement(placePopover(rect, { width: window.innerWidth, height: window.innerHeight }, { minWidth, maxHeight, preferAbove, align }));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => { if (frame) cancelAnimationFrame(frame); window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule, true); };
  }, [open, close, minWidth, maxHeight, preferAbove, align]);
  useEffect(() => {
    if (!open) return;
    const unlock = lockOverlayScroll();
    const outside = e => { if (!triggerRef.current?.contains(e.target) && !popupRef.current?.contains(e.target)) close(); };
    const escape = e => { if (e.key === 'Escape' && activePopover === close) { e.preventDefault(); e.stopImmediatePropagation(); close(true); } };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      unlock();
      if (activePopover === close) activePopover = null;
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open, close]);
  const theme = triggerRef.current?.closest('[data-theme]')?.getAttribute('data-theme') || (typeof document !== 'undefined' ? document.documentElement.getAttribute('data-theme') : null) || 'munnicato';
  const portalHost = triggerRef.current?.closest('.muni-modal-layer') || (typeof document !== 'undefined' ? document.body : null);
  return { id, open: open && !disabled, show, close, triggerRef, popupRef, placement, theme, portalHost };
}
