import { useState } from 'react';
import {
  Eye,
  FilterX,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { DEPARTMENTS, SECTIONS, SEMESTERS } from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAllAttendanceRecords,
  selectAttendanceRules,
  selectAttendanceThreshold,
  selectFilteredStudents,
  selectFilters,
  selectStudentSummaryMap,
  selectSubjectsById,
} from '../../store/selectors';
import {
  resetDirectoryFilters,
  setDepartmentFilter,
  setSectionFilter,
  setSemesterFilter,
  setStudentSearch,
} from '../../store/slices/filtersSlice';
import { deleteStudentThunk } from '../../store/slices/studentsSlice';
import type { Student } from '../../types/attendance';
import {
  calculateAttendancePercentage,
  countStatuses,
} from '../../utils/attendanceCalculations';
import { PercentageBadge, StatusBadge } from '../common/StatusBadge';
import { StudentModal } from './StudentModal';

export function StudentsView() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector(selectFilters);
  const students = useAppSelector(selectFilteredStudents);
  const summaries = useAppSelector(selectStudentSummaryMap);
  const subjectsById = useAppSelector(selectSubjectsById);
  const allRecords = useAppSelector(selectAllAttendanceRecords);
  const threshold = useAppSelector(selectAttendanceThreshold);
  const rules = useAppSelector(selectAttendanceRules);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [inspectStudent, setInspectStudent] = useState<Student | null>(null);

  const handleOpenAdd = () => {
    setEditingStudent(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setModalOpen(true);
  };

  const handleDelete = (student: Student) => {
    if (
      window.confirm(
        `Delete ${student.name} (${student.studentId}) and remove their attendance records?`
      )
    ) {
      dispatch(deleteStudentThunk(student.id));
      if (inspectStudent?.id === student.id) {
        setInspectStudent(null);
      }
    }
  };

  const hasActiveFilters =
    filters.studentSearch !== '' ||
    filters.departmentFilter !== 'ALL' ||
    filters.semesterFilter !== 'ALL' ||
    filters.sectionFilter !== 'ALL';

  const inspectedRecords = inspectStudent
    ? allRecords
        .filter((r) => r.studentId === inspectStudent.id)
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const inspectedSubjectStats = inspectStudent
    ? inspectStudent.subjectIds.map((subId) => {
        const sub = subjectsById[subId];
        const subRecords = inspectedRecords.filter((r) => r.subjectId === subId);
        const counts = countStatuses(subRecords, rules);
        return {
          subId,
          code: sub?.code ?? subId,
          name: sub?.name ?? 'Subject',
          ...counts,
          percentage: calculateAttendancePercentage(counts.attended, counts.total),
        };
      })
    : [];

  return (
    <div className="space-y-5">
      {/* Search & Multi-filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by ID or Name..."
                value={filters.studentSearch}
                onChange={(e) => dispatch(setStudentSearch(e.target.value))}
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by Department"
              value={filters.departmentFilter}
              onChange={(e) => dispatch(setDepartmentFilter(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Semester"
              value={filters.semesterFilter}
              onChange={(e) =>
                dispatch(
                  setSemesterFilter(
                    e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                  )
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="ALL">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Section"
              value={filters.sectionFilter}
              onChange={(e) => dispatch(setSectionFilter(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="ALL">All Sections</option>
              {SECTIONS.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => dispatch(resetDirectoryFilters())}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <FilterX className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Add Student
            </button>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Registered Students ({students.length})
            </h2>
            <p className="text-xs text-slate-500">
              Click the eye icon to view per-student attendance history and
              subject breakdown
            </p>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <UserPlus className="h-9 w-9 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No matching student records
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search query or filters, or register a new student.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Name & Email</th>
                  <th className="px-4 py-3">Dept / Sem / Sec</th>
                  <th className="px-4 py-3">Subjects</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {students.map((student) => {
                  const summary = summaries[student.id];
                  return (
                    <tr
                      key={student.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-blue-700">
                        {student.studentId}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {student.name}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <Mail className="h-3 w-3" />
                          {student.email}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {student.department}
                        </span>{' '}
                        <span className="text-slate-600">
                          Sem {student.semester} · Sec {student.section}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {student.subjectIds.length === 0 ? (
                            <span className="text-xs text-slate-400">
                              None assigned
                            </span>
                          ) : (
                            student.subjectIds.map((id) => (
                              <span
                                key={id}
                                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700"
                              >
                                {subjectsById[id]?.code ?? id}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <PercentageBadge
                            percentage={summary?.percentage ?? 0}
                            threshold={threshold}
                            total={summary?.total ?? 0}
                          />
                          {summary && summary.total > 0 && (
                            <span className="font-mono text-xs text-slate-500">
                              ({summary.attended}/{summary.total})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectStudent(student)}
                            title="View Attendance Summary"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(student)}
                            title="Edit Student"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(student)}
                            title="Delete Student"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Student Modal */}
      <StudentModal
        open={modalOpen}
        editingStudent={editingStudent}
        onClose={() => setModalOpen(false)}
      />

      {/* Student Detail Attendance Modal */}
      {inspectStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-700">
                    {inspectStudent.studentId}
                  </span>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {inspectStudent.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  {inspectStudent.department} · Semester{' '}
                  {inspectStudent.semester} Section {inspectStudent.section} ·{' '}
                  {inspectStudent.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[72vh] space-y-5 overflow-y-auto p-6">
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Subject-wise Attendance Breakdown
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {inspectedSubjectStats.map((stat) => (
                    <div
                      key={stat.subId}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-blue-700">
                          {stat.code}
                        </span>
                        <PercentageBadge
                          percentage={stat.percentage}
                          threshold={threshold}
                          total={stat.total}
                        />
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-800">
                        {stat.name}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {stat.attended}/{stat.total} attended · {stat.present}P{' '}
                        {stat.absent}A {stat.placed}PL {stat.engagement}E{' '}
                        {stat.late}L
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Attendance Log ({inspectedRecords.length} entries)
                </h4>
                {inspectedRecords.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                    No attendance records logged yet for this student.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {inspectedRecords.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-slate-800">
                            {rec.date}
                          </span>{' '}
                          <span className="text-slate-600">
                            · {subjectsById[rec.subjectId]?.code ?? rec.subjectId}{' '}
                            — {subjectsById[rec.subjectId]?.name ?? ''}
                          </span>
                          {rec.remarks && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Note: {rec.remarks}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={rec.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
