import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { SEED_ATTENDANCE } from '../../data/seedData';
import { attendanceApi, type ApiOptions } from '../../services/attendanceApi';
import type {
  AttendanceEntryInput,
  AttendanceRecord,
  AttendanceState,
  AttendanceStatus,
  MonitorState,
} from '../../types/attendance';
import {
  createId,
  deduplicateAttendanceRecords,
  getAttendanceKey,
} from '../../utils/attendanceCalculations';
import { fetchInitialCampusData, resetCampusDataThunk } from '../thunks/campusThunks';
import { deleteStudent, deleteStudentThunk } from './studentsSlice';

function getApiOptions(getState: () => unknown): ApiOptions {
  const state = getState() as { monitor?: MonitorState };
  return {
    simulateError: state?.monitor?.simulateApiError ?? false,
    latencyMs: state?.monitor?.simulatedLatencyMs ?? 240,
  };
}

export const saveAttendanceSessionThunk = createAsyncThunk(
  'attendance/saveSessionAsync',
  async (entries: AttendanceEntryInput[], { getState, rejectWithValue }) => {
    try {
      if (entries.length === 0) {
        throw new Error('No attendance records provided to save.');
      }
      // Enforce duplicate prevention before sending to the API
      const uniqueMap = new Map<string, AttendanceEntryInput>();
      for (const entry of entries) {
        uniqueMap.set(
          getAttendanceKey(entry.studentId, entry.subjectId, entry.date),
          entry
        );
      }
      return await attendanceApi.saveAttendanceBatch(
        Array.from(uniqueMap.values()),
        getApiOptions(getState)
      );
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to save attendance records.'
      );
    }
  }
);

const initialState: AttendanceState = {
  records: deduplicateAttendanceRecords(SEED_ATTENDANCE),
  status: 'idle',
  saveStatus: 'idle',
  error: null,
  lastSavedAt: null,
  duplicateAttemptsBlocked: 0,
  lastDuplicateWarning: null,
};

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    /**
     * Strictly inserts a new attendance record.
     * Prevents duplicate attendance entries for the same (studentId, subjectId, date).
     */
    addAttendanceRecord(state, action: PayloadAction<AttendanceEntryInput>) {
      const entry = action.payload;
      const duplicate = state.records.find(
        (r) =>
          r.studentId === entry.studentId &&
          r.subjectId === entry.subjectId &&
          r.date === entry.date
      );
      if (duplicate) {
        state.duplicateAttemptsBlocked += 1;
        state.lastDuplicateWarning = `Duplicate entry blocked for student ${entry.studentId} on ${entry.date}. Use update instead.`;
        return;
      }
      state.records.push({
        id: createId('att'),
        studentId: entry.studentId,
        subjectId: entry.subjectId,
        semester: entry.semester,
        section: entry.section,
        date: entry.date,
        status: entry.status,
        remarks: entry.remarks?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      });
      state.lastDuplicateWarning = null;
    },

    /**
     * Marks or updates a student's attendance for (studentId, subjectId, date).
     * Updates in-place if a record already exists, ensuring zero duplicates.
     */
    markStudentAttendance(state, action: PayloadAction<AttendanceEntryInput>) {
      const entry = action.payload;
      const now = new Date().toISOString();
      const idx = state.records.findIndex(
        (r) =>
          r.studentId === entry.studentId &&
          r.subjectId === entry.subjectId &&
          r.date === entry.date
      );
      if (idx !== -1) {
        state.records[idx] = {
          ...state.records[idx],
          semester: entry.semester,
          section: entry.section,
          status: entry.status,
          remarks: entry.remarks?.trim() || undefined,
          updatedAt: now,
        };
      } else {
        state.records.push({
          id: createId('att'),
          studentId: entry.studentId,
          subjectId: entry.subjectId,
          semester: entry.semester,
          section: entry.section,
          date: entry.date,
          status: entry.status,
          remarks: entry.remarks?.trim() || undefined,
          updatedAt: now,
        });
      }
      state.lastDuplicateWarning = null;
    },

    /**
     * Batch upserts attendance for an entire class session without creating duplicates.
     */
    markClassBulkAttendance(
      state,
      action: PayloadAction<{
        entries: AttendanceEntryInput[];
      }>
    ) {
      const now = new Date().toISOString();
      const indexByKey = new Map<string, number>();
      state.records.forEach((rec, i) => {
        indexByKey.set(getAttendanceKey(rec.studentId, rec.subjectId, rec.date), i);
      });

      for (const entry of action.payload.entries) {
        const key = getAttendanceKey(entry.studentId, entry.subjectId, entry.date);
        const existingIdx = indexByKey.get(key);
        if (existingIdx !== undefined) {
          state.records[existingIdx] = {
            ...state.records[existingIdx],
            semester: entry.semester,
            section: entry.section,
            status: entry.status,
            remarks: entry.remarks?.trim() || undefined,
            updatedAt: now,
          };
        } else {
          const created: AttendanceRecord = {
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
          state.records.push(created);
          indexByKey.set(key, state.records.length - 1);
        }
      }
      state.lastDuplicateWarning = null;
    },

    updateAttendanceRecord(
      state,
      action: PayloadAction<{
        id: string;
        status: AttendanceStatus;
        remarks?: string;
      }>
    ) {
      const idx = state.records.findIndex((r) => r.id === action.payload.id);
      if (idx === -1) return;
      state.records[idx] = {
        ...state.records[idx],
        status: action.payload.status,
        remarks: action.payload.remarks?.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
    },

    deleteAttendanceRecord(state, action: PayloadAction<string>) {
      state.records = state.records.filter((r) => r.id !== action.payload);
    },

    clearDuplicateWarning(state) {
      state.lastDuplicateWarning = null;
    },

    clearAttendanceError(state) {
      state.error = null;
      state.saveStatus = 'idle';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInitialCampusData.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchInitialCampusData.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.records = deduplicateAttendanceRecords(action.payload.attendance);
      })
      .addCase(fetchInitialCampusData.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Unable to load attendance.';
      })
      .addCase(saveAttendanceSessionThunk.pending, (state) => {
        state.saveStatus = 'loading';
        state.error = null;
      })
      .addCase(saveAttendanceSessionThunk.fulfilled, (state, action) => {
        state.saveStatus = 'succeeded';
        state.lastSavedAt = action.payload.savedAt;
        const map = new Map<string, AttendanceRecord>(
          state.records.map((r) => [
            getAttendanceKey(r.studentId, r.subjectId, r.date),
            r,
          ])
        );
        for (const saved of action.payload.savedRecords) {
          map.set(getAttendanceKey(saved.studentId, saved.subjectId, saved.date), saved);
        }
        state.records = Array.from(map.values());
      })
      .addCase(saveAttendanceSessionThunk.rejected, (state, action) => {
        state.saveStatus = 'failed';
        state.error =
          (action.payload as string) || 'Failed to save attendance session.';
      })
      // Clean up orphaned attendance records whenever a student is deleted
      .addCase(deleteStudent, (state, action) => {
        state.records = state.records.filter((r) => r.studentId !== action.payload);
      })
      .addCase(deleteStudentThunk.fulfilled, (state, action) => {
        state.records = state.records.filter((r) => r.studentId !== action.payload);
      })
      .addCase(resetCampusDataThunk.fulfilled, (state, action) => {
        state.records = deduplicateAttendanceRecords(action.payload.attendance);
        state.status = 'succeeded';
        state.saveStatus = 'idle';
        state.error = null;
        state.duplicateAttemptsBlocked = 0;
        state.lastDuplicateWarning = null;
      });
  },
});

export const {
  addAttendanceRecord,
  markStudentAttendance,
  markClassBulkAttendance,
  updateAttendanceRecord,
  deleteAttendanceRecord,
  clearDuplicateWarning,
  clearAttendanceError,
} = attendanceSlice.actions;

export default attendanceSlice.reducer;
