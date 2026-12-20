import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  BookOpen,
  Pencil,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../api/client';
import { SeverityBadge } from '../components/StatusBadge';
import { RunbookFormModal } from '../components/RunbookFormModal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../components/Toast';
import { SEVERITIES, formatRelativeTime } from '../utils/formatters';

export function RunbooksPage() {
  const { notify } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [checkedSteps, setCheckedSteps] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  const loadRunbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listRunbooks({
        search: search.trim() || undefined,
        severity: severity || undefined,
      });
      setItems(res.data.items);
    } catch (err) {
      setError(err.message || 'Failed to load runbooks.');
    } finally {
      setLoading(false);
    }
  }, [search, severity]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRunbooks();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadRunbooks]);

  const handleSave = async (payload) => {
    if (editing) {
      await api.updateRunbook(editing._id, payload);
      notify('Runbook updated', 'success');
    } else {
      await api.createRunbook(payload);
      notify('Runbook created', 'success');
    }
    setEditing(null);
    loadRunbooks();
  };

  const handleDelete = async (rb) => {
    if (!window.confirm(`Delete runbook "${rb.title}"?`)) return;
    try {
      await api.deleteRunbook(rb._id);
      notify('Runbook deleted', 'success');
      loadRunbooks();
    } catch (err) {
      notify(err.message || 'Delete failed', 'error');
    }
  };

  const handleDuplicate = async (rb) => {
    try {
      await api.createRunbook({
        title: `${rb.title.slice(0, 153).trimEnd()} (Copy)`,
        service: rb.service,
        severity: rb.severity,
        triggerCondition: rb.triggerCondition,
        description: rb.description,
        steps: (rb.steps || []).map(({ title, command, notes }) => ({
          title,
          command,
          notes,
        })),
        tags: rb.tags || [],
      });
      notify('Runbook duplicated', 'success');
      loadRunbooks();
    } catch (err) {
      notify(err.message || 'Failed to duplicate runbook.', 'error');
    }
  };

  const toggleStep = (key) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const copyCommand = async (key, cmd) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Runbooks</h1>
          <p className="page-subtitle">
            Actionable remediation checklists automatically linked to incidents by service name.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> New Runbook
        </button>
      </header>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            className="input"
            placeholder="Search runbooks by title, service, trigger, or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select"
          aria-label="Filter runbooks by severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
        >
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-screen">Loading runbooks...</div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={BookOpen}
            title="No runbooks found"
            description="Document repeatable recovery steps and CLI commands for your critical services."
            action={
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                Create Runbook
              </button>
            }
          />
        </div>
      ) : (
        <div className="runbook-grid">
          {items.map((rb) => (
            <article key={rb._id} className="card">
              <div className="card-header" style={{ alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                    <SeverityBadge severity={rb.severity} />
                    <span className="tag">{rb.service}</span>
                  </div>
                  <h2 className="card-title">{rb.title}</h2>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Duplicate runbook"
                    onClick={() => handleDuplicate(rb)}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Edit runbook"
                    onClick={() => {
                      setEditing(rb);
                      setModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label="Delete runbook"
                    onClick={() => handleDelete(rb)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {rb.triggerCondition && (
                <div
                  style={{
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '7px 10px',
                    marginBottom: 10,
                  }}
                >
                  <strong style={{ color: 'var(--text-muted)' }}>Trigger:</strong>{' '}
                  {rb.triggerCondition}
                </div>
              )}

              {rb.description && (
                <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--text-secondary)' }}>
                  {rb.description}
                </p>
              )}

              <div className="runbook-steps">
                {(rb.steps || []).map((step, idx) => {
                  const key = `${rb._id}-${idx}`;
                  const done = Boolean(checkedSteps[key]);
                  return (
                    <div key={step._id || key} className="step-card">
                      <label className="step-check">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleStep(key)}
                        />
                        <span
                          style={{
                            textDecoration: done ? 'line-through' : 'none',
                            color: done ? 'var(--text-muted)' : 'var(--text-primary)',
                            fontWeight: 500,
                            fontSize: 13,
                          }}
                        >
                          {step.order}. {step.title}
                        </span>
                      </label>
                      {step.command && (
                        <div className="step-cmd mono">
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {step.command}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ padding: 3 }}
                            aria-label="Copy command"
                            onClick={() => copyCommand(key, step.command)}
                          >
                            {copiedKey === key ? (
                              <Check size={13} color="#10b981" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      )}
                      {step.notes && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                          {step.notes}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div className="tag-list">
                  {(rb.tags || []).map((t) => (
                    <span key={t} className="tag">
                      #{t}
                    </span>
                  ))}
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  Updated {formatRelativeTime(rb.updatedAt)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <RunbookFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialData={editing}
      />
    </div>
  );
}

