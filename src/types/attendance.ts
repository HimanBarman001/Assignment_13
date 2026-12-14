export type AttendanceStatus = 'P' | 'A' | 'PL' | 'E' | 'L';

export type AsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export type AppTab =
  | 'dashboard'
  | 'attendance'
  | 'students'
  | 'subjects'
  | 'reports'
  | 'monitor';

export type ReportPeriod = 'daily' | 'monthly';

export interface Student {
  id: string;
  studentId: string;
  name: string;
  department: string;
  semester: number;
  section: string;
  email: string;
  subjectIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StudentInput {
  studentId: string;
  name: string;
  department: string;
  semester: number;
  section: string;
  email: string;
  subjectIds?: string[];
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
}

export interface SubjectInput {
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
}

export interface AttendanceRecord {
  id: string;
  studentId: string; // matches Student.id
  subjectId: string; // matches Subject.id
  semester: number;
  section: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
  updatedAt: string;
}

export interface AttendanceEntryInput {
  studentId: string;
  subjectId: string;
  semester: number;
  section: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceRules {
  countPlacementAsPresent: boolean;
  countEngagementAsPresent: boolean;
  countLateAsPresent: boolean;
}

export interface StatusCounts {
  total: number;
  present: number;
  absent: number;
  placed: number;
  engagement: number;
  late: number;
  attended: number;
}

export interface ClassSessionKPIs extends StatusCounts {
  registeredCount: number;
  markedCount: number;
  unmarkedCount: number;
  attendanceRate: number;
}

export interface StudentAttendanceSummary extends StatusCounts {
  student: Student;
  percentage: number;
  isBelowThreshold: boolean;
}

export interface SubjectAttendanceSummary extends StatusCounts {
  subject: Subject;
  percentage: number;
  uniqueDates: number;
  studentCount: number;
}

export interface DateAttendanceSummary extends StatusCounts {
  date: string;
  percentage: number;
  subjectCount: number;
}

export interface DailyReportRow extends StatusCounts {
  date: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  semester: number;
  section: string;
  percentage: number;
}

export interface MonthlyReportRow extends StatusCounts {
  month: string; // YYYY-MM
  monthLabel: string;
  sessionsCount: number;
  percentage: number;
}

export interface ActionLogEntry {
  id: string;
  type: string;
  timestamp: string;
  durationMs: number;
  level: 'info' | 'warn' | 'error' | 'success';
  summary: string;
  payloadPreview?: string;
}

export interface StudentsState {
  items: Student[];
  status: AsyncStatus;
  mutationStatus: AsyncStatus;
  error: string | null;
  lastSyncedAt: string | null;
}

export interface SubjectsState {
  items: Subject[];
  status: AsyncStatus;
  error: string | null;
}

export interface AttendanceState {
  records: AttendanceRecord[];
  status: AsyncStatus;
  saveStatus: AsyncStatus;
  error: string | null;
  lastSavedAt: string | null;
  duplicateAttemptsBlocked: number;
  lastDuplicateWarning: string | null;
}

export interface FiltersState {
  activeTab: AppTab;
  // Directory filters
  studentSearch: string;
  departmentFilter: string;
  semesterFilter: number | 'ALL';
  sectionFilter: string;
  // Attendance marking session
  sessionDate: string;
  sessionSemester: number;
  sessionSection: string;
  sessionSubjectId: string;
  // Threshold & Calculation rules
  attendanceThreshold: number;
  rules: AttendanceRules;
  // Report filters
  reportPeriod: ReportPeriod;
  reportStudentId: string;
  reportSubjectId: string;
  reportSemester: number | 'ALL';
  reportStartDate: string;
  reportEndDate: string;
  reportMonth: string;
}

export interface MonitorState {
  logs: ActionLogEntry[];
  simulateApiError: boolean;
  simulatedLatencyMs: number;
  totalActionsDispatched: number;
  belowThresholdAlertCount: number;
}
