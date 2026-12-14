import type { Middleware } from '@reduxjs/toolkit';
import type {
  ActionLogEntry,
  AttendanceState,
  FiltersState,
  MonitorState,
  StudentsState,
} from '../../types/attendance';
import {
  calculateAttendancePercentage,
  countStatuses,
  createId,
} from '../../utils/attendanceCalculations';
import {
  recordActionLog,
  setBelowThresholdAlertCount,
} from '../slices/monitorSlice';

interface MonitoredRoot {
  students: StudentsState;
  attendance: AttendanceState;
  filters: FiltersState;
  monitor: MonitorState;
}

function summarizeAction(
  type: string,
  prevState: MonitoredRoot,
  nextState: MonitoredRoot
): { level: ActionLogEntry['level']; summary: string } {
  if (type.endsWith('/rejected')) {
    return {
      level: 'error',
      summary: `Async action failed: ${type}`,
    };
  }
  if (
    nextState.attendance.duplicateAttemptsBlocked >
    prevState.attendance.duplicateAttemptsBlocked
  ) {
    return {
      level: 'warn',
      summary:
        nextState.attendance.lastDuplicateWarning ??
        'Duplicate attendance entry blocked',
    };
  }
  if (type.endsWith('/fulfilled')) {
    return {
      level: 'success',
      summary: `Async operation succeeded: ${type}`,
    };
  }
  if (type.startsWith('attendance/')) {
    return {
      level: 'info',
      summary: `Attendance state updated (${nextState.attendance.records.length} records)`,
    };
  }
  if (type.startsWith('students/')) {
    return {
      level: 'info',
      summary: `Student directory updated (${nextState.students.items.length} students)`,
    };
  }
  if (type.startsWith('filters/')) {
    return {
      level: 'info',
      summary: `Filter / session updated (${type.replace('filters/', '')})`,
    };
  }
  return {
    level: 'info',
    summary: `Dispatched ${type}`,
  };
}

function safePayloadPreview(payload: unknown): string | undefined {
  if (payload === undefined) return undefined;
  try {
    const serialized = JSON.stringify(payload);
    if (!serialized) return undefined;
    return serialized.length > 140
      ? `${serialized.slice(0, 137)}...`
      : serialized;
  } catch {
    return '[unserializable payload]';
  }
}

function countBelowThreshold(state: MonitoredRoot): number {
  const threshold = state.filters.attendanceThreshold;
  const rules = state.filters.rules;
  const recordsByStudent = new Map<string, typeof state.attendance.records>();

  for (const record of state.attendance.records) {
    const list = recordsByStudent.get(record.studentId);
    if (list) {
      list.push(record);
    } else {
      recordsByStudent.set(record.studentId, [record]);
    }
  }

  let belowCount = 0;
  for (const student of state.students.items) {
    const records = recordsByStudent.get(student.id) ?? [];
    if (records.length === 0) continue;
    const counts = countStatuses(records, rules);
    const pct = calculateAttendancePercentage(counts.attended, counts.total);
    if (pct < threshold) {
      belowCount += 1;
    }
  }
  return belowCount;
}

/**
 * Custom Redux middleware that logs dispatched actions, times state transitions,
 * records duplicate-guard warnings, and monitors threshold alerts.
 */
export const actionLoggerMiddleware: Middleware =
  (storeApi) => (next) => (action) => {
    const typedAction = action as { type?: string; payload?: unknown };
    const actionType = typedAction?.type ?? 'unknown';

    if (actionType.startsWith('monitor/')) {
      return next(action);
    }

    const prevState = storeApi.getState() as MonitoredRoot;
    const start =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const result = next(action);
    const end =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const nextState = storeApi.getState() as MonitoredRoot;

    const { level, summary } = summarizeAction(actionType, prevState, nextState);
    const durationMs = Math.max(0, Math.round((end - start) * 100) / 100);

    const entry: ActionLogEntry = {
      id: createId('log'),
      type: actionType,
      timestamp: new Date().toISOString(),
      durationMs,
      level,
      summary,
      payloadPreview: safePayloadPreview(typedAction.payload),
    };

    if (
      typeof console !== 'undefined' &&
      typeof console.debug === 'function' &&
      import.meta.env?.DEV &&
      import.meta.env?.MODE !== 'test'
    ) {
      console.debug(`[Redux:${level.toUpperCase()}] ${actionType}`, {
        durationMs,
        summary,
      });
    }

    storeApi.dispatch(recordActionLog(entry));

    if (
      actionType.startsWith('attendance/') ||
      actionType.startsWith('students/') ||
      actionType.startsWith('filters/') ||
      actionType.startsWith('campus/')
    ) {
      const belowCount = countBelowThreshold(nextState);
      if (belowCount !== nextState.monitor.belowThresholdAlertCount) {
        storeApi.dispatch(setBelowThresholdAlertCount(belowCount));
      }
    }

    return result;
  };
