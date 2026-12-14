import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Menu,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAttendanceSaveStatus,
  selectAttendanceThreshold,
  selectStudentsStatus,
} from '../../store/selectors';
import { setAttendanceThreshold } from '../../store/slices/filtersSlice';
import { fetchInitialCampusData } from '../../store/thunks/campusThunks';
import type { AppTab } from '../../types/attendance';

interface HeaderBarProps {
  onOpenMobile: () => void;
}

const TAB_TITLES: Record<AppTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Overview & Attendance Alerts',
    subtitle: 'Campus-wide KPIs, subject averages, and low-attendance monitoring',
  },
  attendance: {
    title: 'Mark Class Attendance',
    subtitle: 'Select class session, mark P / A / PL / E / L, and persist centrally',
  },
  students: {
    title: 'Student Directory',
    subtitle: 'Add, edit, delete, search, and filter registered students',
  },
  subjects: {
    title: 'Subjects & Curriculum',
    subtitle: 'Manage department courses and semester subject mappings',
  },
  reports: {
    title: 'Reports, Charts & CSV Export',
    subtitle: 'Generate daily & monthly summaries with multi-criteria filtering',
  },
  monitor: {
    title: 'Redux Toolkit Monitor',
    subtitle: 'Inspect middleware action logs, async thunks, and persistence state',
  },
};

export function HeaderBar({ onOpenMobile }: HeaderBarProps) {
  const dispatch = useAppDispatch();
  const activeTab = useAppSelector((s) => s.filters.activeTab);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const studentsStatus = useAppSelector(selectStudentsStatus);
  const saveStatus = useAppSelector(selectAttendanceSaveStatus);
  const studentsError = useAppSelector((s) => s.students.error);
  const attendanceError = useAppSelector((s) => s.attendance.error);

  const meta = TAB_TITLES[activeTab];
  const isBusy = studentsStatus === 'loading' || saveStatus === 'loading';
  const activeError = studentsError || attendanceError;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
              {meta.title}
            </h1>
            <p className="hidden text-xs text-slate-500 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Configurable Threshold Quick Control */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
            <label
              htmlFor="header-threshold"
              className="text-xs font-medium text-slate-600"
            >
              Threshold
            </label>
            <input
              id="header-threshold"
              type="number"
              min={0}
              max={100}
              value={threshold}
              onChange={(e) =>
                dispatch(setAttendanceThreshold(Number(e.target.value || 0)))
              }
              className="w-13 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
            />
            <span className="text-xs font-semibold text-slate-500">%</span>
          </div>

          {/* Async Sync Action */}
          <button
            type="button"
            onClick={() => dispatch(fetchInitialCampusData())}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{isBusy ? 'Syncing...' : 'Sync API'}</span>
          </button>

          {saveStatus === 'succeeded' && !activeError && (
            <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>
      </div>

      {activeError && (
        <div className="flex items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800 sm:px-6">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span className="font-medium">{activeError}</span>
          </div>
          <button
            type="button"
            onClick={() => dispatch(fetchInitialCampusData())}
            className="rounded border border-rose-300 bg-white px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}
    </header>
  );
}
