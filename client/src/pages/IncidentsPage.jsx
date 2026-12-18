import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, ArrowUpDown, AlertOctagon, RotateCcw, X } from 'lucide-react';
import api from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { PriorityBadge, StatusBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import { Skeleton } from '../components/common/Skeleton';
import { IncidentFormModal } from '../components/incidents/IncidentFormModal';
import { CATEGORY_OPTIONS, formatRelativeTime } from '../utils/formatters';

export function IncidentsPage() {
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [filters, setFilters] = useState(() => ({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || 'all',
    priority: searchParams.get('priority') || 'all',
    category: searchParams.get('category') || 'all',
    assignee: searchParams.get('assignee') || 'all',
    service: searchParams.get('service') || 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  }));

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlStatus = searchParams.get('status') || 'all';
    const urlPriority = searchParams.get('priority') || 'all';
    const urlService = searchParams.get('service') || 'all';

    setSearchInput(urlSearch);
    setFilters((prev) => ({
      ...prev,
      search: urlSearch,
      status: urlStatus,
      priority: urlPriority,
      service: urlService,
      page: 1,
    }));
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api
      .get('/team')
      .then((res) => setTeam(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/incidents', {
        params: {
          ...filters,
          limit: 10,
        },
      });
      setIncidents(res.data.data || []);
      setMeta(res.data.meta || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      status: 'all',
      priority: 'all',
      category: 'all',
      assignee: 'all',
      service: 'all',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
    });
  };

  const activeChips = [
    filters.search && {
      key: 'search',
      label: `Search: "${filters.search}"`,
      onClear: () => {
        setSearchInput('');
        updateFilter('search', '');
      },
    },
    filters.status !== 'all' && {
      key: 'status',
      label: `Status: ${filters.status}`,
      onClear: () => updateFilter('status', 'all'),
    },
    filters.priority !== 'all' && {
      key: 'priority',
      label: `Priority: ${filters.priority}`,
      onClear: () => updateFilter('priority', 'all'),
    },
    filters.category !== 'all' && {
      key: 'category',
      label: `Category: ${filters.category}`,
      onClear: () => updateFilter('category', 'all'),
    },
    filters.assignee !== 'all' && {
      key: 'assignee',
      label: `Assignee: ${
        filters.assignee === 'unassigned'
          ? 'Unassigned'
          : team.find((m) => m._id === filters.assignee)?.name || 'Member'
      }`,
      onClear: () => updateFilter('assignee', 'all'),
    },
    filters.service !== 'all' && {
      key: 'service',
      label: 'Service filtered',
      onClear: () => updateFilter('service', 'all'),
    },
  ].filter(Boolean);

  const hasActiveFilters = activeChips.length > 0;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">Incidents</h1>
            {!loading && (
              <span className="rounded-full border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {meta.total} {meta.total === 1 ? 'record' : 'records'}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Track, triage, assign, and resolve operational incidents
          </p>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Report Incident
        </Button>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title or INC-key..."
              aria-label="Search incidents"
              className="w-full rounded-lg border bg-surface pl-9 pr-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="rounded-lg border bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) => updateFilter('priority', e.target.value)}
            className="rounded-lg border bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="rounded-lg border bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by assignee"
            value={filters.assignee}
            onChange={(e) => updateFilter('assignee', e.target.value)}
            className="rounded-lg border bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {team.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Active Filter Chips & Sort Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">Sort:</span>
              <select
                aria-label="Sort field"
                value={filters.sortBy}
                onChange={(e) => updateFilter('sortBy', e.target.value)}
                className="rounded-md border bg-surface px-2 py-1 text-xs text-foreground"
              >
                <option value="createdAt">Created Date</option>
                <option value="priority">Priority</option>
                <option value="updatedAt">Last Updated</option>
              </select>
              <select
                aria-label="Sort direction"
                value={filters.sortOrder}
                onChange={(e) => updateFilter('sortOrder', e.target.value)}
                className="rounded-md border bg-surface px-2 py-1 text-xs text-foreground"
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>

            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1 rounded-full border bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/20 transition-colors capitalize"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </Button>
          )}
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30">
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={fetchIncidents}>
            Retry
          </Button>
        </div>
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title={hasActiveFilters ? 'No matching incidents' : 'No incidents logged yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search or filter criteria.'
              : 'Create your first incident to start tracking operational issues.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Report Incident
              </Button>
            )
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b bg-surface-elevated text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Incident</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assignee</th>
                  <th className="py-3 px-4 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {incidents.map((inc) => (
                  <tr key={inc._id} className="hover:bg-accent/40 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {inc.incidentKey}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors line-clamp-1"
                      >
                        {inc.title}
                      </Link>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {inc.category}
                        {inc.service?.name ? ` · ${inc.service.name}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <PriorityBadge priority={inc.priority} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {inc.assignee ? (
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={inc.assignee.name}
                            color={inc.assignee.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs text-foreground">{inc.assignee.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right text-xs text-muted-foreground">
                      {formatRelativeTime(inc.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y md:hidden">
            {incidents.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                className="block p-4 hover:bg-accent/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {inc.incidentKey}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={inc.priority} />
                    <StatusBadge status={inc.status} />
                  </div>
                </div>
                <p className="mt-1.5 text-sm font-medium text-foreground">{inc.title}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{inc.assignee ? inc.assignee.name : 'Unassigned'}</span>
                  <span>{formatRelativeTime(inc.updatedAt)}</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="px-4 pb-4">
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              limit={meta.limit}
              onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
            />
          </div>
        </Card>
      )}

      <IncidentFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={fetchIncidents}
      />
    </div>
  );
}
