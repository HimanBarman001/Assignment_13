import {
  DEFAULT_ATTENDANCE_RULES,
  DEFAULT_ATTENDANCE_THRESHOLD,
  STORAGE_KEY,
} from '../constants/attendance';
import { SEED_ATTENDANCE, SEED_STUDENTS, SEED_SUBJECTS } from '../data/seedData';
import type {
  AttendanceRecord,
  FiltersState,
  Student,
  Subject,
} from '../types/attendance';
import { deduplicateAttendanceRecords } from '../utils/attendanceCalculations';
import { initialFiltersState } from './slices/filtersSlice';

export interface PersistedSnapshot {
  version: 1;
  savedAt: string;
  students: Student[];
  subjects: Subject[];
  attendance: AttendanceRecord[];
  filters: Pick<
    FiltersState,
    | 'sessionDate'
    | 'sessionSemester'
    | 'sessionSection'
    | 'sessionSubjectId'
    | 'attendanceThreshold'
    | 'rules'
    | 'reportPeriod'
  >;
}

export function loadPersistedState(): {
  students: {
    items: Student[];
    status: 'idle';
    mutationStatus: 'idle';
    error: null;
    lastSyncedAt: string | null;
  };
  subjects: {
    items: Subject[];
    status: 'idle';
    error: null;
  };
  attendance: {
    records: AttendanceRecord[];
    status: 'idle';
    saveStatus: 'idle';
    error: null;
    lastSavedAt: string | null;
    duplicateAttemptsBlocked: number;
    lastDuplicateWarning: null;
  };
  filters: FiltersState;
} | undefined {
  if (typeof window === 'undefined' || !window.localStorage) {
    return undefined;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<PersistedSnapshot>;
    if (parsed.version !== 1) return undefined;

    const students = Array.isArray(parsed.students)
      ? parsed.students
      : SEED_STUDENTS;
    const subjects = Array.isArray(parsed.subjects)
      ? parsed.subjects
      : SEED_SUBJECTS;
    const attendance = Array.isArray(parsed.attendance)
      ? deduplicateAttendanceRecords(parsed.attendance)
      : deduplicateAttendanceRecords(SEED_ATTENDANCE);

    const savedFilters = parsed.filters;
    const filters: FiltersState = {
      ...initialFiltersState,
      sessionDate: savedFilters?.sessionDate ?? initialFiltersState.sessionDate,
      sessionSemester:
        savedFilters?.sessionSemester ?? initialFiltersState.sessionSemester,
      sessionSection:
        savedFilters?.sessionSection ?? initialFiltersState.sessionSection,
      sessionSubjectId:
        savedFilters?.sessionSubjectId ?? initialFiltersState.sessionSubjectId,
      attendanceThreshold:
        typeof savedFilters?.attendanceThreshold === 'number'
          ? savedFilters.attendanceThreshold
          : DEFAULT_ATTENDANCE_THRESHOLD,
      rules: savedFilters?.rules
        ? { ...DEFAULT_ATTENDANCE_RULES, ...savedFilters.rules }
        : { ...DEFAULT_ATTENDANCE_RULES },
      reportPeriod:
        savedFilters?.reportPeriod ?? initialFiltersState.reportPeriod,
    };

    return {
      students: {
        items: students,
        status: 'idle',
        mutationStatus: 'idle',
        error: null,
        lastSyncedAt: parsed.savedAt ?? null,
      },
      subjects: {
        items: subjects,
        status: 'idle',
        error: null,
      },
      attendance: {
        records: attendance,
        status: 'idle',
        saveStatus: 'idle',
        error: null,
        lastSavedAt: parsed.savedAt ?? null,
        duplicateAttemptsBlocked: 0,
        lastDuplicateWarning: null,
      },
      filters,
    };
  } catch {
    return undefined;
  }
}

export function savePersistedSnapshot(snapshot: PersistedSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearPersistedSnapshot(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
