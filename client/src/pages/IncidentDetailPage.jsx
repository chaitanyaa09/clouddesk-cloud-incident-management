import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Edit3,
  Trash2,
  CheckCircle2,
  History,
  Server,
  PlusCircle,
  ArrowRightLeft,
  Flame,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { PriorityBadge, StatusBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Skeleton } from '../components/common/Skeleton';
import { IncidentFormModal } from '../components/incidents/IncidentFormModal';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';

const ACTIVITY_STYLE = {
  created: {
    icon: PlusCircle,
    ring: 'bg-indigo-50 text-indigo-600 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-400 dark:border-indigo-800',
  },
  status_changed: {
    icon: ArrowRightLeft,
    ring: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/70 dark:text-amber-400 dark:border-amber-800',
  },
  priority_changed: {
    icon: Flame,
    ring: 'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/70 dark:text-orange-400 dark:border-orange-800',
  },
  assigned: {
    icon: UserCheck,
    ring: 'bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-950/70 dark:text-sky-400 dark:border-sky-800',
  },
  unassigned: {
    icon: UserCheck,
    ring: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  resolved: {
    icon: CheckCircle2,
    ring: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-400 dark:border-emerald-800',
  },
  reopened: {
    icon: RotateCcw,
    ring: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/70 dark:text-rose-400 dark:border-rose-800',
  },
  updated: {
    icon: Edit3,
    ring: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [incident, setIncident] = useState(null);
  const [activities, setActivities] = useState([]);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  const [resolutionNotes, setResolutionNotes] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incRes, actRes, teamRes] = await Promise.all([
        api.get(`/incidents/${id}`),
        api.get(`/incidents/${id}/activities`),
        api.get('/team'),
      ]);
      const data = incRes.data.data;
      setIncident(data);
      setResolutionNotes(data.resolutionNotes || '');
      setActivities(actRes.data.data || []);
      setTeam(teamRes.data.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load incident details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleQuickUpdate = async (patch, successMessage) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/incidents/${id}`, patch);
      setIncident(res.data.data);
      const actRes = await api.get(`/incidents/${id}/activities`);
      setActivities(actRes.data.data || []);
      addToast({ title: successMessage || 'Incident updated', type: 'success' });
    } catch (err) {
      addToast({ title: 'Update failed', description: err.message, type: 'error' });
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveResolution = async (e) => {
    e.preventDefault();
    await handleQuickUpdate(
      { resolutionNotes: resolutionNotes.trim(), status: 'resolved' },
      'Incident marked as resolved'
    );
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/incidents/${id}`);
      addToast({
        title: 'Incident deleted',
        description: `${incident.incidentKey} removed.`,
        type: 'info',
      });
      navigate('/incidents', { replace: true });
    } catch (err) {
      addToast({ title: 'Delete failed', description: err.message, type: 'error' });
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="rounded-xl border bg-surface p-8 text-center">
        <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error || 'Incident not found.'}
        </p>
        <Link to="/incidents" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Incidents
          </Button>
        </Link>
      </div>
    );
  }

  const canDelete =
    user?.role === 'admin' ||
    user?.id === incident.reporter?._id ||
    user?._id === incident.reporter?._id;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link to="/incidents">
            <Button variant="outline" size="icon" aria-label="Back to incidents">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">
                {incident.incidentKey}
              </span>
              <StatusBadge status={incident.status} />
              <PriorityBadge priority={incident.priority} />
            </div>
            <h1 className="mt-1 text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {incident.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
            <Edit3 className="h-3.5 w-3.5" />
            Edit
          </Button>
          {canDelete && (
            <Button variant="destructive" size="sm" onClick={() => setDeleteDialogOpen(true)}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Description, Resolution, Activity Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Incident Description</CardTitle>
              <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                {incident.category}
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {incident.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                <CardTitle>Resolution Notes</CardTitle>
              </div>
              {incident.resolvedAt && (
                <span className="text-xs text-muted-foreground">
                  Resolved {formatDateTime(incident.resolvedAt)}
                </span>
              )}
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveResolution} className="space-y-3">
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Document root cause, mitigation steps, and verification before resolving..."
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updating}
                    onClick={() =>
                      handleQuickUpdate({ resolutionNotes: resolutionNotes.trim() }, 'Notes saved')
                    }
                  >
                    Save Notes
                  </Button>
                  {incident.status !== 'resolved' && (
                    <Button type="submit" size="sm" loading={updating}>
                      Resolve Incident
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Activity Timeline</CardTitle>
              </div>
              <span className="text-xs text-muted-foreground">{activities.length} events</span>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
              ) : (
                <ol className="relative border-l border-border ml-3.5 space-y-5 py-1">
                  {activities.map((act) => {
                    const style = ACTIVITY_STYLE[act.action] || ACTIVITY_STYLE.updated;
                    const Icon = style.icon;
                    return (
                      <li key={act._id} className="ml-6">
                        <span
                          className={`absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full border ${style.ring}`}
                        >
                          <Icon className="h-3 w-3" />
                        </span>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={act.actor?.name}
                              color={act.actor?.avatarColor}
                              size="xs"
                            />
                            <p className="text-xs font-medium text-foreground">{act.summary}</p>
                          </div>
                          <time
                            className="text-[11px] text-muted-foreground"
                            title={formatDateTime(act.createdAt)}
                          >
                            {formatRelativeTime(act.createdAt)}
                          </time>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Quick Controls & Metadata (shown first on mobile/tablet for fast triage) */}
        <div className="space-y-6 order-first lg:order-none">
          <Card>
            <CardHeader>
              <CardTitle>Triage Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label
                  htmlFor="detail-status"
                  className="block text-xs font-medium text-muted-foreground mb-1.5"
                >
                  Status
                </label>
                <select
                  id="detail-status"
                  value={incident.status}
                  disabled={updating}
                  onChange={(e) =>
                    handleQuickUpdate({ status: e.target.value }, `Status set to ${e.target.value}`)
                  }
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-priority"
                  className="block text-xs font-medium text-muted-foreground mb-1.5"
                >
                  Priority
                </label>
                <select
                  id="detail-priority"
                  value={incident.priority}
                  disabled={updating}
                  onChange={(e) =>
                    handleQuickUpdate(
                      { priority: e.target.value },
                      `Priority set to ${e.target.value}`
                    )
                  }
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-assignee"
                  className="block text-xs font-medium text-muted-foreground mb-1.5"
                >
                  Assigned To
                </label>
                <select
                  id="detail-assignee"
                  value={incident.assignee?._id || ''}
                  disabled={updating}
                  onChange={(e) =>
                    handleQuickUpdate(
                      { assignee: e.target.value || null },
                      e.target.value ? 'Incident assigned' : 'Incident unassigned'
                    )
                  }
                  className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Unassigned</option>
                  {team.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Reporter</span>
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  <Avatar
                    name={incident.reporter?.name}
                    color={incident.reporter?.avatarColor}
                    size="xs"
                  />
                  <span>{incident.reporter?.name}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Service</span>
                {incident.service ? (
                  <Link
                    to={`/incidents?service=${incident.service._id}`}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Server className="h-3.5 w-3.5" />
                    {incident.service.name}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Unspecified</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Created
                </span>
                <span className="text-foreground">{formatDateTime(incident.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="text-foreground">{formatDateTime(incident.updatedAt)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <IncidentFormModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        incident={incident}
        onSaved={fetchDetails}
      />

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${incident.incidentKey}?`}
        description="This will permanently delete the incident and its entire activity timeline."
        confirmLabel="Delete Incident"
      />
    </div>
  );
}
