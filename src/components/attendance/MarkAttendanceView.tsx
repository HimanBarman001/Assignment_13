import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  Loader2,
  PlusCircle,
  Save,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {
  MARKING_STATUS_ORDER,
  SECTIONS,
  SEMESTERS,
  STATUS_META,
} from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectActiveSessionSubject,
  selectAllSubjects,
  selectAttendanceError,
  selectAttendanceSaveStatus,
  selectAttendanceThreshold,
  selectClassRegisteredStudents,
  selectClassSessionKPIs,
  selectDuplicateAttemptsBlocked,
  selectDuplicateWarning,
  selectFilters,
  selectLastSavedAt,
  selectSessionAttendanceByStudent,
  selectSessionSubjects,
  selectStudentSummaryMap,
} from '../../store/selectors';
import {
  addAttendanceRecord,
  clearDuplicateWarning,
  markClassBulkAttendance,
  markStudentAttendance,
  saveAttendanceSessionThunk,
} from '../../store/slices/attendanceSlice';
import {
  setSessionDate,
  setSessionSection,
  setSessionSemester,
  setSessionSubjectId,
} from '../../store/slices/filtersSlice';
import type { AttendanceEntryInput, AttendanceStatus } from '../../types/attendance';
import { PercentageBadge, StatusBadge } from '../common/StatusBadge';

export function MarkAttendanceView() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const allSubjects = useAppSelector(selectAllSubjects);
  const semesterSubjects = useAppSelector(selectSessionSubjects);
  const activeSubject = useAppSelector(selectActiveSessionSubject);
  const registeredStudents = useAppSelector(selectClassRegisteredStudents);
  const sessionMap = useAppSelector(selectSessionAttendanceByStudent);
  const sessionKpis = useAppSelector(selectClassSessionKPIs);
  const studentSummaries = useAppSelector(selectStudentSummaryMap);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const saveStatus = useAppSelector(selectAttendanceSaveStatus);
  const saveError = useAppSelector(selectAttendanceError);
  const lastSavedAt = useAppSelector(selectLastSavedAt);
  const duplicateWarning = useAppSelector(selectDuplicateWarning);
  const duplicateAttemptsBlocked = useAppSelector(selectDuplicateAttemptsBlocked);

  // Local remark drafts keyed by student.id before or during mark
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const [guardStudentId, setGuardStudentId] = useState<string>('');
  const [guardStatus, setGuardStatus] = useState<AttendanceStatus>('P');

  const availableSubjects =
    semesterSubjects.length > 0 ? semesterSubjects : allSubjects;

  const hasExistingSession = sessionKpis.markedCount > 0;

  const handleSemesterChange = (semester: number) => {
    dispatch(setSessionSemester(semester));
    const matching = allSubjects.filter((s) => s.semester === semester);
    if (matching.length > 0) {
      dispatch(setSessionSubjectId(matching[0].id));
    }
  };

  const handleMarkSingle = (studentId: string, status: AttendanceStatus) => {
    if (!activeSubject) return;
    const remarks =
      remarkDrafts[studentId] ?? sessionMap[studentId]?.remarks ?? '';
    dispatch(
      markStudentAttendance({
        studentId,
        subjectId: activeSubject.id,
        semester: filters.sessionSemester,
        section: filters.sessionSection,
        date: filters.sessionDate,
        status,
        remarks,
      })
    );
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    if (!activeSubject || registeredStudents.length === 0) return;
    const entries: AttendanceEntryInput[] = registeredStudents.map((stu) => ({
      studentId: stu.id,
      subjectId: activeSubject.id,
      semester: filters.sessionSemester,
      section: filters.sessionSection,
      date: filters.sessionDate,
      status,
      remarks: remarkDrafts[stu.id] ?? sessionMap[stu.id]?.remarks,
    }));
    dispatch(markClassBulkAttendance({ entries }));
  };

  const handleSaveViaApi = () => {
    if (!activeSubject || registeredStudents.length === 0) return;
    const entries: AttendanceEntryInput[] = registeredStudents.map((stu) => {
      const existing = sessionMap[stu.id];
      const draftRemark = remarkDrafts[stu.id];
      return {
        studentId: stu.id,
        subjectId: activeSubject.id,
        semester: filters.sessionSemester,
        section: filters.sessionSection,
        date: filters.sessionDate,
        status: existing?.status ?? 'A',
        remarks: draftRemark !== undefined ? draftRemark : existing?.remarks,
      };
    });
    dispatch(saveAttendanceSessionThunk(entries));
  };

  const handleInsertStrictRecord = () => {
    if (!activeSubject) return;
    const targetId = guardStudentId || registeredStudents[0]?.id;
    if (!targetId) return;
    dispatch(
      addAttendanceRecord({
        studentId: targetId,
        subjectId: activeSubject.id,
        semester: filters.sessionSemester,
        section: filters.sessionSection,
        date: filters.sessionDate,
        status: guardStatus,
        remarks: remarkDrafts[targetId],
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Class Session Selection Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="session-date"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              Session Date
            </label>
            <input
              id="session-date"
              type="date"
              value={filters.sessionDate}
              onChange={(e) => dispatch(setSessionDate(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="session-semester"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Semester
            </label>
            <select
              id="session-semester"
              value={filters.sessionSemester}
              onChange={(e) => handleSemesterChange(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="session-section"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Section
            </label>
            <select
              id="session-section"
              value={filters.sessionSection}
              onChange={(e) => dispatch(setSessionSection(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="session-subject"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Subject
            </label>
            <select
              id="session-subject"
              value={activeSubject?.id ?? ''}
              onChange={(e) => dispatch(setSessionSubjectId(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {availableSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name} ({sub.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Session Status & Duplicate Protection Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {hasExistingSession ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Updating Existing Session (1 record per student/subject/date)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                New Session — Duplicate Guard Active
              </span>
            )}
            {duplicateAttemptsBlocked > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800">
                Duplicates Blocked: {duplicateAttemptsBlocked}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleMarkAll('P')}
              disabled={registeredStudents.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Present (P)
            </button>
            <button
              type="button"
              onClick={handleSaveViaApi}
              disabled={
                registeredStudents.length === 0 || saveStatus === 'loading'
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saveStatus === 'loading' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saveStatus === 'loading'
                ? 'Saving via API...'
                : 'Save Session Attendance'}
            </button>
          </div>
        </div>

        {/* Save Feedback / Duplicate Warning */}
        {saveStatus === 'succeeded' && lastSavedAt && !saveError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Attendance session saved centrally via Redux async thunk at{' '}
            <span className="font-mono">
              {new Date(lastSavedAt).toLocaleTimeString()}
            </span>
            .
          </div>
        )}

        {duplicateWarning && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>{duplicateWarning}</span>
            </div>
            <button
              type="button"
              onClick={() => dispatch(clearDuplicateWarning())}
              className="rounded border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Live Session KPI Strip: Total, Present, Absent, Late, PL, E */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Students</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {sessionKpis.registeredCount}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-emerald-700">
            <span>Present (P)</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-800">
            {sessionKpis.present}
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-rose-700">
            <span>Absent (A)</span>
            <UserX className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-rose-800">
            {sessionKpis.absent}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-amber-700">
            <span>Late (L)</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-amber-800">
            {sessionKpis.late}
          </p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-indigo-700">
            <span>Placed (PL)</span>
            <span className="font-mono text-[11px] font-bold">PL</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-indigo-800">
            {sessionKpis.placed}
          </p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5">
          <div className="flex items-center justify-between text-xs text-sky-700">
            <span>Engaged (E)</span>
            <span className="font-mono text-[11px] font-bold">E</span>
          </div>
          <p className="mt-1 font-mono text-xl font-bold text-sky-800">
            {sessionKpis.engagement}
          </p>
        </div>
      </div>

      {/* Registered Students Roll-Call Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Class Roster — {activeSubject?.code} {activeSubject?.name}
            </h2>
            <p className="text-xs text-slate-500">
              Showing {registeredStudents.length} registered student
              {registeredStudents.length === 1 ? '' : 's'} for Semester{' '}
              {filters.sessionSemester} · Section {filters.sessionSection} ·{' '}
              {filters.sessionDate}
            </p>
          </div>
          <div className="text-xs text-slate-500">
            {sessionKpis.unmarkedCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                <AlertCircle className="h-3.5 w-3.5" />
                {sessionKpis.unmarkedCount} unmarked
              </span>
            ) : registeredStudents.length > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All {registeredStudents.length} marked ({sessionKpis.attendanceRate.toFixed(1)}%)
              </span>
            ) : null}
          </div>
        </div>

        {registeredStudents.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <AlertTriangle className="h-9 w-9 text-amber-500" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No students registered for this class selection
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Try switching to Semester 5 Section A (CS501) or register new
              students for Semester {filters.sessionSemester} Section{' '}
              {filters.sessionSection} in the Students directory.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Dept / Overall %</th>
                  <th className="px-4 py-3">Current Mark</th>
                  <th className="px-4 py-3">Mark Status (P / A / PL / E / L)</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {registeredStudents.map((student) => {
                  const record = sessionMap[student.id];
                  const summary = studentSummaries[student.id];
                  const remarkVal =
                    remarkDrafts[student.id] ?? record?.remarks ?? '';

                  return (
                    <tr
                      key={student.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold text-blue-700">
                          {student.studentId}
                        </div>
                        <div className="font-semibold text-slate-900">
                          {student.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {student.email}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="mb-1 text-xs font-medium text-slate-600">
                          {student.department}
                        </div>
                        <PercentageBadge
                          percentage={summary?.percentage ?? 0}
                          threshold={threshold}
                          total={summary?.total ?? 0}
                        />
                      </td>

                      <td className="px-4 py-3.5">
                        {record ? (
                          <StatusBadge status={record.status} />
                        ) : (
                          <span className="inline-flex rounded-full border border-dashed border-slate-300 px-2.5 py-0.5 text-xs text-slate-400">
                            Unmarked
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {MARKING_STATUS_ORDER.map((code) => {
                            const meta = STATUS_META[code];
                            const isActive = record?.status === code;
                            return (
                              <button
                                key={code}
                                type="button"
                                title={meta.label}
                                onClick={() => handleMarkSingle(student.id, code)}
                                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition ${
                                  isActive
                                    ? meta.buttonActiveClass
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                {code}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <input
                          type="text"
                          placeholder="Internship / event note..."
                          value={remarkVal}
                          onChange={(e) =>
                            setRemarkDrafts((prev) => ({
                              ...prev,
                              [student.id]: e.target.value,
                            }))
                          }
                          onBlur={() => {
                            if (record && remarkDrafts[student.id] !== undefined) {
                              handleMarkSingle(student.id, record.status);
                            }
                          }}
                          className="w-44 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit Duplicate-Entry Guard Tester */}
      {registeredStudents.length > 0 && activeSubject && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Strict Single-Entry Insertion (Duplicate Prevention Verification)
              </h3>
              <p className="text-xs text-slate-500">
                Attempts a strict insert (`addAttendanceRecord`) for{' '}
                <span className="font-mono">{activeSubject.code}</span> on{' '}
                <span className="font-mono">{filters.sessionDate}</span>. If a
                record already exists, Redux blocks the duplicate automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={guardStudentId || registeredStudents[0]?.id}
                onChange={(e) => setGuardStudentId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                {registeredStudents.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.studentId} — {stu.name}
                  </option>
                ))}
              </select>
              <select
                value={guardStatus}
                onChange={(e) =>
                  setGuardStatus(e.target.value as AttendanceStatus)
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
              >
                {MARKING_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {st} — {STATUS_META[st].label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleInsertStrictRecord}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Insert Strict Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
