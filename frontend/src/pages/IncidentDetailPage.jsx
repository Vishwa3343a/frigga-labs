import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Send,
  BookOpen,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../api/client';
import {
  EnvBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/StatusBadge';
import { IncidentFormModal } from '../components/IncidentFormModal';
import { useToast } from '../components/Toast';
import {
  STATUSES,
  STATUS_LABELS,
  formatDateTime,
  formatRelativeTime,
} from '../utils/formatters';

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [incident, setIncident] = useState(null);
  const [relatedRunbooks, setRelatedRunbooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [note, setNote] = useState('');
  const [postingNote, setPostingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getIncident(id);
      setIncident(res.data.incident);
      setRelatedRunbooks(res.data.relatedRunbooks || []);
    } catch (err) {
      setError(err.message || 'Failed to load incident.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusChange = async (newStatus) => {
    if (!incident || newStatus === incident.status) return;
    setUpdatingStatus(true);
    try {
      const res = await api.updateIncident(incident._id, { status: newStatus });
      setIncident(res.data.incident);
      notify(`Status updated to ${STATUS_LABELS[newStatus]}`, 'success');
    } catch (err) {
      notify(err.message || 'Failed to update status', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleEditSubmit = async (payload) => {
    const res = await api.updateIncident(incident._id, payload);
    setIncident(res.data.incident);
    notify('Incident updated', 'success');
    loadDetail();
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (note.trim().length < 2) return;
    setPostingNote(true);
    try {
      const res = await api.addIncidentNote(incident._id, {
        message: note.trim(),
        type: 'note',
      });
      setIncident(res.data.incident);
      setNote('');
      notify('Timeline note added', 'success');
    } catch (err) {
      notify(err.message || 'Failed to add note', 'error');
    } finally {
      setPostingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete incident "${incident.title}"?`)) return;
    try {
      await api.deleteIncident(incident._id);
      notify('Incident deleted', 'success');
      navigate('/incidents');
    } catch (err) {
      notify(err.message || 'Delete failed', 'error');
    }
  };

  const copyCommand = async (key, cmd) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 1500);
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  if (loading) {
    return <div className="loading-screen">Loading incident details...</div>;
  }

  if (error || !incident) {
    return (
      <div className="card">
        <div className="alert alert-error" style={{ marginBottom: 14 }}>
          {error || 'Incident not found.'}
        </div>
        <Link to="/incidents" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to incidents
        </Link>
      </div>
    );
  }

  const timeline = [...(incident.timeline || [])].reverse();

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to="/incidents" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} /> Back to incidents
        </Link>
      </div>

      <header className="page-header">
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <EnvBadge environment={incident.environment} />
            <span className="tag">{incident.service}</span>
          </div>
          <h1 className="page-title">{incident.title}</h1>
          <p className="page-subtitle">
            Opened {formatDateTime(incident.createdAt)}
            {incident.resolvedAt ? ` · Resolved ${formatDateTime(incident.resolvedAt)}` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setEditOpen(true)}
          >
            <Pencil size={14} /> Edit
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={handleDelete}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </header>

      <div className="grid-detail">
        <div className="form-stack" style={{ gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Status Transition</h2>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={updatingStatus}
                  className={`btn btn-sm ${
                    incident.status === s ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => handleStatusChange(s)}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Impact Summary &amp; Post-Incident Notes</h2>
            </div>
            <div className="form-stack">
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  SUMMARY
                </div>
                <div style={{ color: incident.summary ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {incident.summary || 'No summary documented yet.'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  ROOT CAUSE
                </div>
                <div style={{ color: incident.rootCause ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {incident.rootCause || 'Not yet identified.'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                  RESOLUTION
                </div>
                <div style={{ color: incident.resolution ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {incident.resolution || 'Pending resolution details.'}
                </div>
              </div>
              {incident.tags?.length > 0 && (
                <div className="tag-list" style={{ marginTop: 4 }}>
                  {incident.tags.map((tag) => (
                    <span key={tag} className="tag">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Response Timeline</h2>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {timeline.length} event{timeline.length === 1 ? '' : 's'}
              </span>
            </div>

            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Post an investigation update or mitigation note..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={postingNote || note.trim().length < 2}
              >
                <Send size={14} /> Add
              </button>
            </form>

            <div className="timeline">
              {timeline.map((entry) => (
                <div key={entry._id || `${entry.createdAt}-${entry.message}`} className="timeline-item">
                  <div className={`timeline-dot ${entry.type}`} />
                  <div className="timeline-body">
                    <div>{entry.message}</div>
                    <div className="timeline-meta">
                      {entry.authorName} · {formatRelativeTime(entry.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={16} color="#38bdf8" />
              Linked Runbooks
            </h2>
          </div>

          {relatedRunbooks.length === 0 ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              No runbooks matched service <span className="tag">{incident.service}</span>.
              <div style={{ marginTop: 12 }}>
                <Link to="/runbooks" className="btn btn-secondary btn-sm">
                  Create runbook
                </Link>
              </div>
            </div>
          ) : (
            <div className="form-stack" style={{ gap: 14 }}>
              {relatedRunbooks.map((rb) => (
                <div
                  key={rb._id}
                  style={{
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-sm)',
                    padding: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                    <div style={{ fontWeight: 600 }}>{rb.title}</div>
                    <SeverityBadge severity={rb.severity} />
                  </div>
                  {rb.triggerCondition && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                      Trigger: {rb.triggerCondition}
                    </div>
                  )}
                  <div className="runbook-steps" style={{ marginTop: 8 }}>
                    {(rb.steps || []).map((step, i) => {
                      const key = `${rb._id}-${i}`;
                      return (
                        <div key={step._id || key} className="step-card">
                          <div className="step-head">
                            <span className="mono" style={{ color: 'var(--accent)', fontSize: 11.5 }}>
                              {step.order}.
                            </span>
                            <span>{step.title}</span>
                          </div>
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
                                {copiedId === key ? (
                                  <Check size={13} color="#10b981" />
                                ) : (
                                  <Copy size={13} />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      <IncidentFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={incident}
      />
    </div>
  );
}

