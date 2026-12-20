import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
  Plus,
  ArrowRight,
  Server,
} from 'lucide-react';
import { api } from '../api/client';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge';
import { IncidentFormModal } from '../components/IncidentFormModal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../components/Toast';
import {
  SEVERITIES,
  STATUSES,
  STATUS_LABELS,
  formatDuration,
  formatRelativeTime,
} from '../utils/formatters';

const STATUS_COLORS = {
  open: '#f43f5e',
  investigating: '#f59e0b',
  mitigated: '#38bdf8',
  resolved: '#10b981',
};

const SEVERITY_COLORS = {
  P1: '#f43f5e',
  P2: '#f97316',
  P3: '#eab308',
  P4: '#60a5fa',
};

export function DashboardPage() {
  const { notify } = useToast();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSummary();
      setSummary(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleCreateIncident = async (payload) => {
    await api.createIncident(payload);
    notify('Incident created successfully', 'success');
    loadSummary();
  };

  if (loading) {
    return <div className="loading-screen">Loading reliability metrics...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div className="alert alert-error" style={{ marginBottom: 12 }}>
          {error}
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadSummary}>
          Retry
        </button>
      </div>
    );
  }

  const total = summary?.totalIncidents || 0;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Reliability Overview</h1>
          <p className="page-subtitle">
            Live snapshot of active incidents, resolution speed, and runbook coverage.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={16} /> Report Incident
        </button>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Active Incidents</span>
            <AlertTriangle size={16} color="#f43f5e" />
          </div>
          <div className="kpi-value">{summary.activeIncidents}</div>
          <div className="kpi-foot">
            {summary.bySeverity.P1 || 0} P1 total across workspace
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Resolved</span>
            <CheckCircle2 size={16} color="#10b981" />
          </div>
          <div className="kpi-value">{summary.resolvedIncidents}</div>
          <div className="kpi-foot">Of {total} recorded incidents</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Avg MTTR</span>
            <Clock size={16} color="#38bdf8" />
          </div>
          <div className="kpi-value">{formatDuration(summary.mttrMinutes)}</div>
          <div className="kpi-foot">Mean time to resolve</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Runbooks</span>
            <BookOpen size={16} color="#a78bfa" />
          </div>
          <div className="kpi-value">{summary.runbookCount}</div>
          <div className="kpi-foot">Standard operating procedures</div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Incidents by Status</h2>
          </div>
          <div className="bar-list">
            {STATUSES.map((status) => {
              const count = summary.byStatus[status] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={status}>
                  <div className="bar-item-head">
                    <span>{STATUS_LABELS[status]}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: STATUS_COLORS[status],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Severity Breakdown</h2>
          </div>
          <div className="bar-list">
            {SEVERITIES.map((sev) => {
              const count = summary.bySeverity[sev] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={sev}>
                  <div className="bar-item-head">
                    <span className="mono">{sev}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${pct}%`,
                        background: SEVERITY_COLORS[sev],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid-detail">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recently Updated Incidents</h2>
            <Link to="/incidents" className="btn btn-ghost btn-sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {summary.recentIncidents.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No incidents yet"
              description="Report your first incident to start tracking timelines and MTTR."
              action={
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setCreateOpen(true)}
                >
                  Report Incident
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recentIncidents.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} className="row-title">
                          {inc.title}
                        </Link>
                        <div className="row-sub mono">{inc.service}</div>
                      </td>
                      <td>
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge status={inc.status} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {formatRelativeTime(inc.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Impacted Services</h2>
          </div>
          {summary.impactedServices.length === 0 ? (
            <EmptyState
              icon={Server}
              title="All services healthy"
              description="No unresolved incidents are affecting any service right now."
            />
          ) : (
            <div className="form-stack" style={{ gap: 10 }}>
              {summary.impactedServices.map((svc) => (
                <Link
                  key={svc.service}
                  to={`/incidents?service=${encodeURIComponent(svc.service)}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div className="mono" style={{ fontWeight: 500 }}>
                      {svc.service}
                    </div>
                    <div className="row-sub">
                      {svc.activeCount} active incident{svc.activeCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <SeverityBadge severity={svc.highestSeverity} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <IncidentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateIncident}
      />
    </div>
  );
}

