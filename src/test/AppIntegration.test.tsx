import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { STORAGE_KEY } from '../constants/attendance';
import { createAppStore } from '../store';

beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
});

describe('App Redux integration UI flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    // Pre-populate storage marker so initial mount effect does not fire async timer during sync tests
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 0 }));
  });

  it('renders dashboard alerts and navigates through Mark Attendance, Students, and Reports', () => {
    const store = createAppStore();
    render(
      <Provider store={store}>
        <App />
      </Provider>
    );

    expect(
      screen.getByText(/Overview & Attendance Alerts/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Students Below 45% Threshold/i)
    ).toBeInTheDocument();

    // Navigate to Mark Attendance
    fireEvent.click(screen.getByRole('button', { name: /Mark Attendance/i }));
    expect(
      screen.getByText(/Class Roster — CS501 Distributed Systems/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();

    // Update attendance status and verify store state updates cleanly without duplicates
    const absentButtons = screen.getAllByRole('button', { name: /^A$/i });
    fireEvent.click(absentButtons[0]);
    const dec14Aarav = store
      .getState()
      .attendance.records.filter(
        (r) =>
          r.studentId === 'stu_01' &&
          r.subjectId === 'sub_cs501' &&
          r.date === '2026-12-14'
      );
    expect(dec14Aarav).toHaveLength(1);
    expect(dec14Aarav[0].status).toBe('A');

    // Navigate to Students and search by ID
    fireEvent.click(screen.getByRole('button', { name: /^Students/i }));
    const searchInput = screen.getByPlaceholderText(/Search by ID or Name/i);
    fireEvent.change(searchInput, { target: { value: 'CS24-002' } });
    expect(screen.getByText('Ananya Iyer')).toBeInTheDocument();
    expect(screen.queryByText('Aarav Sharma')).not.toBeInTheDocument();

    // Navigate to Reports & Charts
    fireEvent.click(screen.getByRole('button', { name: /Reports & Charts/i }));
    expect(
      screen.getByRole('button', { name: /Export CSV/i })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Monthly Report/i }));
    expect(screen.getByText(/December 2026/i)).toBeInTheDocument();
  });
});
