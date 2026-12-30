import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { dueReviews, nextReviewTime } from '../../learn/catalog';
import { store, useStore } from '../../learn/store';
import { Quiz, type QuizResult } from '../Quiz';

export function Review() {
  const s = useStore();
  const [session, setSession] = useState(0);
  const [quick, setQuick] = useState(true);
  const [done, setDone] = useState<QuizResult[] | null>(null);
  // 始めた時点の問題で固定する(解いている途中で一覧が変わらないように)
  const allItems = useMemo(() => dueReviews(store.get()), [session]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = quick && allItems.length > 3 ? allItems.slice(0, 3) : allItems;
  const seeds = useMemo(() => items.map((_, i) => (Date.now() + i * 104729) >>> 0), [items]);
  const upcoming = nextReviewTime(s);

  if (done) {
    const ok = done.filter((r) => r.ok).length;
    return (
      <div className="page page-narrow">
        <h1>復習が終わりました</h1>
        <p>{done.length} 問中 {ok} 問を最初の答えで正解しました。間違えた問題は、半日〜1 日後にもう一度出ます。</p>
        <div className="row">
          <button className="td-btn" type="button" onClick={() => { setDone(null); setSession(session + 1); }}>残りの復習を確かめる</button>
          <a className="td-btn" data-variant="primary" href="#/course">コースへ進む</a>
        </div>
      </div>
    );
  }
  if (allItems.length === 0) {
    return (
      <div className="page page-narrow">
        <div className="td-empty">
          <RotateCcw className="icon" strokeWidth={1.75} aria-hidden />
          <p className="td-empty-title">いま復習する問題はありません</p>
          <p>{upcoming ? `次の復習は ${new Date(upcoming).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })} ごろに出ます。` : 'レッスンで解いた問題が、忘れかけたころにここへ出ます。'}</p>
          <a className="td-btn" data-variant="primary" href="#/course">レッスンを進める</a>
        </div>
      </div>
    );
  }
  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>復習</h1>
          <p className="lead">前に解いた問題の、数字を変えた版です（目安: 約 {Math.max(1, Math.round(items.length * 0.7))} 分）。</p>
        </div>
        {allItems.length > 3 && (
          <button className="td-btn" data-size="sm" type="button" onClick={() => { setQuick(!quick); setSession(session + 1); }}>
            {quick ? `全 ${allItems.length} 問まとめて解く` : '3 問だけサクッと解く'}
          </button>
        )}
      </div>
      <Quiz key={`${session}-${quick ? 'q' : 'a'}`} label="復習の進み具合" items={items} seeds={seeds} onAnswer={(p, ok) => store.answer(p.id, p.kcs, ok)} onFinish={setDone} />
    </div>
  );
}
