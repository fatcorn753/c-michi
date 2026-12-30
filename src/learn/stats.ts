// 学習履歴(done / log)から日次カウント・連続学習日数(ストリーク)・カレンダー用データを集計する
import type { State } from './store';

export interface DayActivity {
  key: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3;
  isToday: boolean;
}

export interface StudyStats {
  todayCount: number;
  streak: number;
  bestStreak: number;
  totalDays: number;
  days: DayActivity[];
}

export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeStudyStats(s: State, numDays = 56, now = Date.now()): StudyStats {
  const counts = new Map<string, number>();
  const bump = (t: number) => {
    if (!Number.isFinite(t)) return;
    const k = dayKey(t);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  };
  for (const t of Object.values(s.done)) bump(t);
  for (const l of s.log) bump(l.t);

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const todayK = dayKey(today.getTime());
  const todayCount = counts.get(todayK) ?? 0;

  // 連続学習日数: 今日まだ 0 件でも昨日まで続いていればストリークを維持して見せる
  let streak = 0;
  const cursor = new Date(today);
  if ((counts.get(todayK) ?? 0) === 0) cursor.setDate(cursor.getDate() - 1);
  while ((counts.get(dayKey(cursor.getTime())) ?? 0) > 0) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // 過去最長ストリーク
  const sortedKeys = [...counts.keys()].sort();
  let bestStreak = 0;
  let run = 0;
  let prevMs = -Infinity;
  for (const k of sortedKeys) {
    const [y, m, d] = k.split('-').map(Number);
    const ms = new Date(y, m - 1, d).getTime();
    if (prevMs !== -Infinity && Math.round((ms - prevMs) / 86_400_000) === 1) run++;
    else run = 1;
    if (run > bestStreak) bestStreak = run;
    prevMs = ms;
  }

  // 直近 numDays 日分のカレンダーマス
  const days: DayActivity[] = [];
  for (let i = numDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dayKey(d.getTime());
    const count = counts.get(key) ?? 0;
    const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : 3;
    days.push({
      key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      count,
      level,
      isToday: key === todayK,
    });
  }

  return { todayCount, streak, bestStreak, totalDays: counts.size, days };
}
