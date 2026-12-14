import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './index';
import type {
  AttendanceRecord,
  ClassSessionKPIs,
  DailyReportRow,
  DateAttendanceSummary,
  MonthlyReportRow,
  Student,
  StudentAttendanceSummary,
  Subject,
  SubjectAttendanceSummary,
} from '../types/attendance';
import {
  calculateAttendancePercentage,
  countStatuses,
  formatMonthLabel,
} from '../utils/attendanceCalculations';

// Base slice selectors
export const selectAllStudents = (state: RootState) => state.students.items;
export const selectStudentsStatus = (state: RootState) => state.students.status;
export const selectStudentsMutationStatus = (state: RootState) =>
  state.students.mutationStatus;
export const selectStudentsError = (state: RootState) => state.students.error;

export const selectAllSubjects = (state: RootState) => state.subjects.items;
export const selectSubjectsStatus = (state: RootState) => state.subjects.status;
export const selectSubjectsError = (state: RootState) => state.subjects.error;

export const selectAllAttendanceRecords = (state: RootState) =>
  state.attendance.records;
export const selectAttendanceStatus = (state: RootState) =>
  state.attendance.status;
export const selectAttendanceSaveStatus = (state: RootState) =>
  state.attendance.saveStatus;
export const selectAttendanceError = (state: RootState) =>
  state.attendance.error;
export const selectLastSavedAt = (state: RootState) =>
  state.attendance.lastSavedAt;
export const selectDuplicateWarning = (state: RootState) =>
  state.attendance.lastDuplicateWarning;
export const selectDuplicateAttemptsBlocked = (state: RootState) =>
  state.attendance.duplicateAttemptsBlocked;

export const selectFilters = (state: RootState) => state.filters;
export const selectStudentSearch = (state: RootState) =>
  state.filters.studentSearch;
export const selectDepartmentFilter = (state: RootState) =>
  state.filters.departmentFilter;
export const selectSemesterFilter = (state: RootState) =>
  state.filters.semesterFilter;
export const selectSectionFilter = (state: RootState) =>
  state.filters.sectionFilter;
export const selectSessionDate = (state: RootState) => state.filters.sessionDate;
export const selectSessionSemester = (state: RootState) =>
  state.filters.sessionSemester;
export const selectSessionSection = (state: RootState) =>
  state.filters.sessionSection;
export const selectSessionSubjectId = (state: RootState) =>
  state.filters.sessionSubjectId;
export const selectReportPeriod = (state: RootState) =>
  state.filters.reportPeriod;
export const selectReportStudentId = (state: RootState) =>
  state.filters.reportStudentId;
export const selectReportSubjectId = (state: RootState) =>
  state.filters.reportSubjectId;
export const selectReportSemester = (state: RootState) =>
  state.filters.reportSemester;
export const selectReportStartDate = (state: RootState) =>
  state.filters.reportStartDate;
export const selectReportEndDate = (state: RootState) =>
  state.filters.reportEndDate;
export const selectReportMonth = (state: RootState) => state.filters.reportMonth;
export const selectMonitorState = (state: RootState) => state.monitor;

export const selectAttendanceThreshold = (state: RootState) =>
  state.filters.attendanceThreshold;
export const selectAttendanceRules = (state: RootState) => state.filters.rules;

// Lookup maps
export const selectSubjectsById = createSelector(
  [selectAllSubjects],
  (subjects): Record<string, Subject> => {
    const map: Record<string, Subject> = {};
    for (const sub of subjects) {
      map[sub.id] = sub;
    }
    return map;
  }
);

export const selectStudentsById = createSelector(
  [selectAllStudents],
  (students): Record<string, Student> => {
    const map: Record<string, Student> = {};
    for (const stu of students) {
      map[stu.id] = stu;
    }
    return map;
  }
);

// Filtered student directory (Search by ID or Name + Department, Semester, Section)
export const selectFilteredStudents = createSelector(
  [
    selectAllStudents,
    selectStudentSearch,
    selectDepartmentFilter,
    selectSemesterFilter,
    selectSectionFilter,
  ],
  (
    students,
    studentSearch,
    departmentFilter,
    semesterFilter,
    sectionFilter
  ): Student[] => {
    const query = studentSearch.trim().toLowerCase();
    return students
      .filter((student) => {
        if (
          departmentFilter !== 'ALL' &&
          student.department !== departmentFilter
        ) {
          return false;
        }
        if (semesterFilter !== 'ALL' && student.semester !== semesterFilter) {
          return false;
        }
        if (sectionFilter !== 'ALL' && student.section !== sectionFilter) {
          return false;
        }
        if (query) {
          const matchesId = student.studentId.toLowerCase().includes(query);
          const matchesName = student.name.toLowerCase().includes(query);
          const matchesEmail = student.email.toLowerCase().includes(query);
          if (!matchesId && !matchesName && !matchesEmail) {
            return false;
          }
        }
        return true;
      })
      .slice()
      .sort((a, b) => a.studentId.localeCompare(b.studentId));
  }
);

// Subjects matching the currently selected class session semester
export const selectSessionSubjects = createSelector(
  [selectAllSubjects, selectSessionSemester],
  (subjects, sessionSemester): Subject[] =>
    subjects.filter((s) => s.semester === sessionSemester)
);

export const selectActiveSessionSubject = createSelector(
  [selectAllSubjects, selectSessionSubjects, selectSessionSubjectId],
  (allSubjects, semesterSubjects, sessionSubjectId): Subject | null => {
    const exact = semesterSubjects.find((s) => s.id === sessionSubjectId);
    if (exact) return exact;
    if (semesterSubjects.length > 0) return semesterSubjects[0];
    return allSubjects.find((s) => s.id === sessionSubjectId) ?? null;
  }
);

// Students registered for the selected class (Semester, Section, Subject)
export const selectClassRegisteredStudents = createSelector(
  [
    selectAllStudents,
    selectActiveSessionSubject,
    selectSessionSemester,
    selectSessionSection,
  ],
  (students, activeSubject, sessionSemester, sessionSection): Student[] => {
    return students
      .filter((student) => {
        if (student.semester !== sessionSemester) return false;
        if (student.section !== sessionSection) return false;
        if (!activeSubject) return true;
        if (student.subjectIds.length > 0) {
          return student.subjectIds.includes(activeSubject.id);
        }
        return student.department === activeSubject.department;
      })
      .slice()
      .sort((a, b) => a.studentId.localeCompare(b.studentId));
  }
);

// Map of existing attendance records for the active (date, subject) session keyed by student.id
export const selectSessionAttendanceByStudent = createSelector(
  [selectAllAttendanceRecords, selectActiveSessionSubject, selectSessionDate],
  (
    records,
    activeSubject,
    sessionDate
  ): Record<string, AttendanceRecord> => {
    const map: Record<string, AttendanceRecord> = {};
    if (!activeSubject) return map;
    for (const record of records) {
      if (
        record.date === sessionDate &&
        record.subjectId === activeSubject.id
      ) {
        map[record.studentId] = record;
      }
    }
    return map;
  }
);

// Live KPIs for the currently selected class session
export const selectClassSessionKPIs = createSelector(
  [
    selectClassRegisteredStudents,
    selectSessionAttendanceByStudent,
    selectAttendanceRules,
  ],
  (registeredStudents, sessionMap, rules): ClassSessionKPIs => {
    const sessionRecords = registeredStudents
      .map((stu) => sessionMap[stu.id])
      .filter((r): r is AttendanceRecord => Boolean(r));
    const counts = countStatuses(sessionRecords, rules);
    const registeredCount = registeredStudents.length;
    const markedCount = sessionRecords.length;
    const unmarkedCount = Math.max(0, registeredCount - markedCount);
    return {
      ...counts,
      registeredCount,
      markedCount,
      unmarkedCount,
      attendanceRate: calculateAttendancePercentage(counts.attended, markedCount),
    };
  }
);

// Group all attendance records by student.id (reusable memoized helper)
const selectRecordsByStudentId = createSelector(
  [selectAllAttendanceRecords],
  (records): Record<string, AttendanceRecord[]> => {
    const map: Record<string, AttendanceRecord[]> = {};
    for (const record of records) {
      if (!map[record.studentId]) {
        map[record.studentId] = [];
      }
      map[record.studentId].push(record);
    }
    return map;
  }
);

// Per-student attendance summary across all recorded classes
export const selectStudentAttendanceSummaries = createSelector(
  [
    selectAllStudents,
    selectRecordsByStudentId,
    selectAttendanceThreshold,
    selectAttendanceRules,
  ],
  (
    students,
    recordsByStudent,
    threshold,
    rules
  ): StudentAttendanceSummary[] => {
    return students
      .map((student) => {
        const records = recordsByStudent[student.id] ?? [];
        const counts = countStatuses(records, rules);
        const percentage = calculateAttendancePercentage(
          counts.attended,
          counts.total
        );
        return {
          student,
          ...counts,
          percentage,
          isBelowThreshold: counts.total > 0 && percentage < threshold,
        };
      })
      .sort((a, b) => a.student.studentId.localeCompare(b.student.studentId));
  }
);

export const selectStudentSummaryMap = createSelector(
  [selectStudentAttendanceSummaries],
  (summaries): Record<string, StudentAttendanceSummary> => {
    const map: Record<string, StudentAttendanceSummary> = {};
    for (const summary of summaries) {
      map[summary.student.id] = summary;
    }
    return map;
  }
);

// Students whose attendance falls strictly below the configurable threshold (e.g., 45%)
export const selectBelowThresholdStudents = createSelector(
  [selectStudentAttendanceSummaries],
  (summaries): StudentAttendanceSummary[] =>
    summaries
      .filter((s) => s.isBelowThreshold)
      .slice()
      .sort((a, b) => a.percentage - b.percentage)
);

// Overall system-wide KPIs
export const selectOverallCampusKPIs = createSelector(
  [
    selectAllStudents,
    selectAllSubjects,
    selectAllAttendanceRecords,
    selectBelowThresholdStudents,
    selectAttendanceRules,
  ],
  (students, subjects, records, belowThreshold, rules) => {
    const counts = countStatuses(records, rules);
    return {
      totalStudents: students.length,
      totalSubjects: subjects.length,
      totalRecords: records.length,
      belowThresholdCount: belowThreshold.length,
      overallPercentage: calculateAttendancePercentage(
        counts.attended,
        counts.total
      ),
      ...counts,
    };
  }
);

// Subject-wise attendance summaries (across all records)
export const selectSubjectAttendanceSummaries = createSelector(
  [selectAllSubjects, selectAllAttendanceRecords, selectAttendanceRules],
  (subjects, records, rules): SubjectAttendanceSummary[] => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    for (const r of records) {
      if (!grouped[r.subjectId]) grouped[r.subjectId] = [];
      grouped[r.subjectId].push(r);
    }

    return subjects.map((subject) => {
      const subRecords = grouped[subject.id] ?? [];
      const counts = countStatuses(subRecords, rules);
      const uniqueDates = new Set(subRecords.map((r) => r.date)).size;
      const studentCount = new Set(subRecords.map((r) => r.studentId)).size;
      return {
        subject,
        ...counts,
        percentage: calculateAttendancePercentage(counts.attended, counts.total),
        uniqueDates,
        studentCount,
      };
    });
  }
);

// Date-wise attendance summaries (across all records, sorted chronologically)
export const selectDateAttendanceSummaries = createSelector(
  [selectAllAttendanceRecords, selectAttendanceRules],
  (records, rules): DateAttendanceSummary[] => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    for (const r of records) {
      if (!grouped[r.date]) grouped[r.date] = [];
      grouped[r.date].push(r);
    }

    return Object.entries(grouped)
      .map(([date, dateRecords]) => {
        const counts = countStatuses(dateRecords, rules);
        const subjectCount = new Set(dateRecords.map((r) => r.subjectId)).size;
        return {
          date,
          ...counts,
          percentage: calculateAttendancePercentage(counts.attended, counts.total),
          subjectCount,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }
);

// Filtered attendance records for the Reports & Analytics engine
export const selectFilteredReportRecords = createSelector(
  [
    selectAllAttendanceRecords,
    selectReportStudentId,
    selectReportSubjectId,
    selectReportSemester,
    selectReportStartDate,
    selectReportEndDate,
    selectReportPeriod,
    selectReportMonth,
  ],
  (
    records,
    reportStudentId,
    reportSubjectId,
    reportSemester,
    reportStartDate,
    reportEndDate,
    reportPeriod,
    reportMonth
  ): AttendanceRecord[] => {
    return records.filter((record) => {
      if (reportStudentId !== 'ALL' && record.studentId !== reportStudentId) {
        return false;
      }
      if (reportSubjectId !== 'ALL' && record.subjectId !== reportSubjectId) {
        return false;
      }
      if (reportSemester !== 'ALL' && record.semester !== reportSemester) {
        return false;
      }
      if (reportStartDate && record.date < reportStartDate) {
        return false;
      }
      if (reportEndDate && record.date > reportEndDate) {
        return false;
      }
      if (
        reportPeriod === 'monthly' &&
        reportMonth !== 'ALL' &&
        !record.date.startsWith(reportMonth)
      ) {
        return false;
      }
      return true;
    });
  }
);

export const selectReportSummaryKPIs = createSelector(
  [selectFilteredReportRecords, selectAttendanceRules],
  (records, rules) => {
    const counts = countStatuses(records, rules);
    const uniqueStudents = new Set(records.map((r) => r.studentId)).size;
    const uniqueDates = new Set(records.map((r) => r.date)).size;
    return {
      ...counts,
      uniqueStudents,
      uniqueDates,
      percentage: calculateAttendancePercentage(counts.attended, counts.total),
    };
  }
);

// Filtered subject summaries for Reports
export const selectFilteredSubjectSummaries = createSelector(
  [
    selectAllSubjects,
    selectFilteredReportRecords,
    selectAttendanceRules,
  ],
  (subjects, records, rules): SubjectAttendanceSummary[] => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    for (const r of records) {
      if (!grouped[r.subjectId]) grouped[r.subjectId] = [];
      grouped[r.subjectId].push(r);
    }

    return subjects
      .filter((s) => (grouped[s.id]?.length ?? 0) > 0)
      .map((subject) => {
        const subRecords = grouped[subject.id] ?? [];
        const counts = countStatuses(subRecords, rules);
        return {
          subject,
          ...counts,
          percentage: calculateAttendancePercentage(counts.attended, counts.total),
          uniqueDates: new Set(subRecords.map((r) => r.date)).size,
          studentCount: new Set(subRecords.map((r) => r.studentId)).size,
        };
      });
  }
);

// Filtered student summaries for Reports
export const selectFilteredStudentSummaries = createSelector(
  [
    selectAllStudents,
    selectFilteredReportRecords,
    selectAttendanceThreshold,
    selectAttendanceRules,
  ],
  (
    students,
    records,
    threshold,
    rules
  ): StudentAttendanceSummary[] => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    for (const r of records) {
      if (!grouped[r.studentId]) grouped[r.studentId] = [];
      grouped[r.studentId].push(r);
    }

    return students
      .filter((stu) => (grouped[stu.id]?.length ?? 0) > 0)
      .map((student) => {
        const stuRecords = grouped[student.id] ?? [];
        const counts = countStatuses(stuRecords, rules);
        const percentage = calculateAttendancePercentage(
          counts.attended,
          counts.total
        );
        return {
          student,
          ...counts,
          percentage,
          isBelowThreshold: counts.total > 0 && percentage < threshold,
        };
      })
      .sort((a, b) => a.percentage - b.percentage);
  }
);

// Filtered date summaries for Reports
export const selectFilteredDateSummaries = createSelector(
  [selectFilteredReportRecords, selectAttendanceRules],
  (records, rules): DateAttendanceSummary[] => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    for (const r of records) {
      if (!grouped[r.date]) grouped[r.date] = [];
      grouped[r.date].push(r);
    }

    return Object.entries(grouped)
      .map(([date, dateRecords]) => {
        const counts = countStatuses(dateRecords, rules);
        return {
          date,
          ...counts,
          percentage: calculateAttendancePercentage(counts.attended, counts.total),
          subjectCount: new Set(dateRecords.map((r) => r.subjectId)).size,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }
);

// Daily Attendance Report grouped by Date + Subject + Semester + Section
export const selectDailyReportRows = createSelector(
  [selectFilteredReportRecords, selectSubjectsById, selectAttendanceRules],
  (records, subjectsById, rules): DailyReportRow[] => {
    const groups = new Map<string, AttendanceRecord[]>();
    for (const r of records) {
      const key = `${r.date}::${r.subjectId}::${r.semester}::${r.section}`;
      const list = groups.get(key);
      if (list) list.push(r);
      else groups.set(key, [r]);
    }

    const rows: DailyReportRow[] = [];
    for (const [, groupRecords] of groups) {
      const sample = groupRecords[0];
      const subject = subjectsById[sample.subjectId];
      const counts = countStatuses(groupRecords, rules);
      rows.push({
        date: sample.date,
        subjectId: sample.subjectId,
        subjectCode: subject?.code ?? 'N/A',
        subjectName: subject?.name ?? 'Unknown Subject',
        semester: sample.semester,
        section: sample.section,
        ...counts,
        percentage: calculateAttendancePercentage(counts.attended, counts.total),
      });
    }

    return rows.sort(
      (a, b) =>
        b.date.localeCompare(a.date) || a.subjectCode.localeCompare(b.subjectCode)
    );
  }
);

// Monthly Attendance Report grouped by YYYY-MM
export const selectMonthlyReportRows = createSelector(
  [selectFilteredReportRecords, selectAttendanceRules],
  (records, rules): MonthlyReportRow[] => {
    const groups = new Map<string, AttendanceRecord[]>();
    for (const r of records) {
      const month = r.date.slice(0, 7);
      const list = groups.get(month);
      if (list) list.push(r);
      else groups.set(month, [r]);
    }

    const rows: MonthlyReportRow[] = [];
    for (const [month, monthRecords] of groups) {
      const counts = countStatuses(monthRecords, rules);
      const sessionsCount = new Set(
        monthRecords.map((r) => `${r.date}::${r.subjectId}::${r.section}`)
      ).size;
      rows.push({
        month,
        monthLabel: formatMonthLabel(month),
        sessionsCount,
        ...counts,
        percentage: calculateAttendancePercentage(counts.attended, counts.total),
      });
    }

    return rows.sort((a, b) => a.month.localeCompare(b.month));
  }
);
