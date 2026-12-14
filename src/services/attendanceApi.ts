import { API_STORAGE_KEY } from '../constants/attendance';
import { SEED_ATTENDANCE, SEED_STUDENTS, SEED_SUBJECTS } from '../data/seedData';
import type {
  AttendanceEntryInput,
  AttendanceRecord,
  Student,
  StudentInput,
  Subject,
  SubjectInput,
} from '../types/attendance';
import {
  createId,
  deduplicateAttendanceRecords,
  getAttendanceKey,
} from '../utils/attendanceCalculations';

interface MockDbSnapshot {
  students: Student[];
  subjects: Subject[];
  attendance: AttendanceRecord[];
}

export interface ApiOptions {
  simulateError?: boolean;
  latencyMs?: number;
}

function readDb(): MockDbSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return {
      students: structuredClone(SEED_STUDENTS),
      subjects: structuredClone(SEED_SUBJECTS),
      attendance: structuredClone(SEED_ATTENDANCE),
    };
  }
  try {
    const raw = window.localStorage.getItem(API_STORAGE_KEY);
    if (!raw) {
      const initial: MockDbSnapshot = {
        students: structuredClone(SEED_STUDENTS),
        subjects: structuredClone(SEED_SUBJECTS),
        attendance: structuredClone(SEED_ATTENDANCE),
      };
      window.localStorage.setItem(API_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<MockDbSnapshot>;
    return {
      students: Array.isArray(parsed.students) ? parsed.students : structuredClone(SEED_STUDENTS),
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : structuredClone(SEED_SUBJECTS),
      attendance: Array.isArray(parsed.attendance)
        ? deduplicateAttendanceRecords(parsed.attendance)
        : structuredClone(SEED_ATTENDANCE),
    };
  } catch {
    return {
      students: structuredClone(SEED_STUDENTS),
      subjects: structuredClone(SEED_SUBJECTS),
      attendance: structuredClone(SEED_ATTENDANCE),
    };
  }
}

function writeDb(snapshot: MockDbSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(API_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

async function simulateNetwork(options?: ApiOptions, operationName = 'API request'): Promise<void> {
  const delay = options?.latencyMs ?? 240;
  if (delay > 0) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  if (options?.simulateError) {
    throw new Error(`Simulated server error during ${operationName}. Please retry.`);
  }
}

export const attendanceApi = {
  async fetchAll(options?: ApiOptions): Promise<MockDbSnapshot> {
    await simulateNetwork(options, 'fetching campus records');
    return readDb();
  },

  async fetchStudents(options?: ApiOptions): Promise<Student[]> {
    await simulateNetwork(options, 'fetching student directory');
    return readDb().students;
  },

  async createStudent(input: StudentInput, options?: ApiOptions): Promise<Student> {
    await simulateNetwork(options, 'creating student record');
    const db = readDb();
    const normalizedStudentId = input.studentId.trim().toUpperCase();
    const duplicate = db.students.find(
      (s) => s.studentId.toUpperCase() === normalizedStudentId
    );
    if (duplicate) {
      throw new Error(`Student ID "${normalizedStudentId}" is already registered.`);
    }
    const now = new Date().toISOString();
    const defaultSubjectIds =
      input.subjectIds && input.subjectIds.length > 0
        ? input.subjectIds
        : db.subjects
            .filter(
              (sub) => sub.department === input.department && sub.semester === input.semester
            )
            .map((sub) => sub.id);

    const created: Student = {
      id: createId('stu'),
      studentId: normalizedStudentId,
      name: input.name.trim(),
      department: input.department.trim(),
      semester: input.semester,
      section: input.section.trim().toUpperCase(),
      email: input.email.trim().toLowerCase(),
      subjectIds: defaultSubjectIds,
      createdAt: now,
      updatedAt: now,
    };
    db.students.push(created);
    writeDb(db);
    return created;
  },

  async updateStudent(
    id: string,
    patch: StudentInput,
    options?: ApiOptions
  ): Promise<Student> {
    await simulateNetwork(options, 'updating student record');
    const db = readDb();
    const idx = db.students.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new Error('Student record not found.');
    }
    const normalizedStudentId = patch.studentId.trim().toUpperCase();
    const duplicate = db.students.find(
      (s) => s.id !== id && s.studentId.toUpperCase() === normalizedStudentId
    );
    if (duplicate) {
      throw new Error(`Student ID "${normalizedStudentId}" belongs to another student.`);
    }
    const updated: Student = {
      ...db.students[idx],
      studentId: normalizedStudentId,
      name: patch.name.trim(),
      department: patch.department.trim(),
      semester: patch.semester,
      section: patch.section.trim().toUpperCase(),
      email: patch.email.trim().toLowerCase(),
      subjectIds:
        patch.subjectIds ?? db.students[idx].subjectIds,
      updatedAt: new Date().toISOString(),
    };
    db.students[idx] = updated;
    writeDb(db);
    return updated;
  },

  async deleteStudent(id: string, options?: ApiOptions): Promise<string> {
    await simulateNetwork(options, 'deleting student record');
    const db = readDb();
    db.students = db.students.filter((s) => s.id !== id);
    db.attendance = db.attendance.filter((r) => r.studentId !== id);
    writeDb(db);
    return id;
  },

  async createSubject(input: SubjectInput, options?: ApiOptions): Promise<Subject> {
    await simulateNetwork(options, 'creating subject');
    const db = readDb();
    const code = input.code.trim().toUpperCase();
    if (db.subjects.some((s) => s.code.toUpperCase() === code)) {
      throw new Error(`Subject code "${code}" already exists.`);
    }
    const subject: Subject = {
      id: createId('sub'),
      code,
      name: input.name.trim(),
      department: input.department.trim(),
      semester: input.semester,
      credits: input.credits,
    };
    db.subjects.push(subject);
    writeDb(db);
    return subject;
  },

  async saveAttendanceBatch(
    entries: AttendanceEntryInput[],
    options?: ApiOptions
  ): Promise<{ savedRecords: AttendanceRecord[]; savedAt: string }> {
    await simulateNetwork(options, 'saving attendance session');
    const db = readDb();
    const now = new Date().toISOString();
    const map = new Map<string, AttendanceRecord>(
      db.attendance.map((rec) => [
        getAttendanceKey(rec.studentId, rec.subjectId, rec.date),
        rec,
      ])
    );

    const savedRecords: AttendanceRecord[] = [];
    for (const entry of entries) {
      const key = getAttendanceKey(entry.studentId, entry.subjectId, entry.date);
      const existing = map.get(key);
      const nextRecord: AttendanceRecord = existing
        ? {
            ...existing,
            semester: entry.semester,
            section: entry.section,
            status: entry.status,
            remarks: entry.remarks?.trim() || undefined,
            updatedAt: now,
          }
        : {
            id: createId('att'),
            studentId: entry.studentId,
            subjectId: entry.subjectId,
            semester: entry.semester,
            section: entry.section,
            date: entry.date,
            status: entry.status,
            remarks: entry.remarks?.trim() || undefined,
            updatedAt: now,
          };
      map.set(key, nextRecord);
      savedRecords.push(nextRecord);
    }

    db.attendance = Array.from(map.values());
    writeDb(db);
    return { savedRecords, savedAt: now };
  },

  async resetToSeed(options?: ApiOptions): Promise<MockDbSnapshot> {
    await simulateNetwork(options, 'resetting demo dataset');
    const snapshot: MockDbSnapshot = {
      students: structuredClone(SEED_STUDENTS),
      subjects: structuredClone(SEED_SUBJECTS),
      attendance: structuredClone(SEED_ATTENDANCE),
    };
    writeDb(snapshot);
    return snapshot;
  },
};
