import { useCallback, useEffect, useState } from 'react';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import type { RunResult } from '../interp/interp';
import { CodeView } from './CodeView';
import { MemoryView } from './MemoryView';
import { ErrorNotice } from './RunPanel';

interface Props {
  code: string;
  result: RunResult;
  /** 予測してから見るモードで始める */
  predictFirst?: boolean;
}

/** 1 行ずつ進めたり戻したりしながら、メモリの様子を見る */
export function Stepper({ code, result, predictFirst = false }: Props) {
  const trace = result.trace;
  const [i, setI] = useState(0);
  const [predict, setPredict] = useState(predictFirst);
  const [showAddr, setShowAddr] = useState(false);
  const [revealed, setRevealed] = useState(true);
  const last = Math.max(0, trace.length - 1);

  useEffect(() => { setI(0); setRevealed(true); }, [result]);

  const go = useCallback((n: number) => {
    const to = Math.max(0, Math.min(last, n));
    // 予測モードでは、1 つ進めるとき変わった値を隠し、もう一度押すと見せる
    if (predict && to === i + 1 && revealed) { setI(to); setRevealed(false); return; }
    if (predict && !revealed && to === i + 1) { setRevealed(true); return; }
    setRevealed(true);
    setI(to);
  }, [last, predict, revealed, i]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); if (!(i === last && revealed)) go(i + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (i > 0) go(i - 1); }
  };

  if (trace.length === 0) return null;
  const s = trace[i];
  const prev = i > 0 ? trace[i - 1] : undefined;
  const isLast = i === last;
  const hiding = predict && !revealed;
  const err = isLast && !hiding && result.error && result.error.kind !== 'compile' ? result.error : undefined;
  // 予測待ちの間は、今まさに実行して結果が隠れている直前の行をハイライトする
  const displayLine = hiding && prev ? prev.line : s.line;
  const atStart = i === 0;
  const atEnd = isLast && revealed;

  return (
    <div className="stack step-root" onKeyDown={onKey}>
      <div className="step-controls" role="group" aria-label="ステップ実行">
        <button className="td-btn" data-size="sm" data-icon-only type="button" aria-label="最初へ" aria-disabled={atStart} onClick={() => !atStart && go(0)}><ChevronFirst className="icon-sm" strokeWidth={1.75} aria-hidden /></button>
        <button className="td-btn" data-size="sm" data-icon-only type="button" aria-label="1 行戻る(←)" aria-disabled={atStart} onClick={() => !atStart && go(i - 1)}><ChevronLeft className="icon-sm" strokeWidth={1.75} aria-hidden /></button>
        <button className="td-btn" data-size="sm" data-variant="primary" type="button" aria-label={hiding ? '答えを見る(→)' : '1 行進める(→)'} aria-disabled={atEnd} onClick={() => !atEnd && go(i + 1)}>
          {hiding ? <><Eye className="icon-sm" strokeWidth={1.75} aria-hidden />答えを見る</> : <>1 行進める<ChevronRight className="icon-sm" strokeWidth={1.75} aria-hidden /></>}
        </button>
        <button className="td-btn" data-size="sm" data-icon-only type="button" aria-label="最後へ" aria-disabled={isLast && revealed} onClick={() => !(isLast && revealed) && go(last)}><ChevronLast className="icon-sm" strokeWidth={1.75} aria-hidden /></button>
        <input type="range" min={0} max={last} value={i} onChange={(e) => { setRevealed(true); setI(+e.target.value); }} aria-label="何歩目かを選ぶ" />
        <span className="step-count" aria-live="polite">{i + 1} / {trace.length}</span>
        <label className="step-predict">
          <span>予測</span>
          <input className="td-switch" type="checkbox" role="switch" aria-label="予測してから見る" checked={predict} onChange={(e) => { setPredict(e.target.checked); setRevealed(true); }} />
        </label>
        <label className="step-predict">
          <span>番地</span>
          <input className="td-switch" type="checkbox" role="switch" aria-label="番地とサイズを表示" checked={showAddr} onChange={(e) => setShowAddr(e.target.checked)} />
        </label>
      </div>
      {hiding && <p className="xs muted" role="status">→ の行を実行しました。どの値がどう変わったか予想してから「答えを見る」を押してください。</p>}
      <div className="stepper">
        <div className="stack">
          <CodeView code={code} current={displayLine} errorLine={err?.line} />
          <div>
            <p className="label-sm">ここまでの出力</p>
            <pre className="output">{result.stdout.slice(0, hiding && prev ? prev.out : s.out)}</pre>
          </div>
          {!hiding && s.event && <p className="step-event">{s.event}</p>}
        </div>
        <div className="stack">
          <p className="xs muted">{hiding ? '→ の行を実行した直後(変化した値を隠しています)' : isLast ? '実行が終わった時点のメモリ' : '→ の行を実行する前のメモリ（点線＝未初期化）'}</p>
          <MemoryView snap={s} prev={prev} hideChanges={hiding} bad={err?.detail} showAddr={showAddr} />
          {err && <ErrorNotice error={err} />}
        </div>
      </div>
    </div>
  );
}
