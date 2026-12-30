import { useMemo, useRef, useState } from 'react';
import { useStore, store } from '../../learn/store';
import { BKT } from '../../learn/engine';
import { computeStudyStats } from '../../learn/stats';
import { KCS } from '../../content';
import { ActivityCalendar } from '../ActivityCalendar';

const GOALS = [3, 5, 10];

export function ProgressPage() {
  const s = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const solved = s.log.filter((l) => l.ok).length;
  const stats = useMemo(() => computeStudyStats(s, 56), [s.done, s.log]); // eslint-disable-line react-hooks/exhaustive-deps
  const goal = s.dailyGoal ?? 5;
  const mastered = KCS.filter((k) => (s.kc[k.id]?.p ?? 0) >= BKT.mastered).length;
  const diag = s.tests.filter((t) => t.kind === 'diag')[0];
  const posts = s.tests.filter((t) => t.kind === 'post');

  const download = () => {
    const blob = new Blob([store.export()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const d = new Date();
    // 日付は利用者の地域の日付にする(toISOString は UTC なので、日本の朝は前日になる)
    a.download = `c-michi-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    a.click();
    const url = a.href;
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page">
      <h1>記録</h1>
      {store.saveFailed() && <div className="td-notice" data-tone="warning" role="status"><div><p className="td-notice-title">記録を保存できていません</p><p>ブラウザの設定でサイトのデータ保存が止められている可能性があります。</p></div></div>}
      <section className="td-card" aria-labelledby="sum-h">
        <h2 id="sum-h" className="sr-only">まとめ</h2>
        <div className="td-stats">
          <div className="td-stat"><span className="td-stat-label">連続学習</span><span className="td-stat-value">{stats.streak}<span className="td-stat-unit">日</span></span></div>
          <div className="td-stat"><span className="td-stat-label">身に付けた項目</span><span className="td-stat-value">{mastered}<span className="td-stat-unit">/ {KCS.length}</span></span></div>
          <div className="td-stat"><span className="td-stat-label">初見で正解</span><span className="td-stat-value">{solved}<span className="td-stat-unit">回</span></span></div>
        </div>
        <div className="stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="xs muted">直近 8 週間の学習カレンダー（学んだ日: {stats.totalDays} 日・最長連続: {stats.bestStreak} 日）</span>
            <div className="row" role="group" aria-label="1 日の目標設定">
              <span className="xs muted">1 日の目標:</span>
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="td-btn"
                  data-size="sm"
                  data-variant={goal === g ? 'primary' : 'ghost'}
                  onClick={() => store.update(() => ({ dailyGoal: g }))}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <ActivityCalendar days={stats.days} />
        </div>
      </section>

      <section className="stack" aria-labelledby="test-h">
        <h2 id="test-h">実力の伸び</h2>
        <p className="muted">診断テストと同じ形の「実力テスト」で、始めたときからどれだけ伸びたかを測ります。問題の数字は毎回変わります。</p>
        {diag ? (
          <div className="td-table-wrap">
            <table className="td-table">
              <thead><tr><th>日付</th><th>種類</th><th data-align="end">正答</th></tr></thead>
              <tbody>
                {[diag, ...posts].map((t) => (
                  <tr key={t.at}><td>{new Date(t.at).toLocaleDateString('ja-JP')}</td><td>{t.kind === 'diag' ? '診断テスト' : '実力テスト'}</td><td data-align="end">{t.score} / {t.total}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="small muted">まだ診断テストを受けていません。</p>}
        <div className="row"><a className="td-btn" href={diag ? '#/diag/post' : '#/diag'}>{diag ? '実力テストを受ける' : '診断テストを受ける'}</a></div>
      </section>

      <section className="stack" aria-labelledby="kc-h">
        <h2 id="kc-h">項目ごとの習得度</h2>
        <p className="small muted">解いた問題の正誤から推定しています。95% を超えると「身に付いた」とみなします。</p>
        <div className="td-table-wrap">
          <table className="td-table">
            <thead><tr><th>項目</th><th data-align="end">解いた数</th><th>習得度</th></tr></thead>
            <tbody>
              {KCS.map((k) => {
                const st = s.kc[k.id];
                const p = Math.round((st?.p ?? 0) * 100);
                return (
                  <tr key={k.id}>
                    <td>{k.label}</td>
                    <td data-align="end">{st?.attempts ?? 0}</td>
                    <td><span className="kc-meter-cell"><span className="meter"><i style={{ width: `${p}%` }} /></span><span className="num small">{st ? `${p}%` : '—'}</span></span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack" aria-labelledby="data-h">
        <h2 id="data-h">記録の持ち出し</h2>
        <p className="small muted">記録はこの端末のブラウザにだけ保存されています。別の端末へ移すときや、念のための控えに使ってください。</p>
        <div className="row">
          <button className="td-btn" type="button" onClick={download}>記録を書き出す</button>
          <button className="td-btn" type="button" onClick={() => file.current?.click()}>記録を読み込む</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setMsg(store.import(await f.text()) ? '記録を読み込みました。' : 'このファイルは読み込めませんでした。書き出した JSON ファイルを選んでください。');
            e.target.value = '';
          }} />
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>
    </div>
  );
}
