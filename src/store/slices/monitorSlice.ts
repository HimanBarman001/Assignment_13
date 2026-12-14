import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ActionLogEntry, MonitorState } from '../../types/attendance';

const MAX_LOG_ENTRIES = 100;

const initialState: MonitorState = {
  logs: [],
  simulateApiError: false,
  simulatedLatencyMs: 220,
  totalActionsDispatched: 0,
  belowThresholdAlertCount: 0,
};

const monitorSlice = createSlice({
  name: 'monitor',
  initialState,
  reducers: {
    recordActionLog(state, action: PayloadAction<ActionLogEntry>) {
      state.totalActionsDispatched += 1;
      state.logs.unshift(action.payload);
      if (state.logs.length > MAX_LOG_ENTRIES) {
        state.logs.length = MAX_LOG_ENTRIES;
      }
    },
    setBelowThresholdAlertCount(state, action: PayloadAction<number>) {
      state.belowThresholdAlertCount = action.payload;
    },
    setSimulateApiError(state, action: PayloadAction<boolean>) {
      state.simulateApiError = action.payload;
    },
    setSimulatedLatencyMs(state, action: PayloadAction<number>) {
      state.simulatedLatencyMs = Math.max(0, Math.min(3000, action.payload));
    },
    clearLogs(state) {
      state.logs = [];
    },
  },
});

export const {
  recordActionLog,
  setBelowThresholdAlertCount,
  setSimulateApiError,
  setSimulatedLatencyMs,
  clearLogs,
} = monitorSlice.actions;

export default monitorSlice.reducer;
