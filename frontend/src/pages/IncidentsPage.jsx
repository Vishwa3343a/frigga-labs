import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  Download,
} from 'lucide-react';
import { api } from '../api/client';
import {
  EnvBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/StatusBadge';
import { IncidentFormModal } from '../components/IncidentFormModal';
import { EmptyState } from '../components/EmptyState';
import { useToast } from '../components/Toast';
import {
  ENVIRONMENTS,
  SEVERITIES,
  STATUSES,
  STATUS_LABELS,
  formatRelativeTime,
} from '../utils/formatters';

export function IncidentsPage() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [severity, setSeverity] = useState(searchParams.get('severity') || '');
  const [environment, setEnvironment] = useState(searchParams.get('environment') || '');
  const [service, setService] = useState(searchParams.get('service') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listIncidents({
        search: search.trim() || undefined,
        status: status || undefined,
        severity: severity || undefined,
        environment: environment || undefined,
        service: service || undefined,
        sort,
        page,
        limit: 12,
      });
      setItems(res.data.items);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(err.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [search, status, severity, environment, service, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadIncidents();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadIncidents]);

  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setSeverity('');
    setEnvironment('');
    setService('');
    setSort('newest');
    setPage(1);
    setSearchParams({});
  };

  const hasFilters = Boolean(search || status || severity || environment || service);

  const handleSave = async (payload) => {
    if (editing) {
      await api.updateIncident(editing._id, payload);
      notify('Incident updated', 'success');
    } else {
      await api.createIncident(payload);
      notify('Incident created', 'success');
    }
    setEditing(null);
    loadIncidents();
  };

  const handleDelete = async (inc) => {
    if (!window.confirm(`Delete incident "${inc.title}"?`)) return;
    try {
      await api.deleteIncident(inc._id);
      notify('Incident deleted', 'success');
      loadIncidents();
    } catch (err) {
      notify(err.message || 'Delete failed', 'error');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await api.exportIncidents({
        search: search.trim() || undefined,
        status: status || undefined,
        severity: severity || undefined,
        environment: environment || undefined,
        service: service || undefined,
        sort,
      });
      const url = URL.createObjectURL(csv);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'incidents.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notify(err.message || 'Failed to export incidents.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Incidents</h1>
          <p className="page-subtitle">
            Triage, filter, and manage active and historical cloud incidents.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExport}
            disabled={exporting}
          >
            <Download size={16} /> {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Report Incident
          </button>
        </div>
      </header>

      <div className="card">
        <div className="toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              className="input"
              placeholder="Search title, service, summary, or tags..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by environment"
            value={environment}
            onChange={(e) => {
              setEnvironment(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All envs</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env.charAt(0).toUpperCase() + env.slice(1)}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Sort incidents"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="severity">Highest severity</option>
            <option value="updated">Recently updated</option>
            <option value="oldest">Oldest first</option>
          </select>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {service && (
          <div style={{ marginBottom: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Filtered by service: <span className="tag">{service}</span>
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="loading-screen">Loading incidents...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title={hasFilters ? 'No matching incidents' : 'No incidents recorded'}
            description={
              hasFilters
                ? 'Try relaxing your search query or clearing active filters.'
                : 'Create your first incident to begin tracking response timelines.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  Report Incident
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Incident</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Environment</th>
                    <th>Updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((inc) => (
                    <tr key={inc._id}>
                      <td>
                        <Link to={`/incidents/${inc._id}`} className="row-title">
                          {inc.title}
                        </Link>
                        <div className="row-sub">
                          <span className="mono">{inc.service}</span>
                          {inc.tags?.length > 0 && ` · ${inc.tags.slice(0, 3).join(', ')}`}
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td>
                        <StatusBadge status={inc.status} />
                      </td>
                      <td>
                        <EnvBadge environment={inc.environment} />
                      </td>
                      <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                        {formatRelativeTime(inc.updatedAt)}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Edit incident"
                            onClick={() => {
                              setEditing(inc);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            aria-label="Delete incident"
                            onClick={() => handleDelete(inc)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="pagination">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <IncidentFormModal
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

