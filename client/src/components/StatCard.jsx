export default function StatCard({ title, value, icon: Icon, tone = 'blue', hint }) {
  return (
    <article className="card stat-card">
      <div className={`stat-icon stat-icon-${tone}`} aria-hidden="true">
        <Icon size={19} />
      </div>
      <div className="stat-copy">
        <p className="stat-label">{title}</p>
        <p className="stat-value">{value}</p>
        {hint && <p className="stat-hint">{hint}</p>}
      </div>
    </article>
  );
}
