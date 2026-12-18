import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AuthProvider } from '../contexts/AuthContext';
import { DashboardPage } from '../pages/DashboardPage';
import { IncidentsPage } from '../pages/IncidentsPage';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderPage(ui) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Dashboard, Incidents & Theme', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('renders DashboardPage with database metrics and empty state', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({
          data: { data: { user: { id: 'u1', name: 'Aarav Mehta', role: 'admin' } } },
        });
      }
      if (url === '/dashboard/overview') {
        return Promise.resolve({
          data: {
            data: {
              metrics: {
                totalIncidents: 0,
                openIncidents: 0,
                investigatingIncidents: 0,
                resolvedIncidents: 0,
                criticalIncidents: 0,
              },
              serviceHealth: { services: [] },
              recentIncidents: [],
              recentActivities: [],
            },
          },
        });
      }
      if (url === '/dashboard/analytics') {
        return Promise.resolve({
          data: {
            data: {
              priorityDistribution: [],
              statusDistribution: [],
              dailyTrend: [],
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderPage(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText(/operational command center/i)).toBeInTheDocument()
    );
    expect(screen.getByText(/no incident trend data yet/i)).toBeInTheDocument();
  });

  it('renders IncidentsPage and triggers backend filter requests', async () => {
    const user = userEvent.setup();
    api.get.mockImplementation((url) => {
      if (url === '/team') {
        return Promise.resolve({ data: { data: [] } });
      }
      if (url === '/incidents') {
        return Promise.resolve({
          data: {
            data: [
              {
                _id: '1',
                incidentKey: 'INC-1001',
                title: 'Edge gateway timeout',
                category: 'network',
                priority: 'critical',
                status: 'open',
                updatedAt: new Date().toISOString(),
              },
            ],
            meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderPage(<IncidentsPage />);

    await waitFor(() => expect(screen.getAllByText('INC-1001').length).toBeGreaterThan(0));
    expect(screen.getAllByText('Edge gateway timeout').length).toBeGreaterThan(0);

    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'resolved');

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/incidents',
        expect.objectContaining({
          params: expect.objectContaining({ status: 'resolved' }),
        })
      );
    });
  });

  it('toggles dark and light theme and persists in localStorage', async () => {
    const user = userEvent.setup();

    function ThemeTester() {
      const { theme, toggleTheme } = useTheme();
      return (
        <button type="button" onClick={toggleTheme}>
          Theme: {theme}
        </button>
      );
    }

    render(
      <ThemeProvider>
        <ThemeTester />
      </ThemeProvider>
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveTextContent('Theme: light');

    await user.click(btn);
    expect(btn).toHaveTextContent('Theme: dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('clouddesk_theme')).toBe('dark');
  });
});
