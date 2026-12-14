import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_ATTENDANCE_RULES,
  DEFAULT_ATTENDANCE_THRESHOLD,
} from '../../constants/attendance';
import type {
  AppTab,
  AttendanceRules,
  FiltersState,
  ReportPeriod,
} from '../../types/attendance';

export const initialFiltersState: FiltersState = {
  activeTab: 'dashboard',
  studentSearch: '',
  departmentFilter: 'ALL',
  semesterFilter: 'ALL',
  sectionFilter: 'ALL',
  sessionDate: '2026-12-14',
  sessionSemester: 5,
  sessionSection: 'A',
  sessionSubjectId: 'sub_cs501',
  attendanceThreshold: DEFAULT_ATTENDANCE_THRESHOLD,
  rules: { ...DEFAULT_ATTENDANCE_RULES },
  reportPeriod: 'daily',
  reportStudentId: 'ALL',
  reportSubjectId: 'ALL',
  reportSemester: 'ALL',
  reportStartDate: '2026-11-01',
  reportEndDate: '2026-12-31',
  reportMonth: 'ALL',
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState: initialFiltersState,
  reducers: {
    setActiveTab(state, action: PayloadAction<AppTab>) {
      state.activeTab = action.payload;
    },
    setStudentSearch(state, action: PayloadAction<string>) {
      state.studentSearch = action.payload;
    },
    setDepartmentFilter(state, action: PayloadAction<string>) {
      state.departmentFilter = action.payload;
    },
    setSemesterFilter(state, action: PayloadAction<number | 'ALL'>) {
      state.semesterFilter = action.payload;
    },
    setSectionFilter(state, action: PayloadAction<string>) {
      state.sectionFilter = action.payload;
    },
    resetDirectoryFilters(state) {
      state.studentSearch = '';
      state.departmentFilter = 'ALL';
      state.semesterFilter = 'ALL';
      state.sectionFilter = 'ALL';
    },
    setSessionDate(state, action: PayloadAction<string>) {
      state.sessionDate = action.payload;
    },
    setSessionSemester(state, action: PayloadAction<number>) {
      state.sessionSemester = action.payload;
    },
    setSessionSection(state, action: PayloadAction<string>) {
      state.sessionSection = action.payload;
    },
    setSessionSubjectId(state, action: PayloadAction<string>) {
      state.sessionSubjectId = action.payload;
    },
    setAttendanceThreshold(state, action: PayloadAction<number>) {
      const clamped = Math.min(100, Math.max(0, Math.round(action.payload)));
      state.attendanceThreshold = clamped;
    },
    setAttendanceRule(
      state,
      action: PayloadAction<{ key: keyof AttendanceRules; value: boolean }>
    ) {
      state.rules[action.payload.key] = action.payload.value;
    },
    setReportPeriod(state, action: PayloadAction<ReportPeriod>) {
      state.reportPeriod = action.payload;
    },
    setReportStudentId(state, action: PayloadAction<string>) {
      state.reportStudentId = action.payload;
    },
    setReportSubjectId(state, action: PayloadAction<string>) {
      state.reportSubjectId = action.payload;
    },
    setReportSemester(state, action: PayloadAction<number | 'ALL'>) {
      state.reportSemester = action.payload;
    },
    setReportStartDate(state, action: PayloadAction<string>) {
      state.reportStartDate = action.payload;
    },
    setReportEndDate(state, action: PayloadAction<string>) {
      state.reportEndDate = action.payload;
    },
    setReportMonth(state, action: PayloadAction<string>) {
      state.reportMonth = action.payload;
    },
    resetReportFilters(state) {
      state.reportStudentId = 'ALL';
      state.reportSubjectId = 'ALL';
      state.reportSemester = 'ALL';
      state.reportStartDate = '2026-11-01';
      state.reportEndDate = '2026-12-31';
      state.reportMonth = '2026-12';
    },
  },
});

export const {
  setActiveTab,
  setStudentSearch,
  setDepartmentFilter,
  setSemesterFilter,
  setSectionFilter,
  resetDirectoryFilters,
  setSessionDate,
  setSessionSemester,
  setSessionSection,
  setSessionSubjectId,
  setAttendanceThreshold,
  setAttendanceRule,
  setReportPeriod,
  setReportStudentId,
  setReportSubjectId,
  setReportSemester,
  setReportStartDate,
  setReportEndDate,
  setReportMonth,
  resetReportFilters,
} = filtersSlice.actions;

export default filtersSlice.reducer;
