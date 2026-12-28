import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { findCourse, findUnit, kcLabel } from '../../learn/catalog';
import { guessFor } from '../../learn/engine';
import { store } from '../../learn/store';
import { Quiz, type QuizResult } from '../Quiz';

/** 問題数に応じた合格ライン(%)。4 問なら 3 問(75%)、3 問なら 2 問(67%)、5 問以上は 80% */
export function passThreshold(total: number): number {
  if (total <= 2) return 100;
  if (total === 3) return 67;
  if (total === 4) return 75;
  return 80;
}

export const PASS = 80;

export function CheckPage({ courseId, unitId }: { courseId: string; unitId: string }) {
  const unit = findUnit(courseId, unitId);
  const course = findCourse(courseId);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<QuizResult[] | null>(null);
  const seeds = useMemo(() => (unit?.check ?? []).map((_, i) => (Date.now() + i * 7919 + round) >>> 0), [unit, round]);
  if (!unit || !course) {
    return (
      <div className="page page-narrow">
        <div className="td-empty">
          <h1>単元が見つかりません</h1>
          <a className="td-btn" data-variant="primary" href="#/course">コースへ戻る</a>
        </div>
      </div>
    );
  }

  const threshold = passThreshold(unit.check.length);

  if (result) {
    const score = Math.round((result.filter((r) => r.ok).length / result.length) * 100);
    const pass = score >= threshold;
    const weak = [...new Set(result.filter((r) => !r.ok).flatMap((r) => r.problem.kcs))];
    const idx = course.units.indexOf(unit);
    const nextUnit = course.units[idx + 1];
    // 弱点 KC に対応する単元内レッスンを探す
    const lessonForKc = (kc: string) =>
      unit.lessons.find((l) => l.steps.some((st) => st.kind === 'problem' && st.problem.kcs.includes(kc)));
    return (
      <div className="page page-narrow">
        <h1>確認テストの結果</h1>
        <div className="td-stats">
          <div className="td-stat"><span className="td-stat-label">正答率</span><span className="td-stat-value">{score}<span className="td-stat-unit">%</span></span></div>
          <div className="td-stat"><span className="td-stat-label">合格ライン</span><span className="td-stat-value">{threshold}<span className="td-stat-unit">%</span></span></div>
          <div className="td-stat"><span className="td-stat-label">正解数</span><span className="td-stat-value">{result.filter((r) => r.ok).length}<span className="td-stat-unit">/ {result.length}</span></span></div>
        </div>
        <p>{pass ? (nextUnit ? '合格です。次の単元が開きました。' : '合格です。このコースの単元をすべて終えました。') : `合格は ${threshold}% 以上です。間違えた内容を見直してから、もう一度受けてください。問題の数字は毎回変わります。`}</p>
        {weak.length > 0 && (
          <div className="prose">
            <p>見直すとよい内容:</p>
            <ul>
              {weak.map((k) => {
                const l = lessonForKc(k);
                return (
                  <li key={k}>
                    {kcLabel(k)}
                    {l && <> — <a href={`#/learn/${courseId}/${unitId}/${l.id}`}>レッスン「{l.title}」を見直す</a></>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <div className="row row-end">
          {!pass && <a className="td-btn" href={`#/learn/${courseId}/${unitId}`}>単元を見直す</a>}
          {!pass && <button className="td-btn" data-variant="primary" type="button" onClick={() => { setResult(null); setRound(round + 1); }}>もう一度受ける</button>}
          {pass && (nextUnit ? <a className="td-btn" data-variant="primary" href={`#/learn/${courseId}/${nextUnit.id}`}>次の単元へ</a> : <a className="td-btn" data-variant="primary" href="#/course">コースへ戻る</a>)}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <a href={`#/learn/${courseId}/${unitId}`} className="small back-link"><ArrowLeft className="icon-sm" strokeWidth={1.75} aria-hidden /> 単元の目次</a>
      <h1>確認テスト: {unit.title}</h1>
      <p className="lead">合格ラインは {threshold}% 以上です。ヒントや答えを見た問題は不正解として数えます（コンパイルエラーは 1 回目の誤答に数えません。書く問題はまず「試しに実行」で確かめてから提出するのがおすすめです）。</p>
      <Quiz
        key={round}
        label="確認テストの進み具合"
        items={unit.check}
        seeds={seeds}
        onAnswer={(p, ok) => store.answer(p.id, p.kcs, ok, p.type === 'choice' ? guessFor(p.choices.length) : undefined)}
        onFinish={(r) => {
          const score = Math.round((r.filter((x) => x.ok).length / r.length) * 100);
          if (score >= threshold) store.update((s) => ({ passed: { ...s.passed, [unitId]: Math.max(score, s.passed[unitId] ?? 0) } }));
          setResult(r);
        }}
      />
    </div>
  );
}
