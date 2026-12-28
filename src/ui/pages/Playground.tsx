import { useEffect, useState } from 'react';
import { BookMarked, Download, FilePlus2, Square, Trash2 } from 'lucide-react';
import { runAsync, stopRun } from '../../interp/runAsync';
import type { RunResult } from '../../interp/interp';
import { LazyCodeEditor } from '../LazyCodeEditor';
import { RunPanel } from '../RunPanel';
import { Stepper } from '../Stepper';
import { CHALLENGES, EXAMPLES, type Challenge } from '../../content/examples';

const KEY = 'c-michi:play';
const ic = { className: 'icon-sm', strokeWidth: 1.75, 'aria-hidden': true } as const;

export function Playground() {
  const [code, setCode] = useState(() => { try { return localStorage.getItem(KEY) ?? EXAMPLES[0].code; } catch { return EXAMPLES[0].code; } });
  const [selectedEx, setSelectedEx] = useState('');
  const [activeChallenge, setActiveChallenge] = useState<Challenge | null>(null);
  const [stdin, setStdin] = useState('');
  const [files, setFiles] = useState<Record<string, string>>({});
  const [newFileName, setNewFileName] = useState('');
  const [result, setResult] = useState<{ code: string; stdin: string; filesKey: string; run: RunResult } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { try { localStorage.setItem(KEY, code); } catch { /* 保存できなくても続ける */ } }, 400);
    return () => clearTimeout(t);
  }, [code]);

  const filesKey = JSON.stringify(files);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    const snap = code;
    const snapIn = stdin;
    const snapFiles = Object.keys(files).length > 0 ? { ...files } : undefined;
    const snapFilesKey = filesKey;
    const r = await runAsync(snap, { stdin: snapIn, files: snapFiles, trace: true });
    setResult({ code: snap, stdin: snapIn, filesKey: snapFilesKey, run: r });
    setBusy(false);
  };

  const downloadC = () => {
    const blob = new Blob([code], { type: 'text/x-c;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${activeChallenge?.id ?? 'main'}.c`;
    a.click();
    const url = a.href;
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const addFile = () => {
    const name = newFileName.trim();
    if (!name || name in files) return;
    setFiles({ ...files, [name]: '' });
    setNewFileName('');
  };

  const editedAfterRun = result !== null && (result.code !== code || result.stdin !== stdin || result.filesKey !== filesKey);
  const outFiles = result ? Object.entries(result.run.files) : [];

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
          <a className="td-btn" data-size="sm" data-variant="ghost" href="#/ref"><BookMarked {...ic} />早見表</a>
          <button className="td-btn" data-size="sm" type="button" onClick={downloadC}><Download {...ic} />.c を保存</button>
          <select id="ex" aria-label="例を読み込む" className="td-input" style={{ width: 'auto', minHeight: '32px' }} value={selectedEx} onChange={(e) => {
            const ex = EXAMPLES.find((x) => x.title === e.target.value);
            setSelectedEx(e.target.value);
            setActiveChallenge(null);
            if (ex) { setCode(ex.code); setStdin(ex.stdin ?? ''); setFiles({}); setResult(null); }
          }}>
            <option value="" disabled>例を読み込む…</option>
            {EXAMPLES.map((x) => <option key={x.title} value={x.title}>{x.title}</option>)}
          </select>
        </div>
      </div>

      <details className="small">
        <summary>お題・改造チャレンジ（白紙から設計して書いてみる）</summary>
        <div className="stack">
          <p className="muted">仕様とサンプル入出力だけを見て、自分で変数・分岐・関数を設計して作ってみましょう。</p>
          <div className="track-options">
            {CHALLENGES.map((ch) => (
              <button
                key={ch.id} type="button" className="choice"
                aria-pressed={activeChallenge?.id === ch.id}
                onClick={() => {
                  setActiveChallenge(ch);
                  setSelectedEx('');
                  setCode(ch.starter);
                  setStdin(ch.sampleIn ?? '');
                  setFiles(ch.files ? { ...ch.files } : {});
                  setResult(null);
                }}
              >
                <span className="choice-text">
                  <strong>{ch.title}</strong> <span className="td-badge">{ch.level}</span>
                  <br />
                  <span className="xs muted">{ch.spec}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </details>

      {activeChallenge && (
        <section className="td-card stack" aria-label="挑戦中のお題">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>お題: {activeChallenge.title}</h2>
            <button className="td-btn" data-size="sm" data-variant="ghost" type="button" onClick={() => setActiveChallenge(null)}>閉じる</button>
          </div>
          <p className="small">{activeChallenge.spec}</p>
          <div className="diff">
            {activeChallenge.sampleIn && <div><p className="label-sm">サンプル入力</p><pre className="output">{activeChallenge.sampleIn}</pre></div>}
            <div><p className="label-sm">期待する出力例</p><pre className="output">{activeChallenge.sampleOut}</pre></div>
          </div>
        </section>
      )}

      <div className="play-grid">
        <div className="stack">
          <LazyCodeEditor value={code} onChange={(v) => { setCode(v); setSelectedEx(''); }} label="コード" errorLine={editedAfterRun ? null : result?.run.error?.line} onRun={go} />
          <div className="td-field">
            <label className="td-label" htmlFor="stdin">入力(scanf や getchar で読む内容)<span className="td-optional">任意</span></label>
            <textarea id="stdin" className="td-input" rows={2} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }} />
          </div>
          <details className="small" open={Object.keys(files).length > 0}>
            <summary>仮想ファイル（fopen で読み書きするファイル: {Object.keys(files).length} 件）</summary>
            <div className="stack">
              <div className="row">
                <input
                  className="td-input" style={{ flex: 1, minHeight: '34px' }}
                  placeholder="例: stock.txt" aria-label="新しいファイル名"
                  value={newFileName} onChange={(e) => setNewFileName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addFile(); } }}
                />
                <button className="td-btn" data-size="sm" type="button" onClick={addFile}><FilePlus2 {...ic} />追加</button>
              </div>
              {Object.entries(files).map(([name, text]) => (
                <div className="td-field" key={name}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <label className="td-label" htmlFor={`vf-${name}`}><code>{name}</code></label>
                    <button className="td-btn" data-size="sm" data-variant="ghost" type="button" aria-label={`${name} を削除`} onClick={() => {
                      const next = { ...files };
                      delete next[name];
                      setFiles(next);
                    }}><Trash2 {...ic} /></button>
                  </div>
                  <textarea
                    id={`vf-${name}`} className="td-input" rows={3} value={text}
                    onChange={(e) => setFiles({ ...files, [name]: e.target.value })}
                    spellCheck={false} style={{ fontFamily: 'var(--font-mono)', height: 'auto' }}
                  />
                </div>
              ))}
            </div>
          </details>
          <div className="row row-end">
            {busy && <button className="td-btn" type="button" onClick={() => stopRun()}><Square {...ic} />止める</button>}
            <button className="td-btn" data-variant="primary" type="button" onClick={go} aria-busy={busy} disabled={busy}>実行</button>
          </div>
        </div>
        <div className="stack">
          {result ? (
            <>
              {editedAfterRun && <p className="xs muted">コード・入力・ファイルを編集しました。新しい結果を見るには「実行」を押してください。</p>}
              <RunPanel result={result.run} />
              {outFiles.length > 0 && (
                <div className="stack">
                  <p className="label-sm">実行後のファイル</p>
                  {outFiles.map(([name, text]) => (
                    <div key={name}><p className="xs muted"><code>{name}</code></p><pre className="output">{text || '(空)'}</pre></div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="td-card">
              <p className="small muted">「実行」を押すと、ここに実行結果とエラー・警告が表示されます。</p>
              <p className="xs muted">自分の PC で動かすときは「.c を保存」して <code>gcc -Wall -Wextra -fsanitize=address main.c</code> で試せます。</p>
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
          <p>本物の C との違い: 本物では黙って壊れる誤り(範囲外アクセスや未初期化の読み出しなど)を、このサイトでは止めて知らせます。またこのサイトでは一部の <code>#include</code> やプロトタイプ宣言を省略しても動きますが、本物の <code>gcc</code> / <code>clang</code> では必要です。</p>
        </div>
      </details>
    </div>
  );
}
