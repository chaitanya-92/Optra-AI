export function placePopover(rect, viewport, { minWidth = 0, maxHeight = 280, preferAbove = false, align = 'start' } = {}) {
  const edge = 8, gap = 6;
  const width = Math.min(Math.max(rect.width, minWidth), Math.max(0, viewport.width - edge * 2));
  const below = Math.max(0, viewport.height - rect.bottom - gap - edge);
  const above = Math.max(0, rect.top - gap - edge);
  const upward = preferAbove ? above >= Math.min(maxHeight, below) : below < Math.min(maxHeight, 150) && above > below;
  const height = Math.min(maxHeight, upward ? above : below);
  const left = Math.max(edge, Math.min(align === 'end' ? rect.right - width : rect.left, viewport.width - width - edge));
  return { left, width, maxHeight: height, ...(upward ? { bottom: viewport.height - rect.top + gap } : { top: rect.bottom + gap }) };
}
