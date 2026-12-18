import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Server, Plus, Edit3, Trash2, ArrowUpRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Card, CardContent } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Skeleton } from '../components/common/Skeleton';
import { formatRelativeTime } from '../utils/formatters';

const INITIAL_SERVICE_FORM = {
  name: '',
  description: '',
  status: 'operational',
  tier: 'standard',
};

export function ServicesPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState(INITIAL_SERVICE_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/services');
      setServices(res.data.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const openCreateModal = () => {
    setEditingService(null);
    setForm(INITIAL_SERVICE_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (svc) => {
    setEditingService(svc);
    setForm({
      name: svc.name,
      description: svc.description,
      status: svc.status,
      tier: svc.tier,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError('Service name must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length < 5) {
      setFormError('Description must be at least 5 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingService) {
        await api.patch(`/services/${editingService._id}`, form);
        addToast({ title: 'Service updated', type: 'success' });
      } else {
        await api.post('/services', form);
        addToast({ title: 'Service registered', type: 'success' });
      }
      setModalOpen(false);
      fetchServices();
    } catch (err) {
      setFormError(err.message || 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (svc, nextStatus) => {
    try {
      await api.patch(`/services/${svc._id}`, { status: nextStatus });
      addToast({ title: `${svc.name} status updated`, type: 'success' });
      fetchServices();
    } catch (err) {
      addToast({ title: 'Update failed', description: err.message, type: 'error' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/services/${deleteTarget._id}`);
      addToast({ title: 'Service removed', description: deleteTarget.name, type: 'info' });
      setDeleteTarget(null);
      fetchServices();
    } catch (err) {
      addToast({ title: 'Delete failed', description: err.message, type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const operationalCount = services.filter((s) => s.status === 'operational').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Service Health</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manually maintained operational status of tracked cloud services
          </p>
        </div>
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {!loading && services.length > 0 && (
        <div className="rounded-xl border bg-surface px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                operationalCount === services.length ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="text-sm font-semibold text-foreground">
              {operationalCount === services.length
                ? 'All tracked services operational'
                : `${operationalCount} of ${services.length} services operational`}
            </span>
          </div>
          <span className="text-xs text-muted-foreground">
            {services.length} total {services.length === 1 ? 'service' : 'services'} monitored
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30">
          <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={fetchServices}>
            Retry
          </Button>
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No services configured"
          description="Register your API gateways, databases, and worker fleets to associate incidents and track operational status."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add First Service
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {services.map((svc) => {
            const canDelete =
              user?.role === 'admin' ||
              user?.id === svc.owner?._id ||
              user?.id === svc.createdBy;

            return (
              <Card key={svc._id} className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-semibold text-foreground">
                          {svc.name}
                        </h3>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                          {svc.tier}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                        {svc.description}
                      </p>
                    </div>
                    <StatusBadge status={svc.status} type="service" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t text-xs">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Avatar
                        name={svc.owner?.name}
                        color={svc.owner?.avatarColor}
                        size="xs"
                      />
                      <span>{svc.owner?.name || 'Owner'}</span>
                      <span>·</span>
                      <Link
                        to={`/incidents?service=${svc._id}`}
                        className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                      >
                        {svc.activeIncidentCount || 0} active
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Change status for ${svc.name}`}
                        value={svc.status}
                        onChange={(e) => handleQuickStatus(svc, e.target.value)}
                        className="rounded-md border bg-surface px-2 py-1 text-xs text-foreground"
                      >
                        <option value="operational">Operational</option>
                        <option value="degraded">Degraded</option>
                        <option value="partial_outage">Partial Outage</option>
                        <option value="major_outage">Major Outage</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openEditModal(svc)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                        aria-label={`Edit ${svc.name}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(svc)}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          aria-label={`Delete ${svc.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Last updated {formatRelativeTime(svc.lastCheckedAt || svc.updatedAt)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingService ? `Edit ${editingService.name}` : 'Add Service'}
        description="Track an application component, cluster, or external dependency."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="svc-name" className="block text-xs font-medium text-foreground mb-1.5">
              Service Name
            </label>
            <input
              id="svc-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Core API Gateway"
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label htmlFor="svc-desc" className="block text-xs font-medium text-foreground mb-1.5">
              Description
            </label>
            <textarea
              id="svc-desc"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Briefly describe what this service does..."
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="svc-status" className="block text-xs font-medium text-foreground mb-1.5">
                Operational Status
              </label>
              <select
                id="svc-status"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
              >
                <option value="operational">Operational</option>
                <option value="degraded">Degraded</option>
                <option value="partial_outage">Partial Outage</option>
                <option value="major_outage">Major Outage</option>
              </select>
            </div>

            <div>
              <label htmlFor="svc-tier" className="block text-xs font-medium text-foreground mb-1.5">
                Criticality Tier
              </label>
              <select
                id="svc-tier"
                value={form.tier}
                onChange={(e) => setForm((p) => ({ ...p, tier: e.target.value }))}
                className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground"
              >
                <option value="critical">Critical</option>
                <option value="standard">Standard</option>
                <option value="internal">Internal</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingService ? 'Save Changes' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name}?`}
        description="Incidents linked to this service will remain intact but will no longer reference this service."
        confirmLabel="Delete Service"
      />
    </div>
  );
}
