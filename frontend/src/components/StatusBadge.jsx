import { STATUS_LABELS } from '../utils/formatters';

export function SeverityBadge({ severity }) {
  return <span className={`badge badge-${severity}`}>{severity}</span>;
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function EnvBadge({ environment }) {
  return <span className="badge badge-env">{environment}</span>;
}

