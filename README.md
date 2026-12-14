# Assignment 13 — Student Attendance Management System (AttendX)

A centralized **Student Attendance Management System** built with **React**, **TypeScript**, **Redux Toolkit**, **Tailwind CSS**, and **Recharts**.

## Redux Toolkit Architecture

- **Centralized Store (`configureStore`)**: Configured in `src/store/index.ts` combining five slices with typed React-Redux hooks (`useAppDispatch`, `useAppSelector`).
- **Multiple Slices (`createSlice`)**:
  - `studentsSlice`: Add, edit, and delete student records (`studentId`, `name`, `department`, `semester`, `section`, `email`, `subjectIds`) with async thunks and `extraReducers`.
  - `subjectsSlice`: Manage department subjects and semester course mappings.
  - `attendanceSlice`: Mark and update `P`, `A`, `PL`, `E`, and `L` statuses, enforce duplicate prevention for `(studentId, subjectId, date)`, clean up orphaned records when students are deleted (`extraReducers`), and save sessions via `createAsyncThunk`.
  - `filtersSlice`: Separate state for directory search/filters, active class session selection, configurable attendance threshold & rules, and report filters.
  - `monitorSlice`: Tracks action telemetry and API simulation controls.
- **Memoized Selectors (`createSelector`)**: Derived calculations in `src/store/selectors.ts` for filtered student search, class rosters, session KPIs, attendance percentages, configurable `< 45%` alert flagging, subject/student/date summaries, and daily/monthly reports.
- **Async Thunks (`createAsyncThunk`)**: Simulated API layer (`src/services/attendanceApi.ts`) with explicit `pending`, `fulfilled`, and `rejected` state handling.
- **Custom Middleware & Persistence**:
  - `actionLoggerMiddleware`: Logs dispatched actions, execution duration, duplicate-guard warnings, and threshold alert updates.
  - `persistenceMiddleware` + `loadPersistedState`: Persists application state across browser refreshes in `localStorage`.

## Features

- Add, edit, and delete student records with department, semester, section, email, and subject registrations.
- Search students by ID or name and filter by department, semester, or section.
- Select date, semester, section, and subject to view registered class students and mark **Present (`P`)**, **Absent (`A`)**, **Internship Placed (`PL`)**, **Official Engagement (`E`)**, or **Late (`L`)**.
- Duplicate attendance entry prevention for the same student, subject, and date.
- Live session KPIs (total, present, absent, late, PL, E) and configurable threshold monitoring (default `45%`).
- Subject, student, and date summaries, daily and monthly reports, interactive Recharts visualizations, and RFC-4180 CSV export.

## Getting Started

```bash
npm install
npm run dev
```

## Testing & Build

```bash
npm test
npm run build
```
