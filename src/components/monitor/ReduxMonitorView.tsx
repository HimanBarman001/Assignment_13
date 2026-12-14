import {
  Activity,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { clearPersistedSnapshot } from '../../store/persistence';
import {
  selectAllAttendanceRecords,
  selectAllStudents,
  selectAllSubjects,
  selectAttendanceSaveStatus,
  selectDuplicateAttemptsBlocked,
  selectMonitorState,
  selectStudentsStatus,
} from '../../store/selectors';
import {
  clearLogs,
  setSimulateApiError,
  setSimulatedLatencyMs,
} from '../../store/slices/monitorSlice';
import {
  fetchInitialCampusData,
  resetCampusDataThunk,
} from '../../store/thunks/campusThunks';

const LEVEL_BADGE = {
  info: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-amber-50 text-amber-800 border-amber-200',
  error: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function ReduxMonitorView() {
  const dispatch = useAppDispatch();
  const monitor = useAppSelector(selectMonitorState);
  const students = useAppSelector(selectAllStudents);
  const subjects = useAppSelector(selectAllSubjects);
  const records = useAppSelector(selectAllAttendanceRecords);
  const studentsStatus = useAppSelector(selectStudentsStatus);
  const saveStatus = useAppSelector(selectAttendanceSaveStatus);
  const duplicatesBlocked = useAppSelector(selectDuplicateAttemptsBlocked);

  const handleResetDemo = () => {
    clearPersistedSnapshot();
    dispatch(resetCampusDataThunk());
  };

  return (
    <div className="space-y-6">
      {/* Architecture & Slice Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Centralized Store Slices</span>
            <Database className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            5 Slices
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {students.length} students · {subjects.length} subjects ·{' '}
            {records.length} marks
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Middleware Actions Logged</span>
            <Activity className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {monitor.totalActionsDispatched}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            actionLoggerMiddleware + persistenceMiddleware
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Duplicate Guard Blocks</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {duplicatesBlocked}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Enforces unique (student, subject, date)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Async Thunk States</span>
            <RefreshCw className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1 font-mono text-sm font-bold text-slate-900">
            Fetch: {studentsStatus} · Save: {saveStatus}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Below-threshold alerts: {monitor.belowThresholdAlertCount}
          </p>
        </div>
      </div>

      {/* API Simulation & Persistence Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Async Thunk & Persistence Test Controls
            </h2>
            <p className="text-xs text-slate-500">
              Test loading, success, and failure states handled by{' '}
              <code className="font-mono text-blue-700">createAsyncThunk</code>{' '}
              + <code className="font-mono text-blue-700">extraReducers</code>
              , or reset persisted localStorage data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={monitor.simulateApiError}
                onChange={(e) =>
                  dispatch(setSimulateApiError(e.target.checked))
                }
                className="rounded accent-rose-600"
              />
              Simulate API Failure
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
              <span className="font-medium text-slate-600">Latency:</span>
              <input
                type="number"
                min={0}
                max={3000}
                step={50}
                value={monitor.simulatedLatencyMs}
                onChange={(e) =>
                  dispatch(setSimulatedLatencyMs(Number(e.target.value || 0)))
                }
                className="w-16 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs"
              />
              <span className="text-slate-500">ms</span>
            </div>

            <button
              type="button"
              onClick={() => dispatch(fetchInitialCampusData())}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Trigger Fetch Thunk
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Seed Data
            </button>
          </div>
        </div>
      </div>

      {/* Live Action Logger Stream */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Middleware Action Stream
            </h2>
            <p className="text-xs text-slate-500">
              Captured live by custom{' '}
              <code className="font-mono text-blue-700">
                actionLoggerMiddleware
              </code>
            </p>
          </div>
          <button
            type="button"
            onClick={() => dispatch(clearLogs())}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Logs
          </button>
        </div>

        {monitor.logs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No actions logged yet in this session. Interact with students,
            filters, or attendance marking to inspect Redux actions here.
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {monitor.logs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${LEVEL_BADGE[entry.level]}`}
                    >
                      {entry.level}
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {entry.type}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {entry.durationMs.toFixed(2)}ms
                    </span>
                  </div>
                  <p className="text-slate-600">{entry.summary}</p>
                  {entry.payloadPreview && (
                    <p className="font-mono text-[11px] text-slate-400">
                      payload: {entry.payloadPreview}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {new Date(entry.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
