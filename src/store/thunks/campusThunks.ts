import { createAsyncThunk } from '@reduxjs/toolkit';
import { attendanceApi, type ApiOptions } from '../../services/attendanceApi';
import type { MonitorState } from '../../types/attendance';

function getApiOptions(getState: () => unknown): ApiOptions {
  const state = getState() as { monitor?: MonitorState };
  return {
    simulateError: state?.monitor?.simulateApiError ?? false,
    latencyMs: state?.monitor?.simulatedLatencyMs ?? 220,
  };
}

export const fetchInitialCampusData = createAsyncThunk(
  'campus/fetchInitialData',
  async (_, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.fetchAll(getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to fetch campus data.'
      );
    }
  }
);

export const resetCampusDataThunk = createAsyncThunk(
  'campus/resetDemoData',
  async (_, { getState, rejectWithValue }) => {
    try {
      return await attendanceApi.resetToSeed(getApiOptions(getState));
    } catch (err) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'Failed to reset demo data.'
      );
    }
  }
);
