import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertOctagon,
  Server,
  Users,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Cloud,
  Bell,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { Avatar } from '../common/Avatar';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const NAV_GROUPS = [
  {
    label: 'OVERVIEW',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/incidents', label: 'Incidents', icon: AlertOctagon },
      { to: '/services', label: 'Services', icon: Server },
      { to: '/team', label: 'Team', icon: Users },
    ],
  },
  {
    label: 'PERSONAL',
    items: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

const ROUTE_LABELS = {
  dashboard: 'Dashboard',
  incidents: 'Incidents',
  services: 'Services',
  team: 'Team',
  settings: 'Settings',
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('clouddesk_sidebar_collapsed') === 'true';
  });
  const [quickSearch, setQuickSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const searchInputRef = useRef(null);
  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('clouddesk_sidebar_collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setUserMenuOpen(false);
    if (next) {
      setNotifLoading(true);
      try {
        const res = await api.get('/dashboard/overview');
        setNotifications(res.data.data?.recentActivities || []);
      } catch {
        setNotifications([]);
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const term = quickSearch.trim();
    navigate(term ? `/incidents?search=${encodeURIComponent(term)}` : '/incidents');
    setQuickSearch('');
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    addToast({ title: 'Signed out', description: 'You have been logged out of CloudDesk.', type: 'info' });
    navigate('/login');
  };

  const segments = location.pathname.split('/').filter(Boolean);
  const primarySegment = segments[0] || 'dashboard';
  const primaryLabel = ROUTE_LABELS[primarySegment] || 'Workspace';
  const hasDetailSegment = segments.length > 1;

  const renderSidebar = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col">
        <div
          className={cn(
            'flex h-14 items-center border-b px-4',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <Link
            to="/dashboard"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-subtle">
              <Cloud className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight text-foreground">CloudDesk</span>
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-primary">
                    Ops
                  </span>
                </div>
                <p className="truncate text-[10px] text-muted-foreground">Command Center</p>
              </div>
            )}
          </Link>

          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {!isMobile && collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    title={collapsed ? label : undefined}
                    onClick={() => isMobile && setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-primary/10 text-primary shadow-subtle'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t p-3">
          <div
            className={cn(
              'flex items-center gap-2.5 rounded-lg border bg-surface-elevated p-2',
              collapsed && 'justify-center'
            )}
          >
            <Avatar name={user?.name} color={user?.avatarColor} size="sm" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">{user?.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user?.title || user?.role}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign out' : undefined}
            className={cn(
              'mt-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col border-r bg-surface transition-[width] duration-200',
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        )}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-surface border-r h-full shadow-elevated">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3.5 rounded-md p-1.5 text-muted-foreground hover:bg-accent"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-[padding] duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        )}
      >
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-surface/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
              <Link
                to="/dashboard"
                className="hidden sm:inline font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                CloudDesk
              </Link>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              <Link
                to={`/${primarySegment}`}
                className={cn(
                  'truncate font-semibold',
                  hasDetailSegment ? 'text-muted-foreground hover:text-foreground' : 'text-foreground'
                )}
              >
                {primaryLabel}
              </Link>
              {hasDetailSegment && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                  <span className="truncate font-mono text-[11px] text-foreground">Details</span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Search */}
            <form onSubmit={handleQuickSearch} className="hidden md:flex relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search incidents..."
                aria-label="Quick search incidents"
                className="h-8 w-48 lg:w-60 rounded-lg border bg-surface-subtle pl-8 pr-11 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-surface transition-colors"
              />
              <kbd className="pointer-events-none absolute right-2 top-1.5 rounded border bg-surface px-1 py-0.5 font-mono text-[9px] text-muted-foreground">
                ⌘K
              </kbd>
            </form>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={toggleNotifications}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-surface text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Open activity notifications"
                title="Recent activity"
              >
                <Bell className="h-4 w-4" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border bg-surface shadow-elevated z-40 overflow-hidden animate-scale-in">
                  <div className="flex items-center justify-between border-b px-4 py-2.5">
                    <span className="text-xs font-semibold text-foreground">Recent Activity</span>
                    <Link
                      to="/incidents"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      View incidents
                    </Link>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y">
                    {notifLoading ? (
                      <p className="p-4 text-xs text-muted-foreground text-center">Loading activity...</p>
                    ) : notifications.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground text-center">
                        No recent operational activity.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((act) => (
                        <Link
                          key={act._id}
                          to={act.incident?._id ? `/incidents/${act.incident._id}` : '/incidents'}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-accent/50 transition-colors"
                        >
                          <Avatar name={act.actor?.name} color={act.actor?.avatarColor} size="xs" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-foreground line-clamp-2">{act.summary}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {formatRelativeTime(act.createdAt)}
                            </p>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-surface text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border bg-surface px-2 py-1 hover:bg-accent transition-colors"
                aria-label="Open user menu"
              >
                <Avatar name={user?.name} color={user?.avatarColor} size="xs" />
                <span className="hidden sm:inline max-w-[110px] truncate text-xs font-medium text-foreground">
                  {user?.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl border bg-surface shadow-elevated z-40 py-1 animate-scale-in">
                  <div className="border-b px-3.5 py-2">
                    <p className="truncate text-xs font-semibold text-foreground">{user?.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-foreground hover:bg-accent transition-colors"
                  >
                    <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                    Profile &amp; Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto animate-fade-in-up">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
