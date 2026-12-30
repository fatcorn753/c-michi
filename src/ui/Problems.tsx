import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Info, Lightbulb, Plus, RotateCcw, Square, X, XCircle } from 'lucide-react';
import type { Problem } from '../content/types';
import { run, type RunResult } from '../interp/interp';
import { runAsync, stopRun } from '../interp/runAsync';
import { checkPredict, checkTraceCell, fillBlanks, instantiate, referenceCode, runTests, traceRows, type Grade } from '../learn/grade';
import { rng } from '../learn/engine';
import { store } from '../learn/store';
import { CodeView } from './CodeView';
import { LazyCodeEditor } from './LazyCodeEditor';
import { RunPanel } from './RunPanel';
import { Stepper } from './Stepper';

const ic = { strokeWidth: 1.75, 'aria-hidden': true } as const;

export interface ProblemProps {
  problem: Problem;
  seed: number;
  /** 最初の答え合わせの結果を 1 回だけ知らせる(習得度の推定に使う) */
  onResult: (firstTryOk: boolean) => void;
  /** 正解したか、答えを見たら、次へ進めるようになる */
  onSolved: () => void;
}

export function ProblemView(props: ProblemProps) {
  const p = useMemo(() => instantiate(props.problem, props.seed), [props.problem, props.seed]);
  const reported = useRef(false);
  useEffect(() => { reported.current = false; }, [p]);
  // recordOk: BKT・テスト得点上の正誤 / advance: 次へ進めるようにするか
  const report = (recordOk: boolean, advance = recordOk) => {
    if (!reported.current) { reported.current = true; props.onResult(recordOk); }
    if (advance) props.onSolved();
  };
  const giveUp = () => { report(false, true); };
  const common = { report, giveUp };
  return (
    <div className="problem">
      <p className="problem-prompt"><Inline text={p.prompt} /></p>
      {p.type === 'predict' && <Predict p={p} {...common} />}
      {p.type === 'choice' && <Choice p={p} {...common} />}
      {p.type === 'trace' && <Trace p={p} {...common} />}
      {p.type === 'parsons' && <Parsons p={p} seed={props.seed} {...common} />}
      {p.type === 'fill' && <Fill p={p} {...common} />}
      {p.type === 'write' && <Write p={p} {...common} />}
    </div>
  );
}

interface Common { report: (recordOk: boolean, advance?: boolean) => void; giveUp: () => void }

function Verdict({ ok, neutral, title, children }: { ok: boolean; neutral?: boolean; title?: string; children?: React.ReactNode }) {
  const tone = neutral ? undefined : ok ? 'success' : 'error';
  return (
    <div className="td-notice" data-tone={tone} role="status">
      {neutral ? <Info className="icon" {...ic} /> : ok ? <CheckCircle2 className="icon" {...ic} /> : <XCircle className="icon" {...ic} />}
      <div>
        <p className="td-notice-title">{title ?? (ok ? '正解です' : 'もう一度考えてみましょう')}</p>
        {children}
      </div>
    </div>
  );
}

function Explain({ text }: { text?: string }) {
  if (!text) return null;
  return <div className="prose small"><p><Inline text={text} /></p></div>;
}

/** 置いてあるファイル(名前と中身)を並べて見せる */
export function FilesView({ files, label = '最初に置いてあるファイル' }: { files?: Record<string, string>; label?: string }) {
  const list = Object.entries(files ?? {});
  if (list.length === 0) return null;
  return (
    <div className="stack">
      {list.map(([name, text]) => (
        <div key={name}><p className="label-sm">{label}: {name}</p><pre className="output">{text || '(空)'}</pre></div>
      ))}
    </div>
  );
}

// ───── 出力の予測 ─────
function Predict({ p, report, giveUp }: { p: Problem & { type: 'predict' } } & Common) {
  const [ans, setAns] = useState('');
  const [res, setRes] = useState<{ ok: boolean; run: RunResult; dontKnow: boolean } | null>(null);
  const [step, setStep] = useState(false);
  const check = (dontKnow = false) => {
    const r = run(p.code, { stdin: p.stdin, files: p.files, trace: true });
    const ok = !dontKnow && checkPredict(ans, r.stdout);
    setRes({ ok, run: r, dontKnow });
    // 予測はやり直せないので、外れても答えを見たことにして先へ進めるようにする
    if (ok) report(true, true); else giveUp();
  };
  return (
    <>
      <CodeView code={p.code} />
      {p.stdin && <div><p className="label-sm">入力</p><pre className="output">{p.stdin}</pre></div>}
      <FilesView files={p.files} />
      <div className="td-field">
        <label className="td-label" htmlFor={`pr-${p.id}`}>このプログラムの出力</label>
        <textarea
          className="td-input" id={`pr-${p.id}`} rows={3} value={ans}
          onChange={(e) => setAns(e.target.value)}
          onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !res) { e.preventDefault(); check(); } }}
          spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }} readOnly={!!res}
        />
        <p className="td-help">複数行が出るときは改行して書いてください（最後の改行は省略してもかまいません）。</p>
      </div>
      {!res ? (
        <div className="row row-end">
          <button className="td-btn" data-variant="ghost" type="button" onClick={() => { setAns(''); check(true); }}>分からない</button>
          <button className="td-btn" data-variant="primary" type="button" onClick={() => check()}>実行して確かめる</button>
        </div>
      ) : (
        <div className="feedback">
          <Verdict ok={res.ok} neutral={res.dontKnow} title={res.dontKnow ? '実際の出力' : res.ok ? '正解です' : '予測と違いました'}>
            {!res.ok && <p>{res.dontKnow ? '「1 行ずつ動きを見る」で、なぜこの出力になるかを確かめてください。' : '実際の出力と比べて、どこで考えがずれたかを 1 行ずつ確かめてください。'}</p>}
          </Verdict>
          {res.dontKnow ? (
            <div><p className="label-sm">実際の出力</p><pre className="output">{res.run.stdout}</pre></div>
          ) : (
            <div className="diff">
              <div><p className="label-sm">あなたの予測</p><pre className="output">{ans}</pre></div>
              <div><p className="label-sm">実際の出力</p><pre className="output">{res.run.stdout}</pre></div>
            </div>
          )}
          <Explain text={p.explain} />
          {!step ? (
            <div><button className="td-btn" type="button" onClick={() => setStep(true)}>1 行ずつ動きを見る</button></div>
          ) : (
            <Stepper code={p.code} result={res.run} />
          )}
        </div>
      )}
    </>
  );
}

// ───── 選択肢 ─────
function Choice({ p, report, giveUp }: { p: Problem & { type: 'choice' } } & Common) {
  const [picked, setPicked] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const solved = picked.includes(p.answer);
  // 「分からない」を選んだときと、答えを見たときは、中立表示で正解を示して先へ進めるようにする
  const reveal = (extra: number[] = []) => { setPicked([...picked, ...extra, p.answer]); setRevealed(true); giveUp(); };
  const pick = (i: number) => {
    if (solved || picked.includes(i)) return;
    if (p.choices[i].text === '分からない') { reveal([i]); return; }
    if (picked.length === 0) report(i === p.answer);
    else if (i === p.answer) report(false, true);
    setPicked([...picked, i]);
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useEffect(() => {
    if (solved) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const n = Number(e.key);
      if (n >= 1 && n <= p.choices.length) { e.preventDefault(); pickRef.current(n - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [solved, p.choices.length]);
  const last = picked[picked.length - 1];
  const answerWhy = p.choices[p.answer].why;
  const showWhyOnReveal = answerWhy && answerWhy !== 'そのとおりです。';
  return (
    <>
      {p.code && <CodeView code={p.code} />}
      <div className="choices" role="group" aria-label="選択肢">
        {p.choices.map((c, i) => {
          const isPicked = picked.includes(i);
          const result = isPicked ? (i === p.answer ? 'right' : 'wrong') : undefined;
          return (
            <button
              key={i} type="button" className="choice" onClick={() => pick(i)}
              aria-pressed={isPicked}
              data-result={result}
            >
              <span className="choice-key">{i + 1}</span>
              <span className="choice-text"><Inline text={c.text} /></span>
              {result === 'right' && <CheckCircle2 className="icon-sm choice-mark" {...ic} />}
              {result === 'wrong' && <XCircle className="icon-sm choice-mark" {...ic} />}
            </button>
          );
        })}
      </div>
      {last !== undefined && (
        <div className="feedback">
          {revealed ? (
            <Verdict ok={false} neutral title={`答えは ${p.answer + 1} です`}>
              {showWhyOnReveal && <p><Inline text={answerWhy} /></p>}
              {!showWhyOnReveal && <p>上の「{p.answer + 1}」が正解です。</p>}
            </Verdict>
          ) : (
            <Verdict ok={last === p.answer}><p><Inline text={p.choices[last].why} /></p></Verdict>
          )}
          {solved && <Explain text={p.explain} />}
          {!solved && <div><button className="td-btn" data-variant="ghost" type="button" onClick={() => reveal()}>答えを見る</button></div>}
        </div>
      )}
    </>
  );
}

/** `code` を等幅で見せる、ごく小さな整形 */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return <>{parts.map((s, i) => (s.startsWith('`') ? <code key={i} className="inline-code">{s.slice(1, -1)}</code> : s))}</>;
}

// ───── トレース表 ─────
function Trace({ p, report, giveUp }: { p: Problem & { type: 'trace' } } & Common) {
  const want = useMemo(() => traceRows(p), [p]);
  const multi = want.length > 1;
  const [cells, setCells] = useState<string[][]>(() => want.map((r) => r.map(() => '')));
  const [marks, setMarks] = useState<boolean[][] | null>(null);
  const [tries, setTries] = useState(0);
  const [shown, setShown] = useState(false);
  const allOk = marks?.every((r) => r.every(Boolean));
  const check = () => {
    const m = want.map((r, i) => r.map((w, j) => checkTraceCell(cells[i][j], w)));
    setMarks(m);
    setTries(tries + 1);
    const ok = m.every((r) => r.every(Boolean));
    report(ok, ok);
  };
  const show = () => { setCells(want.map((r) => [...r])); setMarks(want.map((r) => r.map(() => true))); setShown(true); giveUp(); };
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!(allOk || shown)) check(); }}>
      <CodeView code={p.code} current={p.line} />
      <p className="small muted">
        {multi
          ? `${p.line} 行目(→ の行)に来るたびに、その行を実行する前の値を書いてください。値が決まっていないときは「?」と書きます。`
          : `${p.line} 行目(→ の行)に到達したときの、その行を実行する前の値を書いてください。値が決まっていないときは「?」と書きます。`}
      </p>
      <div className="td-table-wrap">
        <table className="td-table trace-table">
          <thead><tr>{multi && <th>回目</th>}{p.vars.map((v) => <th key={v}><code>{v}</code></th>)}</tr></thead>
          <tbody>
            {want.map((r, i) => (
              <tr key={i}>
                {multi && <td>{i + 1}</td>}
                {r.map((_, j) => (
                  <td key={j}>
                    <div className="trace-cell">
                      <input
                        className="td-input" inputMode="text" autoComplete="off" spellCheck={false}
                        aria-label={multi ? `${i + 1} 回目の ${p.vars[j]}` : `${p.vars[j]} の値`}
                        aria-invalid={marks ? !marks[i][j] : undefined}
                        value={cells[i][j]} readOnly={shown || allOk}
                        data-result={marks ? (marks[i][j] ? 'right' : 'wrong') : undefined}
                        onChange={(e) => { const c = cells.map((x) => [...x]); c[i][j] = e.target.value; setCells(c); }}
                      />
                      {marks && (
                        <span className="trace-mark" data-result={marks[i][j] ? 'right' : 'wrong'} aria-label={marks[i][j] ? '正解' : '不正解'}>
                          {marks[i][j] ? '○' : '×'}
                        </span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!(allOk || shown) && (
        <div className="row row-end">
          {tries >= 2 && <button className="td-btn" data-variant="ghost" type="button" onClick={show}>答えを見る</button>}
          <button className="td-btn" data-variant="primary" type="submit">答え合わせ</button>
        </div>
      )}
      {marks && (
        <Verdict ok={!!allOk} neutral={shown} title={shown ? '答えを表示しました' : undefined}>
          {!allOk && !shown && <p>{multi ? '× の付いた欄が違います。1 周ごとに、どの値が変わるかを確かめてください。' : '× の付いた欄が違います。上から 1 行ずつ、値の変化を確かめてください。'}</p>}
        </Verdict>
      )}
      {(allOk || shown) && <Explain text={p.explain} />}
    </form>
  );
}

// ───── 並べ替え(Parsons) ─────
function Parsons({ p, seed, report, giveUp }: { p: Problem & { type: 'parsons' }; seed: number } & Common) {
  const pool0 = useMemo(() => {
    const items = [...p.lines, ...(p.distractors ?? [])].map((text, i) => ({ id: i, text }));
    const r = rng(seed + 7);
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    return items;
  }, [p, seed]);
  const [pool, setPool] = useState(pool0);
  const [ans, setAns] = useState<{ id: number; text: string }[]>([]);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [tries, setTries] = useState(0);
  const [shown, setShown] = useState(false);
  const poolRef = useRef<HTMLUListElement>(null);
  const ansRef = useRef<HTMLOListElement>(null);
  const ref = referenceCode(p);
  const code = [p.before ?? '', ...ans.map((a) => a.text), p.after ?? ''].filter(Boolean).join('\n');
  const focusItem = (list: HTMLElement | null, idx: number) => {
    requestAnimationFrame(() => {
      const items = list?.querySelectorAll<HTMLButtonElement>('li > button:first-of-type, li button');
      if (!items || items.length === 0) return;
      const lis = list?.querySelectorAll<HTMLLIElement>('li');
      const targetLi = lis?.[Math.max(0, Math.min(idx, (lis?.length ?? 1) - 1))];
      targetLi?.querySelector<HTMLButtonElement>('button')?.focus();
    });
  };
  const move = (i: number, d: number) => {
    const a = [...ans];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setAns(a); setGrade(null);
  };
  const check = () => {
    const g = runTests(code, ref, p.tests);
    setGrade(g); setTries(tries + 1); report(g.ok, g.ok);
  };
  const show = () => { setAns(p.lines.map((text, i) => ({ id: i, text }))); setPool(pool0.filter((x) => x.id >= p.lines.length)); setGrade(null); setShown(true); giveUp(); };
  return (
    <>
      <div className="parsons">
        <div>
          <p className="label-sm">使える行(使わない行も混ざっています)</p>
          <ul ref={poolRef} aria-label="使える行">
            {pool.map((it, idx) => (
              <li key={it.id} className="parsons-pool-item">
                <button
                  type="button" className="parsons-pick"
                  aria-label={`「${it.text.trim()}」を答えに加える`}
                  onClick={() => {
                    const nextPool = pool.filter((x) => x.id !== it.id);
                    setPool(nextPool); setAns([...ans, it]); setGrade(null);
                    if (nextPool.length > 0) focusItem(poolRef.current, idx);
                    else focusItem(ansRef.current, ans.length);
                  }}
                >
                  <span className="code">{it.text}</span>
                  <Plus className="icon-sm" {...ic} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-sm">あなたの答え(上から順に実行されます)</p>
          {p.before && <CodeView code={p.before} noLineNumbers />}
          <ol ref={ansRef} aria-label="あなたの答え">
            {ans.map((it, i) => (
              <li key={it.id}>
                <span className="code">{it.text}</span>
                <button type="button" aria-disabled={i === 0} aria-label={`「${it.text.trim()}」を上へ`} onClick={() => i > 0 && move(i, -1)}><ArrowUp className="icon-sm" {...ic} /></button>
                <button type="button" aria-disabled={i === ans.length - 1} aria-label={`「${it.text.trim()}」を下へ`} onClick={() => i < ans.length - 1 && move(i, 1)}><ArrowDown className="icon-sm" {...ic} /></button>
                <button type="button" aria-label={`「${it.text.trim()}」を戻す`} onClick={() => {
                  const nextAns = ans.filter((x) => x.id !== it.id);
                  setAns(nextAns); setPool([...pool, it]); setGrade(null);
                  if (nextAns.length > 0) focusItem(ansRef.current, i);
                  else focusItem(poolRef.current, 0);
                }}><X className="icon-sm" {...ic} /></button>
              </li>
            ))}
          </ol>
          {p.after && <CodeView code={p.after} noLineNumbers />}
        </div>
      </div>
      {!grade?.ok && !shown && (
        <div className="row row-end">
          {tries >= 2 && <button className="td-btn" data-variant="ghost" type="button" onClick={show}>答えを見る</button>}
          <button className="td-btn" data-variant="primary" type="button" onClick={() => check()}>実行して確かめる</button>
        </div>
      )}
      {grade && <GradeView grade={grade} code={code} />}
      {shown && <Verdict ok={false} neutral title="答えを表示しました" />}
      {(grade?.ok || shown) && <Explain text={p.explain} />}
    </>
  );
}

// ───── 穴埋め ─────
function Fill({ p, report, giveUp }: { p: Problem & { type: 'fill' } } & Common) {
  const parts = p.code.split('___');
  const [vals, setVals] = useState<string[]>(() => p.answers.map(() => ''));
  const [grade, setGrade] = useState<Grade | null>(null);
  const [tries, setTries] = useState(0);
  const [shown, setShown] = useState(false);
  const ref = referenceCode(p);
  const check = () => {
    const g = runTests(fillBlanks(p.code, vals), ref, p.tests);
    setGrade(g); setTries(tries + 1); report(g.ok, g.ok);
  };
  const show = () => { setVals([...p.answers]); setGrade(null); setShown(true); giveUp(); };
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!grade?.ok && !shown) check(); }}>
      <div className="fill-code">
        {parts.map((s, i) => (
          <span key={i}>
            {s}
            {i < parts.length - 1 && (
              <input
                aria-label={`${i + 1} 番目の空欄`} value={vals[i]} spellCheck={false} autoComplete="off" autoCapitalize="off"
                readOnly={shown || !!grade?.ok}
                size={Math.max(8, Math.min(24, vals[i].length + 2))}
                onChange={(e) => { const v = [...vals]; v[i] = e.target.value; setVals(v); setGrade(null); }}
              />
            )}
          </span>
        ))}
      </div>
      {!grade?.ok && !shown && (
        <div className="row row-end">
          {tries >= 2 && <button className="td-btn" data-variant="ghost" type="button" onClick={show}>答えを見る</button>}
          <button className="td-btn" data-variant="primary" type="submit">実行して確かめる</button>
        </div>
      )}
      {grade && <GradeView grade={grade} code={fillBlanks(p.code, vals)} />}
      {shown && <Verdict ok={false} neutral title="答えを表示しました" />}
      {(grade?.ok || shown) && <Explain text={p.explain} />}
    </form>
  );
}

// ───── 書く・直す ─────
function Write({ p, report, giveUp }: { p: Problem & { type: 'write' } } & Common) {
  const [code, setCode] = useState(() => store.get().drafts[p.id] ?? p.starter);
  const [stdin, setStdin] = useState(p.tests[0]?.stdin ?? '');
  const [result, setResult] = useState<{ code: string; run: RunResult } | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [hints, setHints] = useState(0);
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showSol, setShowSol] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (code === p.starter) store.clearDraft(p.id);
      else store.saveDraft(p.id, code);
    }, 400);
    return () => clearTimeout(t);
  }, [code, p.id, p.starter]);

  const tryRun = async () => {
    if (busy) return;
    setBusy(true); setGrade(null);
    const snap = code;
    const r = await runAsync(snap, { stdin, files: p.tests[0]?.files, trace: true });
    setResult({ code: snap, run: r });
    setBusy(false);
  };
  const submit = () => {
    if (busy) return;
    setResult(null);
    const g = runTests(code, p.solution, p.tests, p.noLeak);
    setGrade(g); setTries(tries + 1);
    // コンパイルエラー(セミコロン忘れ等)だけでは初回誤答として確定させず、直して再提出できるようにする
    const compileOnly = !g.ok && g.tests?.every((t) => t.run.error?.kind === 'compile');
    if (compileOnly) return;
    // ヒントを見てから正解した場合は BKT の自力正解としては数えないが、テスト合格なら先へ進める
    report(g.ok && hints === 0, g.ok);
  };
  const resetCode = () => {
    setCode(p.starter);
    setGrade(null);
    setResult(null);
    store.clearDraft(p.id);
  };
  const errLine = (result?.run.error ?? grade?.tests?.find((t) => t.run.error)?.run.error)?.line;
  const usesStdin = p.tests.some((t) => !!t.stdin);
  return (
    <>
      <LazyCodeEditor value={code} onChange={(v) => { setCode(v); setGrade(null); }} label="コード" errorLine={errLine} onRun={tryRun} />
      <FilesView files={p.tests[0]?.files} label="試しに実行するときに置くファイル" />
      {usesStdin ? (
        <div className="td-field">
          <label className="td-label" htmlFor={`in-${p.id}`}>試しに動かすときの入力<span className="td-optional">任意</span></label>
          <textarea className="td-input" id={`in-${p.id}`} rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }} />
        </div>
      ) : (
        <details className="small">
          <summary>試しに動かすときの入力（任意）</summary>
          <textarea className="td-input" id={`in-${p.id}`} aria-label="試しに動かすときの入力" rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }} />
        </details>
      )}
      <div className="row row-end">
        {code !== p.starter && (
          <button className="td-btn" data-variant="ghost" type="button" onClick={resetCode}><RotateCcw className="icon-sm" {...ic} />初期コードに戻す</button>
        )}
        {hints < p.hints.length && !grade?.ok && (
          <button className="td-btn" data-variant="ghost" type="button" onClick={() => setHints(hints + 1)}><Lightbulb className="icon-sm" {...ic} />ヒント({hints + 1}/{p.hints.length})</button>
        )}
        {tries >= 3 && !grade?.ok && !showSol && <button className="td-btn" data-variant="ghost" type="button" onClick={() => { setShowSol(true); giveUp(); }}>解答例を見る</button>}
        {busy && <button className="td-btn" type="button" onClick={() => stopRun()}><Square className="icon-sm" {...ic} />止める</button>}
        <button className="td-btn" type="button" onClick={tryRun} aria-busy={busy} disabled={busy}>試しに実行</button>
        <button className="td-btn" data-variant="primary" type="button" onClick={submit} disabled={busy}>提出する</button>
      </div>
      {hints > 0 && (
        <ol className="prose small">
          {p.hints.slice(0, hints).map((h, i) => <li key={i}><Inline text={h} /></li>)}
        </ol>
      )}
      {result && (
        <div className="stack">
          <RunPanel result={result.run} />
          {result.run.trace.length > 1 && <details><summary>1 行ずつ動きを見る</summary><Stepper code={result.code} result={result.run} /></details>}
        </div>
      )}
      {grade && <GradeView grade={grade} code={code} />}
      {!grade?.ok && tries >= 2 && !showSol && (
        <p className="xs muted">詰まったときは、上の「この失敗ケースを 1 行ずつ見る」で変数やメモリの変化を覗いてみると原因が見つかりやすいです。</p>
      )}
      {grade?.ok && <Explain text={p.explain} />}
      {showSol && (
        <div className="stack">
          <p className="label-sm">解答例</p>
          <CodeView code={p.solution} />
          <Explain text={p.explain} />
        </div>
      )}
    </>
  );
}

/** テストの結果。最初に失敗したテストだけを詳しく見せる(見る量を減らすため) */
function GradeView({ grade, code }: { grade: Grade; code?: string }) {
  const [debugRun, setDebugRun] = useState<RunResult | null>(null);
  const tests = grade.tests ?? [];
  const firstBad = tests.find((t) => t.verdict === 'different' || t.verdict === 'error');
  const passed = tests.filter((t) => t.verdict === 'same' || t.verdict === 'format').length;
  useEffect(() => { setDebugRun(null); }, [grade]);
  const canDebug = !!code && !!firstBad && !firstBad.hidden && firstBad.run.error?.kind !== 'compile';
  return (
    <div className="feedback">
      <Verdict ok={grade.ok}>
        <p>テスト {passed} / {tests.length} 件に合格しました。</p>
        {grade.formatOnly && <p>中身は合っていますが、行末の空白か最後の改行が違います。採点では許していますが、本物の採点では間違いになることがあります。</p>}
        {grade.leak && <p>出力は合っていますが、free していないメモリか、fclose していないファイルがあります。</p>}
      </Verdict>
      {firstBad && (
        <div className="stack">
          {firstBad.stdin !== undefined && !firstBad.hidden && <div><p className="label-sm">この入力で確かめました</p><pre className="output">{firstBad.stdin}</pre></div>}
          {!firstBad.hidden && <FilesView files={firstBad.files} label="テストの前に置いたファイル" />}
          {firstBad.run.error ? (
            <RunPanel result={firstBad.run} />
          ) : firstBad.badFile && firstBad.want === firstBad.got ? (
            <div className="diff">
              <div><p className="label-sm">終わった時点の {firstBad.badFile.name}(期待する中身)</p><pre className="output">{firstBad.hidden ? '(このテストの中身は見せていません)' : firstBad.badFile.want || '(空)'}</pre></div>
              <div><p className="label-sm">あなたのプログラムが残した中身</p><pre className="output">{firstBad.badFile.got === undefined ? '(ファイルがありません)' : firstBad.badFile.got || '(空)'}</pre></div>
            </div>
          ) : (
            <div className="diff">
              <div><p className="label-sm">期待する出力</p><pre className="output">{firstBad.hidden ? '(このテストの中身は見せていません)' : firstBad.want}</pre></div>
              <div><p className="label-sm">あなたのプログラムの出力</p><pre className="output">{firstBad.got}</pre></div>
            </div>
          )}
          {!firstBad.run.error && firstBad.run.warnings.length > 0 && <RunPanel result={firstBad.run} showOutput={false} />}
          {canDebug && !debugRun && (
            <div>
              <button
                className="td-btn" data-size="sm" type="button"
                onClick={() => setDebugRun(run(code!, { stdin: firstBad.stdin, files: firstBad.files, trace: true }))}
              >
                この失敗ケースを 1 行ずつ見る
              </button>
            </div>
          )}
          {debugRun && debugRun.trace.length > 0 && <Stepper code={code!} result={debugRun} />}
        </div>
      )}
    </div>
  );
}
