import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { actionLoggerMiddleware } from './middleware/actionLoggerMiddleware';
import { persistenceMiddleware } from './middleware/persistenceMiddleware';
import { loadPersistedState } from './persistence';
import attendanceReducer from './slices/attendanceSlice';
import filtersReducer from './slices/filtersSlice';
import monitorReducer from './slices/monitorSlice';
import studentsReducer from './slices/studentsSlice';
import subjectsReducer from './slices/subjectsSlice';

export const rootReducer = combineReducers({
  students: studentsReducer,
  subjects: subjectsReducer,
  attendance: attendanceReducer,
  filters: filtersReducer,
  monitor: monitorReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

export function createAppStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: true,
      }).concat(actionLoggerMiddleware, persistenceMiddleware),
  });
}

export const store = createAppStore(loadPersistedState());

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
