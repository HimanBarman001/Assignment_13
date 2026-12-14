import { STATUS_META } from '../../constants/attendance';
import type { AttendanceStatus } from '../../types/attendance';

interface StatusBadgeProps {
  status: AttendanceStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = STATUS_META[status];
  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <span className="font-mono">{meta.code}</span>
      {!compact && <span className="font-sans font-medium">{meta.shortLabel}</span>}
    </span>
  );
}

interface PercentageBadgeProps {
  percentage: number;
  threshold: number;
  total?: number;
}

export function PercentageBadge({
  percentage,
  threshold,
  total,
}: PercentageBadgeProps) {
  if (total === 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-500">
        No data
      </span>
    );
  }

  const isLow = percentage < threshold;
  const isWarning = !isLow && percentage < Math.min(75, threshold + 15);

  const cls = isLow
    ? 'border-rose-200 bg-rose-50 text-rose-700'
    : isWarning
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${cls}`}
    >
      {percentage.toFixed(1)}%
      {isLow && (
        <span className="font-sans text-[10px] font-bold uppercase tracking-wide">
          Low
        </span>
      )}
    </span>
  );
}
