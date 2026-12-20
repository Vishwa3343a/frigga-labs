import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import {
  ENVIRONMENTS,
  SEVERITIES,
  STATUSES,
  STATUS_LABELS,
  parseTagsInput,
} from '../utils/formatters';

const EMPTY_FORM = {
  title: '',
  service: '',
  environment: 'production',
  severity: 'P2',
  status: 'open',
  summary: '',
  rootCause: '',
  resolution: '',
  tags: '',
};

export function IncidentFormModal({ open, onClose, onSubmit, initialData = null }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialData);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        title: initialData.title || '',
        service: initialData.service || '',
        environment: initialData.environment || 'production',
        severity: initialData.severity || 'P2',
        status: initialData.status || 'open',
        summary: initialData.summary || '',
        rootCause: initialData.rootCause || '',
        resolution: initialData.resolution || '',
        tags: (initialData.tags || []).join(', '),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError('');
  }, [open, initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Incident title must be at least 3 characters.');
      return;
    }
    if (!form.service.trim()) {
      setError('Affected service name is required.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        service: form.service.trim(),
        environment: form.environment,
        severity: form.severity,
        status: form.status,
        summary: form.summary.trim(),
        rootCause: form.rootCause.trim(),
        resolution: form.resolution.trim(),
        tags: parseTagsInput(form.tags),
      });
      onClose();
    } catch (err) {
      const detailMsg = err.details?.[0]?.message;
      setError(detailMsg || err.message || 'Failed to save incident.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Incident' : 'Report New Incident'}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label htmlFor="inc-title">Incident Title *</label>
          <input
            id="inc-title"
            name="title"
            className="input"
            placeholder="e.g. Elevated 502 errors on checkout-api"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="inc-service">Affected Service *</label>
            <input
              id="inc-service"
              name="service"
              className="input"
              placeholder="e.g. checkout-api"
              value={form.service}
              onChange={handleChange}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="inc-tags">Tags (comma-separated)</label>
            <input
              id="inc-tags"
              name="tags"
              className="input"
              placeholder="canary, k8s, 502"
              value={form.tags}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-row-3">
          <div className="field">
            <label htmlFor="inc-severity">Severity</label>
            <select
              id="inc-severity"
              name="severity"
              className="select"
              value={form.severity}
              onChange={handleChange}
            >
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="inc-status">Status</label>
            <select
              id="inc-status"
              name="status"
              className="select"
              value={form.status}
              onChange={handleChange}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="inc-env">Environment</label>
            <select
              id="inc-env"
              name="environment"
              className="select"
              value={form.environment}
              onChange={handleChange}
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env.charAt(0).toUpperCase() + env.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="inc-summary">Impact Summary</label>
          <textarea
            id="inc-summary"
            name="summary"
            className="textarea"
            placeholder="Describe symptoms, affected regions, and error rates..."
            value={form.summary}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="inc-rca">Root Cause (optional)</label>
          <textarea
            id="inc-rca"
            name="rootCause"
            className="textarea"
            style={{ minHeight: 68 }}
            placeholder="Known or suspected root cause..."
            value={form.rootCause}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor="inc-res">Resolution (optional)</label>
          <textarea
            id="inc-res"
            name="resolution"
            className="textarea"
            style={{ minHeight: 68 }}
            placeholder="Steps taken to resolve or mitigate..."
            value={form.resolution}
            onChange={handleChange}
          />
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

