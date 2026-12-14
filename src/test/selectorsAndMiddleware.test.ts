import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../constants/attendance';
import { createAppStore } from '../store';
import { loadPersistedState } from '../store/persistence';
import {
  selectBelowThresholdStudents,
  selectClassRegisteredStudents,
  selectClassSessionKPIs,
  selectDailyReportRows,
  selectFilteredReportRecords,
  selectFilteredStudents,
  selectMonthlyReportRows,
  selectStudentAttendanceSummaries,
  selectSubjectAttendanceSummaries,
} from '../store/selectors';
import {
  addAttendanceRecord,
  markStudentAttendance,
} from '../store/slices/attendanceSlice';
import {
  setAttendanceRule,
  setAttendanceThreshold,
  setDepartmentFilter,
  setReportEndDate,
  setReportSemester,
  setReportStartDate,
  setReportStudentId,
  setReportSubjectId,
  setSectionFilter,
  setSemesterFilter,
  setSessionSection,
  setSessionSemester,
  setSessionSubjectId,
  setStudentSearch,
} from '../store/slices/filtersSlice';

describe('Memoized selectors, middleware, and localStorage persistence', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('memoizes filtered students and supports search & multi-filter criteria', () => {
    const store = createAppStore();

    // Exact memoized reference stability when unrelated state changes
    const firstList = selectFilteredStudents(store.getState());
    store.dispatch(setAttendanceThreshold(50));
    const secondList = selectFilteredStudents(store.getState());
    expect(secondList).toBe(firstList);
    // Filter by CSE Sem 5 Sec A
    store.dispatch(setDepartmentFilter('CSE'));
    store.dispatch(setSemesterFilter(5));
    store.dispatch(setSectionFilter('A'));
    const cse5A = selectFilteredStudents(store.getState());
    expect(cse5A).toHaveLength(7);
    expect(cse5A.every((s) => s.department === 'CSE' && s.semester === 5 && s.section === 'A')).toBe(true);

    // Search by ID
    store.dispatch(setStudentSearch('CS24-002'));
    const byId = selectFilteredStudents(store.getState());
    expect(byId).toHaveLength(1);
    expect(byId[0].name).toBe('Ananya Iyer');

    // Search by Name
    store.dispatch(setStudentSearch('Aarav'));
    const byName = selectFilteredStudents(store.getState());
    expect(byName).toHaveLength(1);
    expect(byName[0].studentId).toBe('CS24-001');
    expect(firstList.length).toBeGreaterThan(cse5A.length);
  });

  it('selects class registered students and computes live KPI totals accurately', () => {
    const store = createAppStore();
    // Default session: 2026-12-14, Sem 5, Sec A, sub_cs501
    const roster = selectClassRegisteredStudents(store.getState());
    expect(roster).toHaveLength(7);

    const kpis = selectClassSessionKPIs(store.getState());
    expect(kpis.registeredCount).toBe(7);
    expect(kpis.present).toBe(3); // stu_01, stu_06, stu_07
    expect(kpis.absent).toBe(1); // stu_03
    expect(kpis.placed).toBe(1); // stu_02
    expect(kpis.engagement).toBe(1); // stu_04
    expect(kpis.late).toBe(1); // stu_05
    expect(kpis.unmarkedCount).toBe(0);

    // Switch session to CSE Sem 3 Sec A
    store.dispatch(setSessionSemester(3));
    store.dispatch(setSessionSection('A'));
    store.dispatch(setSessionSubjectId('sub_cs301'));
    const sem3Roster = selectClassRegisteredStudents(store.getState());
    expect(sem3Roster).toHaveLength(3);
  });

  it('calculates attendance percentages and flags students below configurable threshold', () => {
    const store = createAppStore();
    const summaries = selectStudentAttendanceSummaries(store.getState());

    const rohan = summaries.find((s) => s.student.id === 'stu_03');
    // stu_03 has 3 attended out of 15 total (CS501: 2/8, CS502: 1/4, CS503: 1/3 -> 4/15 = 26.7%)
    expect(rohan).toBeDefined();
    expect(rohan!.percentage).toBeLessThan(45);
    expect(rohan!.isBelowThreshold).toBe(true);

    const below45 = selectBelowThresholdStudents(store.getState());
    const belowIds = below45.map((s) => s.student.id);
    expect(belowIds).toContain('stu_03');
    expect(belowIds).toContain('stu_05');
    expect(belowIds).toContain('stu_10');
    expect(belowIds).toContain('stu_15');

    // Raising threshold to 80% increases flagged count
    store.dispatch(setAttendanceThreshold(80));
    const below80 = selectBelowThresholdStudents(store.getState());
    expect(below80.length).toBeGreaterThan(below45.length);

    // Toggling PL credit off reduces Ananya (stu_02)'s percentage
    const ananyaWithPL = selectStudentAttendanceSummaries(store.getState()).find(
      (s) => s.student.id === 'stu_02'
    );
    store.dispatch(
      setAttendanceRule({ key: 'countPlacementAsPresent', value: false })
    );
    const ananyaWithoutPL = selectStudentAttendanceSummaries(
      store.getState()
    ).find((s) => s.student.id === 'stu_02');
    expect(ananyaWithoutPL!.percentage).toBeLessThan(ananyaWithPL!.percentage);
  });

  it('generates filtered daily, monthly, and subject summaries', () => {
    const store = createAppStore();

    const subjects = selectSubjectAttendanceSummaries(store.getState());
    expect(subjects.find((s) => s.subject.code === 'CS501')?.total).toBeGreaterThan(0);

    const monthly = selectMonthlyReportRows(store.getState());
    expect(monthly.map((m) => m.month)).toEqual(['2026-11', '2026-12']);

    // Filter reports by student stu_01, subject sub_cs501, semester 5, December date range
    store.dispatch(setReportStudentId('stu_01'));
    store.dispatch(setReportSubjectId('sub_cs501'));
    store.dispatch(setReportSemester(5));
    store.dispatch(setReportStartDate('2026-12-01'));
    store.dispatch(setReportEndDate('2026-12-31'));

    const filteredRecords = selectFilteredReportRecords(store.getState());
    expect(filteredRecords).toHaveLength(4); // Dec 1, 5, 10, 14
    const daily = selectDailyReportRows(store.getState());
    expect(daily).toHaveLength(4);
  });

  it('logs actions via middleware and persists state across refreshes', () => {
    const store = createAppStore();

    store.dispatch(
      markStudentAttendance({
        studentId: 'stu_01',
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'A',
        date: '2026-12-30',
        status: 'PL',
        remarks: 'Winter Internship',
      })
    );

    // Duplicate attempt logs a warning via actionLoggerMiddleware
    store.dispatch(
      addAttendanceRecord({
        studentId: 'stu_01',
        subjectId: 'sub_cs501',
        semester: 5,
        section: 'A',
        date: '2026-12-30',
        status: 'A',
      })
    );

    const logs = store.getState().monitor.logs;
    expect(logs.some((l) => l.level === 'warn')).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    // Simulate page refresh using loadPersistedState()
    const rehydratedStore = createAppStore(loadPersistedState());
    const persistedMark = rehydratedStore
      .getState()
      .attendance.records.find(
        (r) => r.studentId === 'stu_01' && r.date === '2026-12-30'
      );
    expect(persistedMark).toBeDefined();
    expect(persistedMark?.status).toBe('PL');
  });
});
