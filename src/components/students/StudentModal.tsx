import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { DEPARTMENTS, SECTIONS, SEMESTERS } from '../../constants/attendance';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  selectAllSubjects,
  selectStudentsError,
  selectStudentsMutationStatus,
} from '../../store/selectors';
import {
  addStudentThunk,
  clearStudentError,
  updateStudentThunk,
} from '../../store/slices/studentsSlice';
import type { Student } from '../../types/attendance';

interface StudentModalProps {
  open: boolean;
  editingStudent: Student | null;
  onClose: () => void;
}

export function StudentModal({
  open,
  editingStudent,
  onClose,
}: StudentModalProps) {
  const dispatch = useAppDispatch();
  const subjects = useAppSelector(selectAllSubjects);
  const mutationStatus = useAppSelector(selectStudentsMutationStatus);
  const apiError = useAppSelector(selectStudentsError);

  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState<string>('CSE');
  const [semester, setSemester] = useState<number>(5);
  const [section, setSection] = useState<string>('A');
  const [email, setEmail] = useState('');
  const [subjectIds, setSubjectIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    dispatch(clearStudentError());
    setValidationError(null);
    if (editingStudent) {
      setStudentId(editingStudent.studentId);
      setName(editingStudent.name);
      setDepartment(editingStudent.department);
      setSemester(editingStudent.semester);
      setSection(editingStudent.section);
      setEmail(editingStudent.email);
      setSubjectIds(editingStudent.subjectIds);
    } else {
      setStudentId('');
      setName('');
      setDepartment('CSE');
      setSemester(5);
      setSection('A');
      setEmail('');
      const autoSubjects = subjects
        .filter((s) => s.department === 'CSE' && s.semester === 5)
        .map((s) => s.id);
      setSubjectIds(autoSubjects);
    }
  }, [open, editingStudent, dispatch, subjects]);

  if (!open) return null;

  const handleDepartmentOrSemChange = (nextDept: string, nextSem: number) => {
    setDepartment(nextDept);
    setSemester(nextSem);
    if (!editingStudent) {
      const matching = subjects
        .filter((s) => s.department === nextDept && s.semester === nextSem)
        .map((s) => s.id);
      setSubjectIds(matching);
    }
  };

  const toggleSubject = (id: string) => {
    setSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim() || !name.trim() || !email.trim()) {
      setValidationError('Student ID, Name, and Email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setValidationError('Please enter a valid email address.');
      return;
    }
    setValidationError(null);

    const payload = {
      studentId: studentId.trim().toUpperCase(),
      name: name.trim(),
      department,
      semester,
      section,
      email: email.trim().toLowerCase(),
      subjectIds,
    };

    if (editingStudent) {
      const action = await dispatch(
        updateStudentThunk({ id: editingStudent.id, data: payload })
      );
      if (updateStudentThunk.fulfilled.match(action)) {
        onClose();
      }
    } else {
      const action = await dispatch(addStudentThunk(payload));
      if (addStudentThunk.fulfilled.match(action)) {
        onClose();
      }
    }
  };

  const isSubmitting = mutationStatus === 'loading';
  const relevantSubjects = subjects.filter(
    (s) => s.semester === semester || subjectIds.includes(s.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            {editingStudent ? 'Edit Student Record' : 'Add New Student'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {(validationError || apiError) && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {validationError || apiError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Student ID
              </label>
              <input
                type="text"
                placeholder="e.g. CS24-018"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                placeholder="e.g. Riya Sengupta"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department
              </label>
              <select
                value={department}
                onChange={(e) =>
                  handleDepartmentOrSemChange(e.target.value, semester)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) =>
                    handleDepartmentOrSemChange(
                      department,
                      Number(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      Sem {sem}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Section
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      Sec {sec}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <input
              type="email"
              placeholder="student@campus.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Registered Subjects (Semester {semester})
            </label>
            {relevantSubjects.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-3 text-xs text-slate-500">
                No subjects configured for Semester {semester} yet. You can add
                subjects in the Subjects tab.
              </p>
            ) : (
              <div className="grid max-h-36 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                {relevantSubjects.map((sub) => (
                  <label
                    key={sub.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md bg-white px-2.5 py-1.5 text-xs ring-1 ring-slate-200 hover:bg-blue-50/40"
                  >
                    <input
                      type="checkbox"
                      checked={subjectIds.includes(sub.id)}
                      onChange={() => toggleSubject(sub.id)}
                      className="rounded accent-blue-600"
                    />
                    <span className="font-mono font-semibold text-blue-700">
                      {sub.code}
                    </span>
                    <span className="truncate text-slate-700">{sub.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingStudent ? 'Save Changes' : 'Register Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
