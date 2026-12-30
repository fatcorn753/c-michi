import type { DayActivity } from '../learn/stats';

/** 直近の日ごとの学習量を控えめな草マップで表示する */
export function ActivityCalendar({ days, compact = false }: { days: DayActivity[]; compact?: boolean }) {
  return (
    <div className={`cal${compact ? ' cal-compact' : ''}`} role="img" aria-label={`直近 ${days.length} 日間の学習記録`}>
      {days.map((d) => (
        <span
          key={d.key}
          className="cal-cell"
          data-level={d.level}
          data-today={d.isToday ? '' : undefined}
          title={`${d.label}: ${d.count > 0 ? `${d.count} 件の学習` : 'お休み'}`}
        />
      ))}
    </div>
  );
}
