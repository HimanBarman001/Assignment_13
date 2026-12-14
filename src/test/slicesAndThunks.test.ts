import { beforeEach, describe, expect, it } from 'vitest';
import { createAppStore } from '../store';
import {
  addAttendanceRecord,
  markClassBulkAttendance,
  markStudentAttendance,
  saveAttendanceSessionThunk,
  updateAttendanceRecord,
} from '../store/slices/attendanceSlice';
import {
  setAttendanceThreshold,
  setDepartmentFilter,
  setStudentSearch,
} from '../store/slices/filtersSlice';
import {
  setSimulateApiError,
  setSimulatedLatencyMs,
} from '../store/slices/monitorSlice';
import {
  addStudent,
  addStudentThunk,
  deleteStudent,
  updateStudent,
} from '../store/slices/studentsSlice';
import { addSubject } from '../store/slices/subjectsSlice';

describe('Redux slices, duplicate prevention, and async thunks', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('handles student CRUD and cleans up attendance via extraReducers on delete', () => {
    const store = createAppStore();
    const initialCount = store.getState().students.items.length;

    store.dispatch(
      addStudent({
        studentId: 'CS24-999',
        name: 'Test Learner',
        department: 'CSE',
        semester: 5,
        section: 'A',
        email: 'test.learner@campus.edu',
        subjectIds: ['sub_cs501'],
      })
    );

    const added = store
      .getState()
      .students.items.find((s) => s.studentId === 'CS24-999');
    expect(added).toBeDefined();
    expect(store.getState().students.items).toHaveLength(initialCount + 1);

    // Edit student
    store.dispatch(
      updateStudent({
        id: added!.id,
        data: { name: 'Test Learner Updated', section: 'B' },
      })
    );
    const updated = store
      .getState()
      .students.items.find((s) => s.id === added!.id);
    expect(updated?.name).toBe('Test Learner Updated');
    expect(updated?.section).toBe('B');

    // Mark attendance for new student then delete student
    store.dispatch(
      markStudentAttendance({
        studentId: added!.id,
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'B',
        date: '2026-12-14',
        status: 'PL',
      })
    );
    expect(
      store
        .getState()
        .attendance.records.some((r) => r.studentId === added!.id)
    ).toBe(true);

    store.dispatch(deleteStudent(added!.id));
    expect(store.getState().students.items).toHaveLength(initialCount);
    expect(
      store
        .getState()
        .attendance.records.some((r) => r.studentId === added!.id)
    ).toBe(false);
  });

  it('prevents duplicate attendance entries for the same student, subject, and date', () => {
    const store = createAppStore();
    const freshDate = '2026-12-20';

    store.dispatch(
      addAttendanceRecord({
        studentId: 'stu_01',
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'A',
        date: freshDate,
        status: 'P',
      })
    );
    const countAfterFirst = store.getState().attendance.records.length;

    // Attempt duplicate insert for same student + subject + date
    store.dispatch(
      addAttendanceRecord({
        studentId: 'stu_01',
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'A',
        date: freshDate,
        status: 'A',
      })
    );

    expect(store.getState().attendance.records).toHaveLength(countAfterFirst);
    expect(store.getState().attendance.duplicateAttemptsBlocked).toBe(1);
    expect(store.getState().attendance.lastDuplicateWarning).toContain(
      'Duplicate entry blocked'
    );

    // Upsert via markStudentAttendance updates in-place without duplicating
    store.dispatch(
      markStudentAttendance({
        studentId: 'stu_01',
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'A',
        date: freshDate,
        status: 'E',
        remarks: 'Tech Symposium',
      })
    );
    const matching = store
      .getState()
      .attendance.records.filter(
        (r) =>
          r.studentId === 'stu_01' &&
          r.subjectId === 'sub_cs501' &&
          r.date === freshDate
      );
    expect(matching).toHaveLength(1);
    expect(matching[0].status).toBe('E');
    expect(matching[0].remarks).toBe('Tech Symposium');
  });

  it('supports bulk marking and record updates without duplicates', () => {
    const store = createAppStore();
    const date = '2026-12-22';

    store.dispatch(
      markClassBulkAttendance({
        entries: [
          {
            studentId: 'stu_01',
            subjectId: 'sub_cs501',
            semester: 5,
            section: 'A',
            date,
            status: 'P',
          },
          {
            studentId: 'stu_02',
            subjectId: 'sub_cs501',
            semester: 5,
            section: 'A',
            date,
            status: 'PL',
          },
        ],
      })
    );

    const created = store
      .getState()
      .attendance.records.find(
        (r) => r.studentId === 'stu_01' && r.date === date
      );
    expect(created).toBeDefined();

    store.dispatch(
      updateAttendanceRecord({
        id: created!.id,
        status: 'L',
        remarks: 'Bus delay',
      })
    );
    const updated = store
      .getState()
      .attendance.records.find((r) => r.id === created!.id);
    expect(updated?.status).toBe('L');
    expect(updated?.remarks).toBe('Bus delay');
  });

  it('manages subjects and filters slices cleanly', () => {
    const store = createAppStore();
    const before = store.getState().subjects.items.length;

    store.dispatch(
      addSubject({
        code: 'CS599',
        name: 'Quantum Computing',
        department: 'CSE',
        semester: 5,
        credits: 3,
      })
    );
    expect(store.getState().subjects.items).toHaveLength(before + 1);

    store.dispatch(setStudentSearch('Aarav'));
    store.dispatch(setDepartmentFilter('CSE'));
    store.dispatch(setAttendanceThreshold(150));
    expect(store.getState().filters.studentSearch).toBe('Aarav');
    expect(store.getState().filters.departmentFilter).toBe('CSE');
    expect(store.getState().filters.attendanceThreshold).toBe(100);
  });

  it('handles async thunk loading, success, and failure states', async () => {
    const store = createAppStore();
    store.dispatch(setSimulatedLatencyMs(0));

    // Success flow for saveAttendanceSessionThunk
    const promise = store.dispatch(
      saveAttendanceSessionThunk([
        {
          studentId: 'stu_01',
          subjectId: 'sub_cs501',
          semester: 5,
          section: 'A',
          date: '2026-12-25',
          status: 'P',
        },
      ])
    );
    expect(store.getState().attendance.saveStatus).toBe('loading');
    await promise;
    expect(store.getState().attendance.saveStatus).toBe('succeeded');
    expect(store.getState().attendance.lastSavedAt).not.toBeNull();

    // Error flow when API fails
    store.dispatch(setSimulateApiError(true));
    await store.dispatch(
      addStudentThunk({
        studentId: 'CS24-777',
        name: 'Fail Case',
        department: 'CSE',
        semester: 5,
        section: 'A',
        email: 'fail@campus.edu',
      })
    );
    expect(store.getState().students.mutationStatus).toBe('failed');
    expect(store.getState().students.error).toContain('Simulated server error');
  });
});
