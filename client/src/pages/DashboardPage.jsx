import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  Activity as ActivityIcon,
  CheckCircle2,
  Flame,
  Plus,
  Server,
  RefreshCw,
  Users,
  ArrowUpRight,
  Sparkles,
  X,
  Check,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { PriorityBadge, StatusBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { IncidentFormModal } from '../components/incidents/IncidentFormModal';
import { formatRelativeTime } from '../utils/formatters';

const PRIORITY_COLORS = {
  critical: '#e11d48',
  high: '#ea580c',
  medium: '#d97706',
  low: '#64748b',
};

const STATUS_COLORS = {
  open: '#e11d48',
  investigating: '#d97706',
  resolved: '#10b981',
};

const ONBOARDING_STORAGE_KEY = 'clouddesk_onboarding_dismissed';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  });

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, analyticsRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/dashboard/analytics'),
      ]);
      setOverview(overviewRes.data.data);
      setAnalytics(analyticsRes.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const dismissOnboarding = () => {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    setOnboardingDismissed(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">Operations Overview</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Loading live incident metrics and service health...
            </p>
          </div>
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30">
        <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={fetchDashboard}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      </div>
    );
  }

  const metrics = overview?.metrics || {};
  const serviceHealth = overview?.serviceHealth || { services: [] };
  const recentIncidents = overview?.recentIncidents || [];
  const recentActivities = overview?.recentActivities || [];

  const total = metrics.totalIncidents ?? 0;
  const open = metrics.openIncidents ?? 0;
  const investigating = metrics.investigatingIncidents ?? 0;
  const resolved = metrics.resolvedIncidents ?? 0;
  const critical = metrics.criticalIncidents ?? 0;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : null;

  const totalServices = serviceHealth.total ?? serviceHealth.services.length ?? 0;
  const operationalServices = serviceHealth.operational ?? 0;
  const degradedServices = totalServices - operationalServices;

  const firstName = user?.name ? user.name.split(' ')[0] : 'Operator';
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const kpiCards = [
    {
      label: 'Total Incidents',
      value: total,
      context: investigating > 0 ? `${investigating} currently investigating` : 'All-time logged',
      icon: ActivityIcon,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      to: '/incidents',
    },
    {
      label: 'Open Incidents',
      value: open,
      context: open === 0 ? 'Queue clear' : 'Awaiting triage or mitigation',
      icon: AlertOctagon,
      iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      to: '/incidents?status=open',
    },
    {
      label: 'Critical Active',
      value: critical,
      context: critical === 0 ? 'No active P1 incidents' : 'Requires immediate attention',
      icon: Flame,
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      to: '/incidents?priority=critical',
    },
    {
      label: 'Resolved Incidents',
      value: resolved,
      context: resolutionRate !== null ? `${resolutionRate}% resolution rate` : 'No incidents yet',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      to: '/incidents?status=resolved',
    },
  ];

  const hasIncidents = total > 0;
  const hasAssignedIncident = recentIncidents.some((inc) => Boolean(inc.assignee));

  const onboardingSteps = [
    {
      title: 'Create an incident',
      description: 'Log an operational issue with priority and affected service.',
      done: total > 0,
      action: () => setCreateModalOpen(true),
      cta: 'Report',
    },
    {
      title: 'Assign an owner',
      description: 'Route incidents to an engineer for clear accountability.',
      done: hasAssignedIncident,
      to: '/incidents',
      cta: 'Assign',
    },
    {
      title: 'Monitor service health',
      description: 'Register cloud services and track operational status.',
      done: totalServices > 0,
      to: '/services',
      cta: 'Services',
    },
    {
      title: 'Track resolution',
      description: 'Document root cause notes and mark incidents resolved.',
      done: resolved > 0,
      to: '/incidents',
      cta: 'Review',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Command Center Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {getGreeting()}, {firstName}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  totalServices === 0
                    ? 'bg-slate-400'
                    : degradedServices === 0
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                }`}
              />
              {totalServices === 0
                ? 'No services registered'
                : degradedServices === 0
                  ? 'All services operational'
                  : `${degradedServices} service${degradedServices === 1 ? '' : 's'} impacted`}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {todayFormatted} · Operational command center powered by live MongoDB metrics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchDashboard}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Report Incident
          </Button>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center justify-between rounded-xl border bg-surface px-3.5 py-2.5 text-left hover:border-primary/50 hover:bg-surface-elevated transition-all shadow-subtle"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Plus className="h-3.5 w-3.5 text-primary" />
            Create incident
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        <Link
          to="/incidents?priority=critical"
          className="flex items-center justify-between rounded-xl border bg-surface px-3.5 py-2.5 hover:border-primary/50 hover:bg-surface-elevated transition-all shadow-subtle"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Flame className="h-3.5 w-3.5 text-rose-500" />
            Critical incidents
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>

        <Link
          to="/services"
          className="flex items-center justify-between rounded-xl border bg-surface px-3.5 py-2.5 hover:border-primary/50 hover:bg-surface-elevated transition-all shadow-subtle"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Server className="h-3.5 w-3.5 text-emerald-500" />
            Explore services
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>

        <Link
          to="/team"
          className="flex items-center justify-between rounded-xl border bg-surface px-3.5 py-2.5 hover:border-primary/50 hover:bg-surface-elevated transition-all shadow-subtle"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Users className="h-3.5 w-3.5 text-indigo-500" />
            View team
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
        </Link>
      </div>

      {/* Dismissible First-Time Onboarding Checklist */}
      {!onboardingDismissed && (
        <Card className="border-primary/25 bg-surface-elevated">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">
                Getting Started with CloudDesk
              </span>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Dismiss onboarding guide"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x">
            {onboardingSteps.map((step, idx) => (
              <div key={step.title} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                        step.done
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {step.done ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <p className="text-xs font-semibold text-foreground">{step.title}</p>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
                {step.action ? (
                  <button
                    type="button"
                    onClick={step.action}
                    className="self-start text-[11px] font-semibold text-primary hover:underline"
                  >
                    {step.cta} →
                  </button>
                ) : (
                  <Link
                    to={step.to}
                    className="self-start text-[11px] font-semibold text-primary hover:underline"
                  >
                    {step.cta} →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Operational KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to} className="group block">
              <Card className="h-full hover:border-primary/40 hover:shadow-elevated transition-all">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-bold tracking-tight text-foreground tabular-nums">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{item.context}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>7-Day Incident Trend</CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Daily created vs. resolved incidents (UTC)
              </p>
            </div>
          </CardHeader>
          <CardContent className="h-64">
            {hasIncidents ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics?.dailyTrend || []}>
                  <defs>
                    <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--surface))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Created"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#createdGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#resolvedGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No incident trend data yet"
                description="Log your first incident to populate the 7-day operational trend."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Priority Breakdown</CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">All recorded incidents</p>
            </div>
          </CardHeader>
          <CardContent className="h-64">
            {hasIncidents ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.priorityDistribution || []} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={64}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--surface))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Incidents" radius={[0, 4, 4, 0]}>
                    {(analytics?.priorityDistribution || []).map((entry) => (
                      <Cell key={entry.key} fill={PRIORITY_COLORS[entry.key] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No priority data"
                description="Priority distribution will appear once incidents are recorded."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status Distribution + Service Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Status Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-56">
            {hasIncidents ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.statusDistribution || []}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--surface))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Incidents" radius={[4, 4, 0, 0]}>
                    {(analytics?.statusDistribution || []).map((entry) => (
                      <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No status metrics"
                description="Status counts appear automatically when incidents exist."
              />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Service Health Overview</CardTitle>
            </div>
            <Link to="/services" className="text-xs font-medium text-primary hover:underline">
              Manage services
            </Link>
          </CardHeader>
          <CardContent>
            {serviceHealth.services.length === 0 ? (
              <EmptyState
                icon={Server}
                title="No services registered"
                description="Add cloud services in the Services page to track operational status."
                action={
                  <Link to="/services">
                    <Button size="sm" variant="outline">
                      Go to Services
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {serviceHealth.services.slice(0, 6).map((svc) => (
                  <Link
                    key={svc._id}
                    to={`/incidents?service=${svc._id}`}
                    className="flex items-center justify-between rounded-lg border bg-surface-elevated px-3.5 py-2.5 hover:border-primary/40 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-foreground">{svc.name}</p>
                      <p className="text-[11px] text-muted-foreground capitalize">
                        {svc.tier} tier · Updated {formatRelativeTime(svc.lastCheckedAt)}
                      </p>
                    </div>
                    <StatusBadge status={svc.status} type="service" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Incidents & Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Incidents</CardTitle>
            <Link to="/incidents" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentIncidents.length === 0 ? (
              <EmptyState
                title="No incidents yet"
                description="Everything is quiet. Report an incident if an issue occurs."
              />
            ) : (
              <div className="divide-y">
                {recentIncidents.map((inc) => (
                  <Link
                    key={inc._id}
                    to={`/incidents/${inc._id}`}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-accent/40 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {inc.incidentKey}
                        </span>
                        <PriorityBadge priority={inc.priority} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-foreground">
                        {inc.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {inc.service?.name || 'General'} · {formatRelativeTime(inc.updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {inc.assignee && (
                        <Avatar
                          name={inc.assignee.name}
                          color={inc.assignee.avatarColor}
                          size="xs"
                        />
                      )}
                      <StatusBadge status={inc.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <span className="text-xs text-muted-foreground">Audit trail</span>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <EmptyState
                title="No recent activity"
                description="Incident status changes, assignments, and updates will appear here."
              />
            ) : (
              <div className="space-y-3.5">
                {recentActivities.map((act) => (
                  <div key={act._id} className="flex items-start gap-3">
                    <Avatar
                      name={act.actor?.name}
                      color={act.actor?.avatarColor}
                      size="xs"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-foreground leading-relaxed">{act.summary}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {act.incident?.incidentKey && (
                          <Link
                            to={`/incidents/${act.incident._id}`}
                            className="font-mono text-primary hover:underline mr-1.5"
                          >
                            {act.incident.incidentKey}
                          </Link>
                        )}
                        {formatRelativeTime(act.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <IncidentFormModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSaved={fetchDashboard}
      />
    </div>
  );
}
