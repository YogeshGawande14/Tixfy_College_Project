export function EmptyState({ message = 'No data found' }) {
  return (
    <div className="empty-state">
      <div className="icon">Tixify</div>
      <p>{message}</p>
    </div>
  );
}
