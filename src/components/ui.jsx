import { progressState } from '../utils/calc';
import { diffDays, today, fmtDate } from '../utils/helpers';

export function ProgressBar({ percent, tone }) {
  const cls = tone ?? progressState(percent);
  const clamped = Math.max(0, Math.min(percent, 100));
  return (
    <div className={`bar ${cls}`} role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${clamped}%` }} />
    </div>
  );
}

export function Pill({ tone = '', children }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

export function Notice({ children }) {
  return <div className="notice">{children}</div>;
}

export function Alerts({ alerts }) {
  return alerts.map((a, i) => (
    <div key={i} className={`alert ${a.level}`} role="alert">
      {a.text}
    </div>
  ));
}

export function PageHead({ eyebrow, title, subtitle, children }) {
  return (
    <div className="pagehead">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

/** items: [{ label, value, sub, tone }] */
export function StatStrip({ items, columns }) {
  return (
    <div className="strip" style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}>
      {items.map((it) => (
        <div key={it.label}>
          <div className="eyebrow">{it.label}</div>
          <div className={`v ${it.tone || ''}`}>{it.value}</div>
          {it.sub && <div className="s">{it.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export function DueBadge({ due }) {
  const dd = diffDays(due, today());
  if (dd < 0) return <Pill tone="bad">Overdue {-dd}d</Pill>;
  if (dd === 0) return <Pill tone="warn">Due today</Pill>;
  if (dd <= 7) return <Pill tone="warn">Due in {dd}d</Pill>;
  return <Pill>Due in {dd}d</Pill>;
}

export const DueDate = ({ due }) => <>{fmtDate(due)}</>;

export function Logo() {
  return (
    <svg className="mark" viewBox="0 0 30 30" aria-hidden="true">
      <rect width="30" height="30" rx="7" fill="currentColor" opacity=".18" />
      <rect x="6" y="15" width="4.5" height="9" rx="1" fill="currentColor" />
      <rect x="12.7" y="10" width="4.5" height="14" rx="1" fill="currentColor" />
      <rect x="19.5" y="5" width="4.5" height="19" rx="1" fill="currentColor" />
    </svg>
  );
}
