export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && <Icon size={32} style={{ opacity: 0.45 }} />}
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

