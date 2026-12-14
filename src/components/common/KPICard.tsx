import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: 'slate' | 'blue' | 'emerald' | 'rose' | 'amber' | 'indigo' | 'sky';
}

const TONE_MAP: Record<NonNullable<KPICardProps['tone']>, string> = {
  slate: 'bg-slate-100 text-slate-700',
  blue: 'bg-blue-50 text-blue-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  sky: 'bg-sky-50 text-sky-600',
};

export function KPICard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'blue',
}: KPICardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          {subtext && (
            <p className="mt-1 text-xs text-slate-500">{subtext}</p>
          )}
        </div>
        <div className={`rounded-lg p-2.5 ${TONE_MAP[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
