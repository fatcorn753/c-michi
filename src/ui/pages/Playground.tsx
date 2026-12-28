import { useEffect, useState } from 'react';
import { Square } from 'lucide-react';
import { runAsync, stopRun } from '../../interp/runAsync';
import type { RunResult } from '../../interp/interp';
import { LazyCodeEditor } from '../LazyCodeEditor';
import { RunPanel } from '../RunPanel';
import { Stepper } from '../Stepper';
import { EXAMPLES } from '../../content/examples';

const KEY = 'c-michi:play';

export function Playground() {
  const [code, setCode] = useState(() => { try { return localStorage.getItem(KEY) ?? EXAMPLES[0].code; } catch { return EXAMPLES[0].code; } });
  const [selectedEx, setSelectedEx] = useState('');
  const [stdin, setStdin] = useState('');
  const [result, setResult] = useState<{ code: string; stdin: string; run: RunResult } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { try { localStorage.setItem(KEY, code); } catch { /* 保存できなくても続ける */ } }, 400);
    return () => clearTimeout(t);
  }, [code]);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    const snap = code;
    const snapIn = stdin;
    const r = await runAsync(snap, { stdin: snapIn, trace: true });
    setResult({ code: snap, stdin: snapIn, run: r });
    setBusy(false);
  };

  const editedAfterRun = result !== null && (result.code !== code || result.stdin !== stdin);

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>自由に書く</h1>
          <p className="lead">
            好きなコードを書いて動かせます。<span className="desktop-only">Ctrl + Enter(Mac は ⌘ + Enter)でも実行できます。</span>書いた内容はこの端末に自動で保存されます。
          </p>
        </div>
        <div className="row">
          <label className="td-label" htmlFor="ex">例を読み込む</label>
          <select id="ex" className="td-input" style={{ width: 'auto' }} value={selectedEx} onChange={(e) => {
            const ex = EXAMPLES.find((x) => x.title === e.target.value);
            setSelectedEx(e.target.value);
            if (ex) { setCode(ex.code); setStdin(ex.stdin ?? ''); setResult(null); }
          }}>
            <option value="" disabled>選んでください</option>
            {EXAMPLES.map((x) => <option key={x.title} value={x.title}>{x.title}</option>)}
          </select>
        </div>
      </div>

      <div className="play-grid">
        <div className="stack">
          <LazyCodeEditor value={code} onChange={(v) => { setCode(v); setSelectedEx(''); }} label="コード" errorLine={editedAfterRun ? null : result?.run.error?.line} onRun={go} />
          <div className="td-field">
            <label className="td-label" htmlFor="stdin">入力(scanf や getchar で読む内容)<span className="td-optional">任意</span></label>
            <textarea id="stdin" className="td-input" rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }} />
          </div>
          <div className="row row-end">
            {busy && <button className="td-btn" type="button" onClick={() => stopRun()}><Square className="icon-sm" strokeWidth={1.75} aria-hidden />止める</button>}
            <button className="td-btn" data-variant="primary" type="button" onClick={go} aria-busy={busy} disabled={busy}>実行</button>
          </div>
        </div>
        <div className="stack">
          {result ? (
            <>
              {editedAfterRun && <p className="xs muted">コードを編集しました。新しい結果を見るには「実行」を押してください。</p>}
              <RunPanel result={result.run} />
            </>
          ) : (
            <div className="td-card">
              <p className="small muted">「実行」を押すと、ここに実行結果とエラー・警告が表示されます。</p>
            </div>
          )}
        </div>
      </div>

      {result && result.run.trace.length > 1 && (
        <section className="stack" aria-labelledby="step-h">
          <div className="row">
            <h2 id="step-h">1 行ずつ見る</h2>
            {editedAfterRun && <span className="td-badge" data-tone="warning">編集前の結果を表示中（再実行で更新）</span>}
          </div>
          <Stepper code={result.code} result={result.run} />
        </section>
      )}
      <details className="small muted">
        <summary>このサイトの C でできること・できないこと</summary>
        <div className="prose">
          <p>使えるもの: int・char・long・double・unsigned、配列(多次元・可変長)、ポインタ、構造体(struct)と typedef、関数と再帰、文字列、malloc / free、printf / scanf / getchar / fgets、ファイルの読み書き(fopen / fclose / fprintf / fscanf / fgets)、string.h・ctype.h・math.h の主な関数。</p>
          <p>まだ使えないもの: 関数ポインタ、共用体(union)、複雑なプリプロセッサマクロなど。</p>
          <p>本物の C との違い: 本物では黙って壊れる誤り(範囲外アクセスや未初期化の読み出しなど)を、このサイトでは止めて知らせます。</p>
        </div>
      </details>
    </div>
  );
}
