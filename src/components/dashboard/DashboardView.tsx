import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STATUS_META } from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAttendanceRules,
  selectAttendanceThreshold,
  selectBelowThresholdStudents,
  selectDailyReportRows,
  selectOverallCampusKPIs,
  selectSubjectAttendanceSummaries,
} from '../../store/selectors';
import {
  setActiveTab,
  setAttendanceRule,
  setAttendanceThreshold,
  setSessionDate,
  setSessionSection,
  setSessionSemester,
  setSessionSubjectId,
} from '../../store/slices/filtersSlice';
import { KPICard } from '../common/KPICard';
import { PercentageBadge } from '../common/StatusBadge';

export function DashboardView() {
  const dispatch = useAppDispatch();
  const kpis = useAppSelector(selectOverallCampusKPIs);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const rules = useAppSelector(selectAttendanceRules);
  const belowThreshold = useAppSelector(selectBelowThresholdStudents);
  const subjectSummaries = useAppSelector(selectSubjectAttendanceSummaries);
  const recentSessions = useAppSelector(selectDailyReportRows).slice(0, 6);

  const subjectChartData = subjectSummaries.map((item) => ({
    code: item.subject.code,
    name: item.subject.name,
    percentage: item.percentage,
    total: item.total,
  }));

  const distributionData = [
    {
      name: 'Present (P)',
      value: kpis.present,
      color: STATUS_META.P.chartColor,
    },
    {
      name: 'Absent (A)',
      value: kpis.absent,
      color: STATUS_META.A.chartColor,
    },
    {
      name: 'Internship Placed (PL)',
      value: kpis.placed,
      color: STATUS_META.PL.chartColor,
    },
    {
      name: 'Official Engagement (E)',
      value: kpis.engagement,
      color: STATUS_META.E.chartColor,
    },
    {
      name: 'Late (L)',
      value: kpis.late,
      color: STATUS_META.L.chartColor,
    },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KPICard
          label="Total Registered Students"
          value={kpis.totalStudents}
          subtext={`Across ${kpis.totalSubjects} active subjects`}
          icon={Users}
          tone="blue"
        />
        <KPICard
          label="Present Marks (P)"
          value={kpis.present}
          subtext={`${kpis.overallPercentage.toFixed(1)}% weighted campus rate`}
          icon={UserCheck}
          tone="emerald"
        />
        <KPICard
          label="Absent Marks (A)"
          value={kpis.absent}
          subtext={`${kpis.totalRecords} total logged entries`}
          icon={UserX}
          tone="rose"
        />
        <KPICard
          label="Late Marks (L)"
          value={kpis.late}
          subtext={`${kpis.placed} PL · ${kpis.engagement} Engaged`}
          icon={Clock}
          tone="amber"
        />
        <KPICard
          label={`Below ${threshold}% Threshold`}
          value={kpis.belowThresholdCount}
          subtext={
            kpis.belowThresholdCount > 0
              ? 'Requires immediate advisor review'
              : 'All students meet threshold'
          }
          icon={AlertTriangle}
          tone={kpis.belowThresholdCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Configurable Threshold & Attendance Credit Rules Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Configurable Alert Threshold & Credit Rules
            </h2>
            <p className="text-xs text-slate-500">
              Adjust the minimum attendance percentage threshold and choose which
              special statuses count toward attended classes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-xs font-semibold text-slate-700">
                Alert Below:
              </span>
              <input
                type="range"
                min={25}
                max={90}
                step={5}
                value={threshold}
                onChange={(e) =>
                  dispatch(setAttendanceThreshold(Number(e.target.value)))
                }
                className="h-1.5 w-28 cursor-pointer accent-blue-600"
              />
              <span className="w-10 text-right font-mono text-sm font-bold text-blue-700">
                {threshold}%
              </span>
              <div className="flex gap-1">
                {[45, 65, 75].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => dispatch(setAttendanceThreshold(preset))}
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold transition ${
                      threshold === preset
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1.5 font-medium text-indigo-800">
                <input
                  type="checkbox"
                  checked={rules.countPlacementAsPresent}
                  onChange={(e) =>
                    dispatch(
                      setAttendanceRule({
                        key: 'countPlacementAsPresent',
                        value: e.target.checked,
                      })
                    )
                  }
                  className="rounded accent-indigo-600"
                />
                <Briefcase className="h-3.5 w-3.5" />
                Count PL
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-1.5 font-medium text-sky-800">
                <input
                  type="checkbox"
                  checked={rules.countEngagementAsPresent}
                  onChange={(e) =>
                    dispatch(
                      setAttendanceRule({
                        key: 'countEngagementAsPresent',
                        value: e.target.checked,
                      })
                    )
                  }
                  className="rounded accent-sky-600"
                />
                <Award className="h-3.5 w-3.5" />
                Count E
              </label>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 font-medium text-amber-800">
                <input
                  type="checkbox"
                  checked={rules.countLateAsPresent}
                  onChange={(e) =>
                    dispatch(
                      setAttendanceRule({
                        key: 'countLateAsPresent',
                        value: e.target.checked,
                      })
                    )
                  }
                  className="rounded accent-amber-600"
                />
                <Clock className="h-3.5 w-3.5" />
                Count L
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Attendance Percentage by Subject
              </h2>
              <p className="text-xs text-slate-500">
                Dashed threshold line marks the configured {threshold}% minimum
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('reports'))}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Full Analytics
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={subjectChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="code"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 12, fill: '#475569' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                />
                <Tooltip
                  formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Attendance']}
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
                  strokeDasharray="5 5"
                  label={{
                    value: `${threshold}% Min`,
                    position: 'right',
                    fill: '#ef4444',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {subjectChartData.map((entry) => (
                    <Cell
                      key={entry.code}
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

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="font-display text-base font-bold text-slate-900">
            Status Breakdown
          </h2>
          <p className="text-xs text-slate-500">
            Distribution of P, A, PL, E, and L marks
          </p>
          <div className="mt-2 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {distributionData.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {distributionData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-600">{item.name}</span>
                </div>
                <span className="font-mono font-semibold text-slate-800">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Split: Low-Attendance Watchlist + Recent Class Sessions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Below Threshold Watchlist */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-rose-600" />
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Students Below {threshold}% Threshold
                </h2>
                <p className="text-xs text-slate-500">
                  Automated watchlist computed via memoized Redux selectors
                </p>
              </div>
            </div>
            <span className="rounded-full bg-rose-50 px-2.5 py-1 font-mono text-xs font-bold text-rose-700">
              {belowThreshold.length} flagged
            </span>
          </div>

          {belowThreshold.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <CheckCircle2 className="h-9 w-9 text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                No students below {threshold}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                All registered students currently satisfy the configured
                attendance threshold.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {belowThreshold.map((item) => (
                <div
                  key={item.student.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {item.student.studentId}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {item.student.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.student.department} · Sem {item.student.semester} Sec{' '}
                      {item.student.section} · {item.attended}/{item.total}{' '}
                      attended ({item.absent} absent)
                    </p>
                  </div>
                  <PercentageBadge
                    percentage={item.percentage}
                    threshold={threshold}
                    total={item.total}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Class Sessions */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4.5 w-4.5 text-blue-600" />
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Recent Class Sessions
                </h2>
                <p className="text-xs text-slate-500">
                  Click any session to review or update attendance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => dispatch(setActiveTab('attendance'))}
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Take Attendance
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentSessions.map((row) => (
              <button
                key={`${row.date}-${row.subjectId}-${row.section}`}
                type="button"
                onClick={() => {
                  dispatch(setSessionDate(row.date));
                  dispatch(setSessionSemester(row.semester));
                  dispatch(setSessionSection(row.section));
                  dispatch(setSessionSubjectId(row.subjectId));
                  dispatch(setActiveTab('attendance'));
                }}
                className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {row.subjectCode}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {row.subjectName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {row.date} · Sem {row.semester} Sec {row.section} ·{' '}
                    {row.present}P / {row.absent}A / {row.placed}PL /{' '}
                    {row.engagement}E / {row.late}L
                  </p>
                </div>
                <PercentageBadge
                  percentage={row.percentage}
                  threshold={threshold}
                  total={row.total}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
