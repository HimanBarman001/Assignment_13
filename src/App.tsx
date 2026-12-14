import { useEffect, useState } from 'react';
import { MarkAttendanceView } from './components/attendance/MarkAttendanceView';
import { DashboardView } from './components/dashboard/DashboardView';
import { HeaderBar } from './components/layout/HeaderBar';
import { Sidebar } from './components/layout/Sidebar';
import { ReduxMonitorView } from './components/monitor/ReduxMonitorView';
import { ReportsView } from './components/reports/ReportsView';
import { StudentsView } from './components/students/StudentsView';
import { SubjectsView } from './components/subjects/SubjectsView';
import { STORAGE_KEY } from './constants/attendance';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { fetchInitialCampusData } from './store/thunks/campusThunks';

export function App() {
  const dispatch = useAppDispatch();
  const activeTab = useAppSelector((s) => s.filters.activeTab);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // Hydrate from async API thunk on first visit; subsequent refreshes
    // preserve persisted Redux store state automatically.
    const hasPersisted =
      typeof window !== 'undefined' &&
      Boolean(window.localStorage?.getItem(STORAGE_KEY));
    if (!hasPersisted) {
      dispatch(fetchInitialCampusData());
    }
  }, [dispatch]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <HeaderBar onOpenMobile={() => setMobileOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'attendance' && <MarkAttendanceView />}
          {activeTab === 'students' && <StudentsView />}
          {activeTab === 'subjects' && <SubjectsView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'monitor' && <ReduxMonitorView />}
        </main>
      </div>
    </div>
  );
}

export default App;
