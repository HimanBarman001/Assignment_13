import { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  FilterX,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  MARKING_STATUS_ORDER,
  SEMESTERS,
} from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAllStudents,
  selectAllSubjects,
  selectAttendanceThreshold,
  selectDailyReportRows,
  selectFilteredDateSummaries,
  selectFilteredReportRecords,
  selectFilteredStudentSummaries,
  selectFilteredSubjectSummaries,
  selectFilters,
  selectMonthlyReportRows,
  selectReportSummaryKPIs,
  selectStudentsById,
  selectSubjectsById,
} from '../../store/selectors';
import {
  deleteAttendanceRecord,
  updateAttendanceRecord,
} from '../../store/slices/attendanceSlice';
import {
  resetReportFilters,
  setReportEndDate,
  setReportMonth,
  setReportPeriod,
  setReportSemester,
  setReportStartDate,
  setReportStudentId,
  setReportSubjectId,
} from '../../store/slices/filtersSlice';
import type { AttendanceStatus } from '../../types/attendance';
import { downloadCsvFile } from '../../utils/csvExport';
import { PercentageBadge, StatusBadge } from '../common/StatusBadge';

type SummaryTab = 'period' | 'subject' | 'student' | 'date' | 'logs';

export function ReportsView() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const allStudents = useAppSelector(selectAllStudents);
  const allSubjects = useAppSelector(selectAllSubjects);
  const studentsById = useAppSelector(selectStudentsById);
  const subjectsById = useAppSelector(selectSubjectsById);

  const reportKpis = useAppSelector(selectReportSummaryKPIs);
  const filteredRecords = useAppSelector(selectFilteredReportRecords);
  const dailyRows = useAppSelector(selectDailyReportRows);
  const monthlyRows = useAppSelector(selectMonthlyReportRows);
  const subjectSummaries = useAppSelector(selectFilteredSubjectSummaries);
  const studentSummaries = useAppSelector(selectFilteredStudentSummaries);
  const dateSummaries = useAppSelector(selectFilteredDateSummaries);

  const [activeSummaryTab, setActiveSummaryTab] = useState<SummaryTab>('period');
  const [lastExportName, setLastExportName] = useState<string | null>(null);

  const trendChartData =
    filters.reportPeriod === 'monthly'
      ? monthlyRows.map((m) => ({
          label: m.monthLabel,
          percentage: m.percentage,
          total: m.total,
        }))
      : dateSummaries.map((d) => ({
          label: d.date.slice(5),
          percentage: d.percentage,
          total: d.total,
        }));

  const studentBarData = studentSummaries.map((s) => ({
    studentId: s.student.studentId,
    name: s.student.name,
    percentage: s.percentage,
    total: s.total,
  }));

  const handleExportCsv = () => {
    const stamp = filters.sessionDate || 'report';
    if (activeSummaryTab === 'period') {
      if (filters.reportPeriod === 'daily') {
        const filename = `daily-attendance-report-${stamp}.csv`;
        downloadCsvFile(
          filename,
          [
            'Date',
            'Subject Code',
            'Subject Name',
            'Semester',
            'Section',
            'Total',
            'Present (P)',
            'Absent (A)',
            'Late (L)',
            'Placed (PL)',
            'Engaged (E)',
            'Attendance %',
          ],
          dailyRows.map((r) => [
            r.date,
            r.subjectCode,
            r.subjectName,
            r.semester,
            r.section,
            r.total,
            r.present,
            r.absent,
            r.late,
            r.placed,
            r.engagement,
            `${r.percentage.toFixed(1)}%`,
          ])
        );
        setLastExportName(filename);
      } else {
        const filename = `monthly-attendance-report-${stamp}.csv`;
        downloadCsvFile(
          filename,
          [
            'Month',
            'Month Label',
            'Class Sessions',
            'Total Marks',
            'Present (P)',
            'Absent (A)',
            'Late (L)',
            'Placed (PL)',
            'Engaged (E)',
            'Attendance %',
          ],
          monthlyRows.map((r) => [
            r.month,
            r.monthLabel,
            r.sessionsCount,
            r.total,
            r.present,
            r.absent,
            r.late,
            r.placed,
            r.engagement,
            `${r.percentage.toFixed(1)}%`,
          ])
        );
        setLastExportName(filename);
      }
      return;
    }

    if (activeSummaryTab === 'subject') {
      const filename = `subject-attendance-summary-${stamp}.csv`;
      downloadCsvFile(
        filename,
        [
          'Code',
          'Subject Name',
          'Department',
          'Semester',
          'Sessions',
          'Total Marks',
          'Present (P)',
          'Absent (A)',
          'Late (L)',
          'Placed (PL)',
          'Engaged (E)',
          'Attendance %',
        ],
        subjectSummaries.map((s) => [
          s.subject.code,
          s.subject.name,
          s.subject.department,
          s.subject.semester,
          s.uniqueDates,
          s.total,
          s.present,
          s.absent,
          s.late,
          s.placed,
          s.engagement,
          `${s.percentage.toFixed(1)}%`,
        ])
      );
      setLastExportName(filename);
      return;
    }

    if (activeSummaryTab === 'student') {
      const filename = `student-attendance-summary-${stamp}.csv`;
      downloadCsvFile(
        filename,
        [
          'Student ID',
          'Name',
          'Department',
          'Semester',
          'Section',
          'Total Marks',
          'Attended',
          'Present (P)',
          'Absent (A)',
          'Late (L)',
          'Placed (PL)',
          'Engaged (E)',
          'Attendance %',
          `Below ${threshold}%`,
        ],
        studentSummaries.map((s) => [
          s.student.studentId,
          s.student.name,
          s.student.department,
          s.student.semester,
          s.student.section,
          s.total,
          s.attended,
          s.present,
          s.absent,
          s.late,
          s.placed,
          s.engagement,
          `${s.percentage.toFixed(1)}%`,
          s.isBelowThreshold ? 'YES' : 'NO',
        ])
      );
      setLastExportName(filename);
      return;
    }

    if (activeSummaryTab === 'date') {
      const filename = `date-attendance-summary-${stamp}.csv`;
      downloadCsvFile(
        filename,
        [
          'Date',
          'Subjects Held',
          'Total Marks',
          'Present (P)',
          'Absent (A)',
          'Late (L)',
          'Placed (PL)',
          'Engaged (E)',
          'Attendance %',
        ],
        dateSummaries.map((d) => [
          d.date,
          d.subjectCount,
          d.total,
          d.present,
          d.absent,
          d.late,
          d.placed,
          d.engagement,
          `${d.percentage.toFixed(1)}%`,
        ])
      );
      setLastExportName(filename);
      return;
    }

    const filename = `detailed-attendance-records-${stamp}.csv`;
    downloadCsvFile(
      filename,
      [
        'Date',
        'Student ID',
        'Student Name',
        'Subject Code',
        'Subject Name',
        'Semester',
        'Section',
        'Status',
        'Remarks',
      ],
      filteredRecords.map((r) => {
        const stu = studentsById[r.studentId];
        const sub = subjectsById[r.subjectId];
        return [
          r.date,
          stu?.studentId ?? r.studentId,
          stu?.name ?? 'Unknown',
          sub?.code ?? r.subjectId,
          sub?.name ?? 'Unknown',
          r.semester,
          r.section,
          r.status,
          r.remarks ?? '',
        ];
      })
    );
    setLastExportName(filename);
  };

  return (
    <div className="space-y-6">
      {/* Report Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => dispatch(setReportPeriod('daily'))}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  filters.reportPeriod === 'daily'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Report
              </button>
              <button
                type="button"
                onClick={() => dispatch(setReportPeriod('monthly'))}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  filters.reportPeriod === 'monthly'
                    ? 'bg-white text-blue-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Report
              </button>
            </div>
            <span className="text-xs text-slate-500">
              {reportKpis.total} records · {reportKpis.uniqueStudents} students ·{' '}
              <strong className="font-mono text-slate-800">
                {reportKpis.percentage.toFixed(1)}%
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch(resetReportFilters())}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset Filters
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Student
            </label>
            <select
              value={filters.reportStudentId}
              onChange={(e) => dispatch(setReportStudentId(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
            >
              <option value="ALL">All Students</option>
              {allStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.studentId} — {stu.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Subject
            </label>
            <select
              value={filters.reportSubjectId}
              onChange={(e) => dispatch(setReportSubjectId(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
            >
              <option value="ALL">All Subjects</option>
              {allSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Semester
            </label>
            <select
              value={filters.reportSemester}
              onChange={(e) =>
                dispatch(
                  setReportSemester(
                    e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                  )
                )
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
            >
              <option value="ALL">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Start Date
            </label>
            <input
              type="date"
              value={filters.reportStartDate}
              onChange={(e) => dispatch(setReportStartDate(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              End Date
            </label>
            <input
              type="date"
              value={filters.reportEndDate}
              onChange={(e) => dispatch(setReportEndDate(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs text-slate-800"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Month (Monthly)
            </label>
            <select
              value={filters.reportMonth}
              onChange={(e) => dispatch(setReportMonth(e.target.value))}
              disabled={filters.reportPeriod !== 'monthly'}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-800 disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="ALL">All Months in Range</option>
              <option value="2026-11">2026-11 (Nov)</option>
              <option value="2026-12">2026-12 (Dec)</option>
            </select>
          </div>
        </div>

        {lastExportName && (
          <p className="mt-3 text-xs font-medium text-emerald-700">
            Exported <span className="font-mono">{lastExportName}</span>{' '}
            successfully.
          </p>
        )}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <Calendar className="h-4.5 w-4.5 text-blue-600" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                {filters.reportPeriod === 'monthly'
                  ? 'Monthly Attendance Rate Trend'
                  : 'Daily Attendance Rate Trend'}
              </h2>
              <p className="text-xs text-slate-500">
                Calculated from memoized report selectors
              </p>
            </div>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={trendChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(val) => [`${Number(val).toFixed(1)}%`, 'Attendance']}
                />
                <ReferenceLine
                  y={threshold}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="percentage"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="#dbeafe"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="mb-3 flex items-center gap-2">
            <BarChart3 className="h-4.5 w-4.5 text-blue-600" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Student Attendance Percentages
              </h2>
              <p className="text-xs text-slate-500">
                Red bars indicate students below {threshold}% threshold
              </p>
            </div>
          </div>
          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={studentBarData}
                margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="studentId"
                  tick={{ fontSize: 10, fill: '#475569' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(val) => [`${Number(val).toFixed(1)}%`, 'Attendance']}
                  labelFormatter={(label, payload) => {
                    const row = payload?.[0]?.payload as
                      | { name?: string }
                      | undefined;
                    return row?.name ? `${label} — ${row.name}` : String(label);
                  }}
                />
                <ReferenceLine
                  y={threshold}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                />
                <Bar dataKey="percentage" radius={[5, 5, 0, 0]} maxBarSize={36}>
                  {studentBarData.map((entry) => (
                    <Cell
                      key={entry.studentId}
                      fill={
                        entry.total > 0 && entry.percentage < threshold
                          ? '#ef4444'
                          : '#2563eb'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabbed Summaries & Detailed Report Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {
                  id: 'period',
                  label:
                    filters.reportPeriod === 'daily'
                      ? `Daily Report (${dailyRows.length})`
                      : `Monthly Report (${monthlyRows.length})`,
                },
                { id: 'subject', label: `By Subject (${subjectSummaries.length})` },
                { id: 'student', label: `By Student (${studentSummaries.length})` },
                { id: 'date', label: `By Date (${dateSummaries.length})` },
                { id: 'logs', label: `Records Log (${filteredRecords.length})` },
              ] as Array<{ id: SummaryTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSummaryTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeSummaryTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeSummaryTab === 'period' &&
            filters.reportPeriod === 'daily' && (
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Sem / Sec</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">P</th>
                    <th className="px-4 py-3">A</th>
                    <th className="px-4 py-3">L</th>
                    <th className="px-4 py-3">PL</th>
                    <th className="px-4 py-3">E</th>
                    <th className="px-4 py-3">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dailyRows.map((row) => (
                    <tr
                      key={`${row.date}-${row.subjectId}-${row.section}`}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {row.date}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span className="font-mono font-bold text-blue-700">
                          {row.subjectCode}
                        </span>{' '}
                        {row.subjectName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        Sem {row.semester} · {row.section}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{row.total}</td>
                      <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                        {row.present}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-rose-700">
                        {row.absent}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-amber-700">
                        {row.late}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {row.placed}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-sky-700">
                        {row.engagement}
                      </td>
                      <td className="px-4 py-3">
                        <PercentageBadge
                          percentage={row.percentage}
                          threshold={threshold}
                          total={row.total}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

          {activeSummaryTab === 'period' &&
            filters.reportPeriod === 'monthly' && (
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Month</th>
                    <th className="px-4 py-3">Sessions</th>
                    <th className="px-4 py-3">Total Marks</th>
                    <th className="px-4 py-3">Present (P)</th>
                    <th className="px-4 py-3">Absent (A)</th>
                    <th className="px-4 py-3">Late (L)</th>
                    <th className="px-4 py-3">Placed (PL)</th>
                    <th className="px-4 py-3">Engaged (E)</th>
                    <th className="px-4 py-3">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthlyRows.map((row) => (
                    <tr key={row.month} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                        {row.monthLabel}{' '}
                        <span className="font-mono text-slate-400">
                          ({row.month})
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {row.sessionsCount}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{row.total}</td>
                      <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                        {row.present}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-rose-700">
                        {row.absent}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-amber-700">
                        {row.late}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {row.placed}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-sky-700">
                        {row.engagement}
                      </td>
                      <td className="px-4 py-3">
                        <PercentageBadge
                          percentage={row.percentage}
                          threshold={threshold}
                          total={row.total}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

          {activeSummaryTab === 'subject' && (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Dept / Sem</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">A</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">PL</th>
                  <th className="px-4 py-3">E</th>
                  <th className="px-4 py-3">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjectSummaries.map((s) => (
                  <tr key={s.subject.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs">
                      <span className="font-mono font-bold text-blue-700">
                        {s.subject.code}
                      </span>{' '}
                      <span className="font-semibold text-slate-900">
                        {s.subject.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {s.subject.department} · Sem {s.subject.semester}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{s.uniqueDates}</td>
                    <td className="px-4 py-3 font-mono text-xs">{s.total}</td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                      {s.present}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-rose-700">
                      {s.absent}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-amber-700">
                      {s.late}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                      {s.placed}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-sky-700">
                      {s.engagement}
                    </td>
                    <td className="px-4 py-3">
                      <PercentageBadge
                        percentage={s.percentage}
                        threshold={threshold}
                        total={s.total}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeSummaryTab === 'student' && (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Attended / Total</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">A</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">PL</th>
                  <th className="px-4 py-3">E</th>
                  <th className="px-4 py-3">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentSummaries.map((s) => (
                  <tr key={s.student.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs">
                      <span className="font-mono font-bold text-blue-700">
                        {s.student.studentId}
                      </span>{' '}
                      <span className="font-semibold text-slate-900">
                        {s.student.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {s.student.department} · Sem {s.student.semester} Sec{' '}
                      {s.student.section}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {s.attended}/{s.total}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                      {s.present}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-rose-700">
                      {s.absent}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-amber-700">
                      {s.late}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                      {s.placed}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-sky-700">
                      {s.engagement}
                    </td>
                    <td className="px-4 py-3">
                      <PercentageBadge
                        percentage={s.percentage}
                        threshold={threshold}
                        total={s.total}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeSummaryTab === 'date' && (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Subjects Held</th>
                  <th className="px-4 py-3">Total Marks</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">A</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">PL</th>
                  <th className="px-4 py-3">E</th>
                  <th className="px-4 py-3">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dateSummaries
                  .slice()
                  .reverse()
                  .map((d) => (
                    <tr key={d.date} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                        {d.date}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {d.subjectCount}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{d.total}</td>
                      <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                        {d.present}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-rose-700">
                        {d.absent}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-amber-700">
                        {d.late}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700">
                        {d.placed}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-sky-700">
                        {d.engagement}
                      </td>
                      <td className="px-4 py-3">
                        <PercentageBadge
                          percentage={d.percentage}
                          threshold={threshold}
                          total={d.total}
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {activeSummaryTab === 'logs' && (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Quick Edit</th>
                  <th className="px-4 py-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords
                  .slice()
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((rec) => {
                    const stu = studentsById[rec.studentId];
                    const sub = subjectsById[rec.subjectId];
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-800">
                          {rec.date}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-mono font-semibold text-blue-700">
                            {stu?.studentId ?? rec.studentId}
                          </span>{' '}
                          {stu?.name ?? ''}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-mono font-semibold">
                            {sub?.code ?? rec.subjectId}
                          </span>{' '}
                          {sub?.name ?? ''}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={rec.status}
                            onChange={(e) =>
                              dispatch(
                                updateAttendanceRecord({
                                  id: rec.id,
                                  status: e.target.value as AttendanceStatus,
                                  remarks: rec.remarks,
                                })
                              )
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
                          >
                            {MARKING_STATUS_ORDER.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              dispatch(deleteAttendanceRecord(rec.id))
                            }
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
