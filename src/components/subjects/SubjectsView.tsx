import { useState } from 'react';
import { BookOpen, Loader2, Plus, Trash2 } from 'lucide-react';
import { DEPARTMENTS, SEMESTERS } from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAttendanceThreshold,
  selectSubjectAttendanceSummaries,
  selectSubjectsError,
  selectSubjectsStatus,
} from '../../store/selectors';
import {
  clearSubjectError,
  createSubjectThunk,
  deleteSubject,
} from '../../store/slices/subjectsSlice';
import { PercentageBadge } from '../common/StatusBadge';

export function SubjectsView() {
  const dispatch = useAppDispatch();
  const subjectSummaries = useAppSelector(selectSubjectAttendanceSummaries);
  const subjectsStatus = useAppSelector(selectSubjectsStatus);
  const subjectsError = useAppSelector(selectSubjectsError);
  const threshold = useAppSelector(selectAttendanceThreshold);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState<string>('CSE');
  const [semester, setSemester] = useState<number>(5);
  const [credits, setCredits] = useState<number>(4);

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    dispatch(clearSubjectError());
    const action = await dispatch(
      createSubjectThunk({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        department,
        semester,
        credits,
      })
    );
    if (createSubjectThunk.fulfilled.match(action)) {
      setCode('');
      setName('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Subject Form */}
      <form
        onSubmit={handleAddSubject}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="mb-3 flex items-center gap-2">
          <BookOpen className="h-4.5 w-4.5 text-blue-600" />
          <h2 className="font-display text-base font-bold text-slate-900">
            Register New Subject
          </h2>
        </div>

        {subjectsError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {subjectsError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            placeholder="Code (e.g. CS504)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Subject Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none sm:col-span-2"
          />
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  Sem {sem}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={6}
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value || 3))}
              title="Credits"
              className="w-16 rounded-lg border border-slate-300 px-2 py-2 font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={subjectsStatus === 'loading'}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {subjectsStatus === 'loading' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add Subject
          </button>
        </div>
      </form>

      {/* Subjects Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjectSummaries.map((item) => (
          <div
            key={item.subject.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-blue-700">
                    {item.subject.code}
                  </span>
                  <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                    {item.subject.name}
                  </h3>
                </div>
                <PercentageBadge
                  percentage={item.percentage}
                  threshold={threshold}
                  total={item.total}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {item.subject.department} · Semester {item.subject.semester} ·{' '}
                {item.subject.credits} Credits
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
              <div className="font-mono">
                {item.uniqueDates} sessions · {item.studentCount} students ·{' '}
                {item.total} marks
              </div>
              <button
                type="button"
                onClick={() => dispatch(deleteSubject(item.subject.id))}
                title="Delete Subject"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
