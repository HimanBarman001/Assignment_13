import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { SEED_SUBJECTS } from '../../data/seedData';
import { attendanceApi, type ApiOptions } from '../../services/attendanceApi';
import type {
  MonitorState,
  Subject,
  SubjectInput,
  SubjectsState,
} from '../../types/attendance';
import { createId } from '../../utils/attendanceCalculations';
import { fetchInitialCampusData, resetCampusDataThunk } from '../thunks/campusThunks';

function getApiOptions(getState: () => unknown): ApiOptions {
  const state = getState() as { monitor?: MonitorState };
  return {
    simulateError: state?.monitor?.simulateApiError ?? false,
    latencyMs: state?.monitor?.simulatedLatencyMs ?? 180,
  };
}

export const createSubjectThunk = createAsyncThunk(
  'subjects/createAsync',
  async (input: SubjectInput, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.createSubject(input, getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to create subject.'
      );
    }
  }
);

const initialState: SubjectsState = {
  items: SEED_SUBJECTS,
  status: 'idle',
  error: null,
};

const subjectsSlice = createSlice({
  name: 'subjects',
  initialState,
  reducers: {
    addSubject(state, action: PayloadAction<SubjectInput>) {
      const normalizedCode = action.payload.code.trim().toUpperCase();
      if (state.items.some((sub) => sub.code.toUpperCase() === normalizedCode)) {
        state.error = `Subject code "${normalizedCode}" already exists.`;
        return;
      }
      const created: Subject = {
        id: createId('sub'),
        code: normalizedCode,
        name: action.payload.name.trim(),
        department: action.payload.department.trim(),
        semester: action.payload.semester,
        credits: action.payload.credits,
      };
      state.items.push(created);
      state.error = null;
    },
    updateSubject(
      state,
      action: PayloadAction<{ id: string; data: Partial<SubjectInput> }>
    ) {
      const idx = state.items.findIndex((s) => s.id === action.payload.id);
      if (idx === -1) return;
      state.items[idx] = {
        ...state.items[idx],
        ...action.payload.data,
        code: (action.payload.data.code ?? state.items[idx].code)
          .trim()
          .toUpperCase(),
        name: (action.payload.data.name ?? state.items[idx].name).trim(),
      };
      state.error = null;
    },
    deleteSubject(state, action: PayloadAction<string>) {
      state.items = state.items.filter((s) => s.id !== action.payload);
      state.error = null;
    },
    clearSubjectError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInitialCampusData.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchInitialCampusData.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.subjects;
        state.error = null;
      })
      .addCase(fetchInitialCampusData.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to load subjects.';
      })
      .addCase(createSubjectThunk.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(createSubjectThunk.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items.push(action.payload);
      })
      .addCase(createSubjectThunk.rejected, (state, action) => {
        state.status = 'failed';
        state.error = (action.payload as string) || 'Failed to add subject.';
      })
      .addCase(resetCampusDataThunk.fulfilled, (state, action) => {
        state.items = action.payload.subjects;
        state.status = 'succeeded';
        state.error = null;
      });
  },
});

export const {
  addSubject,
  updateSubject,
  deleteSubject,
  clearSubjectError,
} = subjectsSlice.actions;

export default subjectsSlice.reducer;
