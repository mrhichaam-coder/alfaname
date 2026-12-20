import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, HelpCircle, X } from 'lucide-react';
import type { DomainIdea } from '../../shared/domainTypes.ts';

export interface PortalPopoverProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  align?: 'start' | 'end';
  minWidth?: number;
  maxWidth?: number;
  ariaLabel: string;
  role?: 'listbox' | 'menu' | 'dialog';
  children: ReactNode;
}

export function PortalPopover({
  open,
  onClose,
  triggerRef,
  align = 'start',
  minWidth = 220,
  maxWidth = 340,
  ariaLabel,
  role = 'dialog',
  children,
}: PortalPopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placement: 'bottom' | 'top';
  } | null>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const gutter = 8;

    const targetWidth = Math.min(
      Math.max(rect.width, minWidth),
      Math.min(maxWidth, viewportW - gutter * 2),
    );

    let left = align === 'end' ? rect.right - targetWidth : rect.left;
    left = Math.max(gutter, Math.min(left, viewportW - targetWidth - gutter));

    const spaceBelow = viewportH - rect.bottom - gutter;
    const spaceAbove = rect.top - gutter;
    const estimatedHeight = 320;
    const placeAbove = spaceBelow < 220 && spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(gutter, rect.top - Math.min(estimatedHeight, spaceAbove) - 6)
      : Math.min(viewportH - gutter - 120, rect.bottom + 6);

    setCoords({
      top,
      left,
      width: targetWidth,
      placement: placeAbove ? 'top' : 'bottom',
    });
  }, [align, maxWidth, minWidth, triggerRef]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, onClose, triggerRef, updatePosition]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        top: coords ? `${coords.top}px` : '-9999px',
        left: coords ? `${coords.left}px` : '-9999px',
        width: coords ? `${coords.width}px` : `${minWidth}px`,
        maxHeight: 'min(340px, 60vh)',
        zIndex: 60,
      }}
      data-placement={coords?.placement ?? 'bottom'}
      className="nf-scroll overflow-y-auto rounded-xl border border-border-strong bg-surface-elevated p-1.5 text-foreground shadow-lg"
    >
      {children}
    </div>,
    document.body,
  );
}

export function AvailabilityIndicator({
  status,
}: {
  status: DomainIdea['availabilityStatus'];
}) {
  if (status === 'Available') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-available-surface px-2 py-0.5 text-[11px] font-medium text-status-available">
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Available</span>
      </span>
    );
  }
  if (status === 'Likely Available') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-available-surface px-2 py-0.5 text-[11px] font-medium text-status-available">
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Likely Available</span>
      </span>
    );
  }
  if (status === 'Taken') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-danger-surface px-2 py-0.5 text-[11px] font-medium text-status-danger">
        <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Taken</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-status-warning-surface px-2 py-0.5 text-[11px] font-medium text-status-warning">
      <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Check Availability</span>
    </span>
  );
}
