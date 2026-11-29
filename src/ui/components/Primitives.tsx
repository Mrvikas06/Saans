import { useEffect, useRef, type ReactNode } from 'react';
import type { AqiCategoryId, PlanAction } from '../../domain/schemas';
import { ArrowsLeftRight, Check, Prohibit, X } from './Icons';

export function ActionVerbChip({ slot, label }: { slot: PlanAction['slot']; label: string }) {
  if (slot === 'do') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900 px-3 py-1 text-xs font-semibold text-white dark:bg-emerald-300 dark:text-emerald-950">
        <Check size={14} weight="bold" aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (slot === 'avoid') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-900 px-3 py-1 text-xs font-semibold text-white dark:bg-rose-300 dark:text-rose-950">
        <Prohibit size={14} weight="bold" aria-hidden="true" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-900 px-3 py-1 text-xs font-semibold text-white dark:bg-sky-300 dark:text-sky-950">
      <ArrowsLeftRight size={14} weight="bold" aria-hidden="true" />
      {label}
    </span>
  );
}

const SEGMENTS: readonly { id: AqiCategoryId; title: string; colorClass: string }[] = [
  { id: 'good', title: '0-50 Good', colorClass: 'bg-[#278A4F]' },
  { id: 'satisfactory', title: '51-100 Satisfactory', colorClass: 'bg-[#6F8F0E]' },
  { id: 'moderate', title: '101-200 Moderate', colorClass: 'bg-[#A87A00]' },
  { id: 'poor', title: '201-300 Poor', colorClass: 'bg-[#C25E0A]' },
  { id: 'very_poor', title: '301-400 Very Poor', colorClass: 'bg-[#D9482F]' },
  { id: 'severe', title: '401-500 Severe', colorClass: 'bg-[#8E1B4B]' },
];

export function SegmentedAqiGauge({
  activeCategory,
  ariaLabel,
}: {
  activeCategory: AqiCategoryId;
  ariaLabel: string;
}) {
  const activeIdx = SEGMENTS.findIndex((s) => s.id === activeCategory);
  return (
    <div role="img" aria-label={ariaLabel} className="grid grid-cols-6 gap-1.5">
      {SEGMENTS.map((seg, idx) => {
        const isCurrent = idx === activeIdx;
        return (
          <div
            key={seg.id}
            title={seg.title}
            className={`h-2.5 rounded-full ${seg.colorClass} ${
              isCurrent
                ? 'ring-2 ring-[var(--saans-text)] ring-offset-2 ring-offset-[var(--saans-surface)]'
                : idx < activeIdx
                  ? 'opacity-80'
                  : 'opacity-25'
            }`}
          />
        );
      })}
    </div>
  );
}

export function SheetModal({
  open,
  title,
  onClose,
  closeLabel,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
}) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openerRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-[24px] border border-[var(--saans-border)] bg-[var(--saans-surface)] p-6 shadow-2xl sm:rounded-[24px]">
        <div className="flex items-start justify-between gap-3">
          <h2 id="sheet-modal-title" className="text-xl font-bold">
            {title}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="saans-control inline-flex min-h-[44px] min-w-[44px] items-center justify-center bg-[var(--saans-surface-alt)] hover:opacity-85"
          >
            <X size={20} weight="regular" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function TodaySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading plan" className="space-y-5">
      <div className="saans-card p-6 animate-pulse">
        <div className="h-4 w-40 rounded bg-[var(--saans-surface-alt)]" />
        <div className="mt-4 h-24 w-48 rounded-2xl bg-[var(--saans-surface-alt)]" />
        <div className="mt-4 h-3 w-full rounded bg-[var(--saans-surface-alt)]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="saans-card p-5 animate-pulse">
            <div className="h-5 w-16 rounded-full bg-[var(--saans-surface-alt)]" />
            <div className="mt-3 h-6 w-3/4 rounded bg-[var(--saans-surface-alt)]" />
            <div className="mt-3 h-16 w-full rounded-xl bg-[var(--saans-surface-alt)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
