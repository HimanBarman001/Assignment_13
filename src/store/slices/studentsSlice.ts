import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { SEED_STUDENTS } from '../../data/seedData';
import { attendanceApi, type ApiOptions } from '../../services/attendanceApi';
import type {
  MonitorState,
  Student,
  StudentInput,
  StudentsState,
} from '../../types/attendance';
import { createId } from '../../utils/attendanceCalculations';
import { fetchInitialCampusData, resetCampusDataThunk } from '../thunks/campusThunks';

function getApiOptions(getState: () => unknown): ApiOptions {
  const state = getState() as { monitor?: MonitorState };
  return {
    simulateError: state?.monitor?.simulateApiError ?? false,
    latencyMs: state?.monitor?.simulatedLatencyMs ?? 200,
  };
}

export const fetchStudentsThunk = createAsyncThunk(
  'students/fetchAll',
  async (_, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.fetchStudents(getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to load students.'
      );
    }
  }
);

export const addStudentThunk = createAsyncThunk(
  'students/addStudentAsync',
  async (input: StudentInput, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.createStudent(input, getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to create student.'
      );
    }
  }
);

export const updateStudentThunk = createAsyncThunk(
  'students/updateStudentAsync',
  async (
    payload: { id: string; data: StudentInput },
    { getState, rejectWithValue }
  ) => {
    try {
      return await attendanceApi.updateStudent(
        payload.id,
        payload.data,
        getApiOptions(getState)
      );
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to update student.'
      );
    }
  }
);

export const deleteStudentThunk = createAsyncThunk(
  'students/deleteStudentAsync',
  async (id: string, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.deleteStudent(id, getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to delete student.'
      );
    }
  }
);

const initialState: StudentsState = {
  items: SEED_STUDENTS,
  status: 'idle',
  mutationStatus: 'idle',
  error: null,
  lastSyncedAt: null,
};

const studentsSlice = createSlice({
  name: 'students',
  initialState,
  reducers: {
    addStudent(state, action: PayloadAction<StudentInput>) {
      const normalizedId = action.payload.studentId.trim().toUpperCase();
      const exists = state.items.some(
        (s) => s.studentId.toUpperCase() === normalizedId
      );
      if (exists) {
        state.error = `Student ID "${normalizedId}" already exists.`;
        return;
      }
      const now = new Date().toISOString();
      const created: Student = {
        id: createId('stu'),
        studentId: normalizedId,
        name: action.payload.name.trim(),
        department: action.payload.department.trim(),
        semester: action.payload.semester,
        section: action.payload.section.trim().toUpperCase(),
        email: action.payload.email.trim().toLowerCase(),
        subjectIds: action.payload.subjectIds ?? [],
        createdAt: now,
        updatedAt: now,
      };
      state.items.push(created);
      state.error = null;
    },
    updateStudent(
      state,
      action: PayloadAction<{ id: string; data: Partial<StudentInput> }>
    ) {
      const index = state.items.findIndex((s) => s.id === action.payload.id);
      if (index === -1) return;
      const existing = state.items[index];
      const nextStudentId = (
        action.payload.data.studentId ?? existing.studentId
      )
        .trim()
        .toUpperCase();
      const collision = state.items.some(
        (s) => s.id !== existing.id && s.studentId.toUpperCase() === nextStudentId
      );
      if (collision) {
        state.error = `Student ID "${nextStudentId}" already belongs to another student.`;
        return;
      }
      state.items[index] = {
        ...existing,
        studentId: nextStudentId,
        name: (action.payload.data.name ?? existing.name).trim(),
        department: (action.payload.data.department ?? existing.department).trim(),
        semester: action.payload.data.semester ?? existing.semester,
        section: (action.payload.data.section ?? existing.section)
          .trim()
          .toUpperCase(),
        email: (action.payload.data.email ?? existing.email)
          .trim()
          .toLowerCase(),
        subjectIds: action.payload.data.subjectIds ?? existing.subjectIds,
        updatedAt: new Date().toISOString(),
      };
      state.error = null;
    },
    deleteStudent(state, action: PayloadAction<string>) {
      state.items = state.items.filter((s) => s.id !== action.payload);
      state.error = null;
    },
    clearStudentError(state) {
      state.error = null;
      state.mutationStatus = 'idle';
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
        state.items = action.payload.students;
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(fetchInitialCampusData.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Unable to sync students.';
      })
      .addCase(fetchStudentsThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchStudentsThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(fetchStudentsThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Unable to load students.';
      })
      .addCase(addStudentThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(addStudentThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.items.push(action.payload);
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(addStudentThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) || 'Failed to add student.';
      })
      .addCase(updateStudentThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(updateStudentThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        const idx = state.items.findIndex((s) => s.id === action.payload.id);
        if (idx !== -1) {
          state.items[idx] = action.payload;
        }
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(updateStudentThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) || 'Failed to update student.';
      })
      .addCase(deleteStudentThunk.pending, (state) => {
        state.mutationStatus = 'loading';
        state.error = null;
      })
      .addCase(deleteStudentThunk.fulfilled, (state, action) => {
        state.mutationStatus = 'succeeded';
        state.items = state.items.filter((s) => s.id !== action.payload);
        state.lastSyncedAt = new Date().toISOString();
      })
      .addCase(deleteStudentThunk.rejected, (state, action) => {
        state.mutationStatus = 'failed';
        state.error = (action.payload as string) || 'Failed to delete student.';
      })
      .addCase(resetCampusDataThunk.fulfilled, (state, action) => {
        state.items = action.payload.students;
        state.status = 'succeeded';
        state.mutationStatus = 'idle';
        state.error = null;
        state.lastSyncedAt = new Date().toISOString();
      });
  },
});

export const {
  addStudent,
  updateStudent,
  deleteStudent,
  clearStudentError,
} = studentsSlice.actions;

export default studentsSlice.reducer;
