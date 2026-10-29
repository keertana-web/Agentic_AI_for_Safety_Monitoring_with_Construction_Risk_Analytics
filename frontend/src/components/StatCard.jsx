import { ArrowUpRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-title">{title}</span>
        <span className={`stat-card-icon ${color || ""}`}>
          {Icon ? <Icon size={21} /> : null}
        </span>
      </div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-footer">
        <span>{subtitle}</span>
        <ArrowUpRight size={16} aria-hidden="true" />
      </div>
    </article>
  );
}
