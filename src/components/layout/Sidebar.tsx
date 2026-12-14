import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Users,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAttendanceThreshold,
  selectBelowThresholdStudents,
  selectMonitorState,
} from '../../store/selectors';
import { setActiveTab } from '../../store/slices/filtersSlice';
import type { AppTab } from '../../types/attendance';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Overview & Alerts',
    description: 'KPIs & threshold watchlist',
    icon: LayoutDashboard,
  },
  {
    id: 'attendance',
    label: 'Mark Attendance',
    description: 'Class roll call & sync',
    icon: ClipboardCheck,
  },
  {
    id: 'students',
    label: 'Students',
    description: 'Directory & enrollments',
    icon: Users,
  },
  {
    id: 'subjects',
    label: 'Subjects',
    description: 'Courses & curriculum',
    icon: BookOpen,
  },
  {
    id: 'reports',
    label: 'Reports & Charts',
    description: 'Daily, monthly & CSV',
    icon: BarChart3,
  },
  {
    id: 'monitor',
    label: 'Redux Monitor',
    description: 'Middleware & thunk logs',
    icon: Activity,
  },
];

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const dispatch = useAppDispatch();
  const activeTab = useAppSelector((s) => s.filters.activeTab);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const belowThreshold = useAppSelector(selectBelowThresholdStudents);
  const monitor = useAppSelector(selectMonitorState);

  const handleSelect = (id: AppTab) => {
    dispatch(setActiveTab(id));
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-slate-900">
                AttendX
              </span>
              <p className="text-[11px] font-medium text-slate-500">
                College Attendance ERP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                  active
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 ${
                      active
                        ? 'text-blue-600'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-[11px] text-slate-500">
                      {item.description}
                    </div>
                  </div>
                </div>
                {item.id === 'dashboard' && belowThreshold.length > 0 && (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-700">
                    {belowThreshold.length}
                  </span>
                )}
                {item.id === 'monitor' && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                    {monitor.totalActionsDispatched}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Alert Threshold</span>
              <span className="font-mono font-bold text-rose-600">
                &lt; {threshold}%
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {belowThreshold.length} student
              {belowThreshold.length === 1 ? '' : 's'} currently flagged below{' '}
              {threshold}%.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
