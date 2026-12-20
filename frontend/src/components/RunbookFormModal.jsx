import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { SEVERITIES, parseTagsInput } from '../utils/formatters';

const EMPTY_STEP = { title: '', command: '', notes: '' };

export function RunbookFormModal({ open, onClose, onSubmit, initialData = null }) {
  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [severity, setSeverity] = useState('P2');
  const [triggerCondition, setTriggerCondition] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [steps, setSteps] = useState([{ ...EMPTY_STEP }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialData);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setTitle(initialData.title || '');
      setService(initialData.service || '');
      setSeverity(initialData.severity || 'P2');
      setTriggerCondition(initialData.triggerCondition || '');
      setDescription(initialData.description || '');
      setTags((initialData.tags || []).join(', '));
      setSteps(
        initialData.steps?.length
          ? initialData.steps.map((s) => ({
              title: s.title || '',
              command: s.command || '',
              notes: s.notes || '',
            }))
          : [{ ...EMPTY_STEP }]
      );
    } else {
      setTitle('');
      setService('');
      setSeverity('P2');
      setTriggerCondition('');
      setDescription('');
      setTags('');
      setSteps([{ ...EMPTY_STEP }]);
    }
    setError('');
  }, [open, initialData]);

  const updateStep = (index, field, value) => {
    setSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, [field]: value } : step))
    );
  };

  const addStep = () => setSteps((prev) => [...prev, { ...EMPTY_STEP }]);
  const removeStep = (index) =>
    setSteps((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 3) {
      setError('Runbook title must be at least 3 characters.');
      return;
    }
    if (!service.trim()) {
      setError('Service name is required.');
      return;
    }

    const cleanedSteps = steps
      .map((s, idx) => ({
        order: idx + 1,
        title: s.title.trim(),
        command: s.command.trim(),
        notes: s.notes.trim(),
      }))
      .filter((s) => s.title.length > 0);

    if (cleanedSteps.some((s) => s.title.length < 2)) {
      setError('Each step title must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        service: service.trim(),
        severity,
        triggerCondition: triggerCondition.trim(),
        description: description.trim(),
        tags: parseTagsInput(tags),
        steps: cleanedSteps,
      });
      onClose();
    } catch (err) {
      const detailMsg = err.details?.[0]?.message;
      setError(detailMsg || err.message || 'Failed to save runbook.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Runbook' : 'Create Runbook'}
      maxWidth={680}
    >
      <form className="form-stack" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label htmlFor="rb-title">Runbook Title *</label>
          <input
            id="rb-title"
            className="input"
            placeholder="e.g. Rollback Canary & Inspect 502 Errors"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-row-3">
          <div className="field">
            <label htmlFor="rb-service">Service *</label>
            <input
              id="rb-service"
              className="input"
              placeholder="checkout-api"
              value={service}
              onChange={(e) => setService(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="rb-severity">Default Severity</label>
            <select
              id="rb-severity"
              className="select"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
            >
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rb-tags">Tags</label>
            <input
              id="rb-tags"
              className="input"
              placeholder="k8s, rollback"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="rb-trigger">Trigger Condition</label>
          <input
            id="rb-trigger"
            className="input"
            placeholder="e.g. HTTP 5xx rate > 2% for 5 consecutive minutes"
            value={triggerCondition}
            onChange={(e) => setTriggerCondition(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="rb-desc">Description</label>
          <textarea
            id="rb-desc"
            className="textarea"
            style={{ minHeight: 68 }}
            placeholder="When and why to execute this runbook..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>Remediation Steps</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addStep}>
              <Plus size={14} /> Add Step
            </button>
          </div>
          <div className="form-stack" style={{ gap: 10 }}>
            {steps.map((step, idx) => (
              <div key={idx} className="step-editor-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}>
                    Step {idx + 1}
                  </span>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeStep(idx)}
                      aria-label={`Remove step ${idx + 1}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <input
                  className="input"
                  placeholder="Step title (e.g. Check failing pod logs)"
                  value={step.title}
                  onChange={(e) => updateStep(idx, 'title', e.target.value)}
                />
                <input
                  className="input mono"
                  placeholder="Optional CLI command (e.g. kubectl get pods -n prod)"
                  value={step.command}
                  onChange={(e) => updateStep(idx, 'command', e.target.value)}
                />
                <input
                  className="input"
                  placeholder="Optional verification note"
                  value={step.notes}
                  onChange={(e) => updateStep(idx, 'notes', e.target.value)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Runbook' : 'Create Runbook'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

