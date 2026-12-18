import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { CATEGORY_OPTIONS } from '../../utils/formatters';

const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'application',
  priority: 'medium',
  status: 'open',
  service: '',
  assignee: '',
  resolutionNotes: '',
};

export function IncidentFormModal({ isOpen, onClose, incident = null, onSaved }) {
  const isEditing = Boolean(incident);
  const { addToast } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [services, setServices] = useState([]);
  const [team, setTeam] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    if (incident) {
      setForm({
        title: incident.title || '',
        description: incident.description || '',
        category: incident.category || 'application',
        priority: incident.priority || 'medium',
        status: incident.status || 'open',
        service: incident.service?._id || incident.service || '',
        assignee: incident.assignee?._id || incident.assignee || '',
        resolutionNotes: incident.resolutionNotes || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }

    Promise.all([api.get('/services'), api.get('/team')])
      .then(([servicesRes, teamRes]) => {
        setServices(servicesRes.data.data || []);
        setTeam(teamRes.data.data || []);
      })
      .catch(() => {
        // Non-blocking: dropdowns will simply remain empty if lookup fails
      });
  }, [isOpen, incident]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        service: form.service || null,
        assignee: form.assignee || null,
      };

      const res = isEditing
        ? await api.patch(`/incidents/${incident._id}`, payload)
        : await api.post('/incidents', payload);

      addToast({
        title: isEditing ? 'Incident updated' : 'Incident created',
        description: `${res.data.data.incidentKey} has been ${isEditing ? 'updated' : 'logged'}.`,
        type: 'success',
      });
      onSaved(res.data.data);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save incident.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit ${incident.incidentKey}` : 'Report New Incident'}
      description={
        isEditing
          ? 'Update incident metadata, assignment, or resolution details.'
          : 'Log a new operational incident for triage and tracking.'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="inc-title" className="block text-xs font-medium text-foreground mb-1.5">
            Incident Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="inc-title"
            name="title"
            type="text"
            required
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Elevated 502 errors on API Gateway"
            className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div>
          <label htmlFor="inc-desc" className="block text-xs font-medium text-foreground mb-1.5">
            Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="inc-desc"
            name="description"
            rows={3}
            required
            value={form.description}
            onChange={handleChange}
            placeholder="Describe impact, affected region, symptoms, and initial observations..."
            className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="inc-priority" className="block text-xs font-medium text-foreground mb-1.5">
              Priority
            </label>
            <select
              id="inc-priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label htmlFor="inc-status" className="block text-xs font-medium text-foreground mb-1.5">
              Status
            </label>
            <select
              id="inc-status"
              name="status"
              value={form.status}
              onChange={handleChange}
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label htmlFor="inc-category" className="block text-xs font-medium text-foreground mb-1.5">
              Category
            </label>
            <select
              id="inc-category"
              name="category"
              value={form.category}
              onChange={handleChange}
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="inc-service" className="block text-xs font-medium text-foreground mb-1.5">
              Affected Service
            </label>
            <select
              id="inc-service"
              name="service"
              value={form.service}
              onChange={handleChange}
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">None / Unspecified</option>
              {services.map((svc) => (
                <option key={svc._id} value={svc._id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="inc-assignee" className="block text-xs font-medium text-foreground mb-1.5">
              Assign To
            </label>
            <select
              id="inc-assignee"
              name="assignee"
              value={form.assignee}
              onChange={handleChange}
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
        </div>

        {(isEditing || form.status === 'resolved') && (
          <div>
            <label
              htmlFor="inc-resolution"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Resolution Notes
            </label>
            <textarea
              id="inc-resolution"
              name="resolutionNotes"
              rows={2}
              value={form.resolutionNotes}
              onChange={handleChange}
              placeholder="Document root cause, mitigation steps, and verification..."
              className="w-full rounded-lg border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Incident'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
