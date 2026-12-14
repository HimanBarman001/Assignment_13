import type { AttendanceRules, AttendanceStatus } from '../types/attendance';

export const DEPARTMENTS = ['CSE', 'ECE', 'IT', 'AI & DS', 'ME'] as const;

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const SECTIONS = ['A', 'B', 'C'] as const;

export const DEFAULT_ATTENDANCE_THRESHOLD = 45;

export const DEFAULT_ATTENDANCE_RULES: AttendanceRules = {
  countPlacementAsPresent: true,
  countEngagementAsPresent: true,
  countLateAsPresent: true,
};

export const STORAGE_KEY = 'attendx_redux_store_v1';

export const API_STORAGE_KEY = 'attendx_mock_api_db_v1';

export const STATUS_META: Record<
  AttendanceStatus,
  {
    code: AttendanceStatus;
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    buttonActiveClass: string;
    chartColor: string;
  }
> = {
  P: {
    code: 'P',
    label: 'Present',
    shortLabel: 'Present',
    description: 'Student attended the scheduled session in person.',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    buttonActiveClass: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    chartColor: '#10b981',
  },
  A: {
    code: 'A',
    label: 'Absent',
    shortLabel: 'Absent',
    description: 'Student was absent without authorized placement or engagement.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    buttonActiveClass: 'bg-rose-600 text-white border-rose-600 shadow-sm',
    chartColor: '#ef4444',
  },
  PL: {
    code: 'PL',
    label: 'Internship Placed',
    shortLabel: 'Placed (PL)',
    description: 'Student is placed on an approved college internship program.',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    buttonActiveClass: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
    chartColor: '#6366f1',
  },
  E: {
    code: 'E',
    label: 'Official Engagement',
    shortLabel: 'Engaged (E)',
    description: 'Student represented the college in an official event or duty.',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    buttonActiveClass: 'bg-sky-600 text-white border-sky-600 shadow-sm',
    chartColor: '#0ea5e9',
  },
  L: {
    code: 'L',
    label: 'Late',
    shortLabel: 'Late',
    description: 'Student arrived after roll call and was marked late.',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    buttonActiveClass: 'bg-amber-500 text-white border-amber-500 shadow-sm',
    chartColor: '#f59e0b',
  },
};

export const MARKING_STATUS_ORDER: AttendanceStatus[] = ['P', 'A', 'PL', 'E', 'L'];
