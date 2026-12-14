import type {
  AttendanceRecord,
  AttendanceRules,
  AttendanceStatus,
  StatusCounts,
} from '../types/attendance';
import { DEFAULT_ATTENDANCE_RULES } from '../constants/attendance';

/**
 * Generates a unique composite key for a student, subject, and date tuple.
 * Used to enforce the single-entry invariant and prevent duplicate attendance.
 */
export function getAttendanceKey(
  studentId: string,
  subjectId: string,
  date: string
): string {
  return `${studentId}::${subjectId}::${date}`;
}

/**
 * Removes duplicate attendance records for the same (studentId, subjectId, date),
 * retaining the most recently updated entry.
 */
export function deduplicateAttendanceRecords(
  records: AttendanceRecord[]
): AttendanceRecord[] {
  const map = new Map<string, AttendanceRecord>();
  for (const record of records) {
    const key = getAttendanceKey(record.studentId, record.subjectId, record.date);
    const existing = map.get(key);
    if (!existing || record.updatedAt >= existing.updatedAt) {
      map.set(key, record);
    }
  }
  return Array.from(map.values());
}

/**
 * Determines whether a given attendance status counts toward positive attendance.
 */
export function isStatusAttended(
  status: AttendanceStatus,
  rules: AttendanceRules = DEFAULT_ATTENDANCE_RULES
): boolean {
  switch (status) {
    case 'P':
      return true;
    case 'PL':
      return rules.countPlacementAsPresent;
    case 'E':
      return rules.countEngagementAsPresent;
    case 'L':
      return rules.countLateAsPresent;
    case 'A':
    default:
      return false;
  }
}

/**
 * Computes breakdown counts across a list of attendance records.
 */
export function countStatuses(
  records: AttendanceRecord[],
  rules: AttendanceRules = DEFAULT_ATTENDANCE_RULES
): StatusCounts {
  let present = 0;
  let absent = 0;
  let placed = 0;
  let engagement = 0;
  let late = 0;
  let attended = 0;

  for (const record of records) {
    switch (record.status) {
      case 'P':
        present += 1;
        break;
      case 'A':
        absent += 1;
        break;
      case 'PL':
        placed += 1;
        break;
      case 'E':
        engagement += 1;
        break;
      case 'L':
        late += 1;
        break;
    }
    if (isStatusAttended(record.status, rules)) {
      attended += 1;
    }
  }

  return {
    total: records.length,
    present,
    absent,
    placed,
    engagement,
    late,
    attended,
  };
}

/**
 * Calculates attendance percentage rounded to 1 decimal place.
 */
export function calculateAttendancePercentage(
  attended: number,
  total: number
): number {
  if (total <= 0) return 0;
  return Math.round((attended / total) * 1000) / 10;
}

/**
 * Formats YYYY-MM into a human-readable month label (e.g., "December 2026").
 */
export function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  const date = new Date(Date.UTC(year, monthIdx, 1));
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Creates a deterministic or unique record ID.
 */
export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
