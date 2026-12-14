import type { Middleware } from '@reduxjs/toolkit';
import type {
  AttendanceState,
  FiltersState,
  StudentsState,
  SubjectsState,
} from '../../types/attendance';
import { savePersistedSnapshot } from '../persistence';

interface PersistableRoot {
  students: StudentsState;
  subjects: SubjectsState;
  attendance: AttendanceState;
  filters: FiltersState;
}

const PERSIST_PREFIXES = ['students/', 'subjects/', 'attendance/', 'filters/', 'campus/'];

/**
 * Custom Redux middleware that persists domain records and configuration
 * preferences to localStorage so suitable application data survives page refreshes.
 */
export const persistenceMiddleware: Middleware =
  (storeApi) => (next) => (action) => {
    const result = next(action);
    const typedAction = action as { type?: string };
    const actionType = typedAction?.type ?? '';

    if (
      actionType &&
      !actionType.startsWith('monitor/') &&
      PERSIST_PREFIXES.some((prefix) => actionType.startsWith(prefix)) &&
      !actionType.endsWith('/pending')
    ) {
      const state = storeApi.getState() as PersistableRoot;
      savePersistedSnapshot({
        version: 1,
        savedAt: new Date().toISOString(),
        students: state.students.items,
        subjects: state.subjects.items,
        attendance: state.attendance.records,
        filters: {
          sessionDate: state.filters.sessionDate,
          sessionSemester: state.filters.sessionSemester,
          sessionSection: state.filters.sessionSection,
          sessionSubjectId: state.filters.sessionSubjectId,
          attendanceThreshold: state.filters.attendanceThreshold,
          rules: state.filters.rules,
          reportPeriod: state.filters.reportPeriod,
        },
      });
    }

    return result;
  };
