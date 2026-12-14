import { describe, expect, it } from 'vitest';
import type { AttendanceRecord } from '../types/attendance';
import {
  calculateAttendancePercentage,
  countStatuses,
  deduplicateAttendanceRecords,
  getAttendanceKey,
  isStatusAttended,
} from '../utils/attendanceCalculations';
import { buildCsvContent, escapeCsvCell } from '../utils/csvExport';

describe('attendanceCalculations & csvExport', () => {
  it('evaluates status credit rules accurately', () => {
    const defaultRules = {
      countPlacementAsPresent: true,
      countEngagementAsPresent: true,
      countLateAsPresent: true,
    };
    expect(isStatusAttended('P', defaultRules)).toBe(true);
    expect(isStatusAttended('PL', defaultRules)).toBe(true);
    expect(isStatusAttended('E', defaultRules)).toBe(true);
    expect(isStatusAttended('L', defaultRules)).toBe(true);
    expect(isStatusAttended('A', defaultRules)).toBe(false);

    const strictRules = {
      countPlacementAsPresent: false,
      countEngagementAsPresent: false,
      countLateAsPresent: false,
    };
    expect(isStatusAttended('P', strictRules)).toBe(true);
    expect(isStatusAttended('PL', strictRules)).toBe(false);
    expect(isStatusAttended('E', strictRules)).toBe(false);
    expect(isStatusAttended('L', strictRules)).toBe(false);
  });

  it('counts all statuses and calculates percentages cleanly', () => {
    const records: AttendanceRecord[] = [
      {
        id: '1',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-01',
        status: 'P',
        updatedAt: '2026-12-01T10:00:00Z',
      },
      {
        id: '2',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-02',
        status: 'A',
        updatedAt: '2026-12-02T10:00:00Z',
      },
      {
        id: '3',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-03',
        status: 'PL',
        updatedAt: '2026-12-03T10:00:00Z',
      },
      {
        id: '4',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-04',
        status: 'E',
        updatedAt: '2026-12-04T10:00:00Z',
      },
      {
        id: '5',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-05',
        status: 'L',
        updatedAt: '2026-12-05T10:00:00Z',
      },
    ];

    const counts = countStatuses(records);
    expect(counts).toEqual({
      total: 5,
      present: 1,
      absent: 1,
      placed: 1,
      engagement: 1,
      late: 1,
      attended: 4,
    });
    expect(calculateAttendancePercentage(counts.attended, counts.total)).toBe(80);
    expect(calculateAttendancePercentage(0, 0)).toBe(0);
  });

  it('deduplicates records with identical student, subject, and date', () => {
    const records: AttendanceRecord[] = [
      {
        id: 'old',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-14',
        status: 'A',
        updatedAt: '2026-12-14T09:00:00Z',
      },
      {
        id: 'new',
        studentId: 's1',
        subjectId: 'sub1',
        semester: 5,
        section: 'A',
        date: '2026-12-14',
        status: 'P',
        updatedAt: '2026-12-14T11:00:00Z',
      },
    ];
    expect(getAttendanceKey('s1', 'sub1', '2026-12-14')).toBe('s1::sub1::2026-12-14');
    const deduped = deduplicateAttendanceRecords(records);
    expect(deduped).toHaveLength(1);
    expect(deduped[0].id).toBe('new');
    expect(deduped[0].status).toBe('P');
  });

  it('escapes and formats CSV payloads properly', () => {
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
    const csv = buildCsvContent(
      ['Student ID', 'Name', 'Notes'],
      [['CS24-001', 'Aarav, Sharma', 'Internship "FinOps"']]
    );
    expect(csv.startsWith('\uFEFFStudent ID,Name,Notes\r\n')).toBe(true);
    expect(csv).toContain('CS24-001,"Aarav, Sharma","Internship ""FinOps"""');
  });
});
