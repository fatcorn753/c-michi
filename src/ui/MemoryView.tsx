import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CellView, Snapshot, VarView } from '../interp/snapshot';

interface Props {
  snap: Snapshot;
  prev?: Snapshot;
  /** エラーの起きた場所(赤く示す) */
  bad?: { blockId?: number; offset?: number };
  /** 変わったセルの中身を隠す(予測してから見るため) */
  hideChanges?: boolean;
  /** 各変数・ポインタの番地とバイトサイズを表示する */
  showAddr?: boolean;
}

interface Arrow { d: string; bad: boolean }

/** スタック・大域・ヒープの中身を、箱と矢印で描く */
export function MemoryView({ snap, prev, bad, hideChanges, showAddr }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);

  const names = useMemo(() => {
    const m = new Map<number, { name: string; isArray: boolean }>();
    const all: VarView[] = [...snap.globals, ...snap.frames.flatMap((f) => f.vars), ...snap.heap];
    for (const v of all) m.set(v.blockId, { name: v.name, isArray: v.isArray });
    return m;
  }, [snap]);

  const prevCells = useMemo(() => {
    const m = new Map<string, string>();
    if (!prev) return m;
    const all: VarView[] = [...prev.globals, ...prev.frames.flatMap((f) => f.vars), ...prev.heap];
    for (const v of all) v.cells.forEach((c) => m.set(`${v.blockId}:${c.off}`, c.text));
    return m;
  }, [prev]);

  // 矢印は、描いた後のセルの位置から引く
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const origin = el.getBoundingClientRect();
      const out: Arrow[] = [];
      el.querySelectorAll<HTMLElement>('[data-ptr-to]').forEach((src) => {
        const target = el.querySelector<HTMLElement>(`[data-cell="${src.dataset.ptrTo}"]`);
        if (!target) return;
        const a = src.getBoundingClientRect(), b = target.getBoundingClientRect();
        const x1 = a.right - origin.left, y1 = a.top + a.height / 2 - origin.top;
        const toRight = b.left > a.right + 12;
        if (toRight) {
          // 隣カラム(例: スタック→ヒープ)にあるときはターゲット左端へ繋ぎ、下の折り返しセルを横切らないようにする
          const x2 = b.left - origin.left, y2 = b.top + b.height / 2 - origin.top;
          const bend = Math.max(24, Math.abs(x2 - x1) / 3);
          out.push({ d: `M${x1},${y1} C${x1 + bend},${y1} ${x2 - bend},${y2} ${x2},${y2}`, bad: src.dataset.ptrBad === '1' });
        } else {
          const x2 = b.left + b.width / 2 - origin.left, y2 = b.top - origin.top;
          const toBelow = b.top > a.bottom;
          const ty = toBelow ? y2 : b.bottom - origin.top;
          const bend = Math.max(30, Math.abs(x2 - x1) / 3);
          out.push({ d: `M${x1},${y1} C${x1 + bend},${y1} ${x2},${toBelow ? ty - bend : ty + bend} ${x2},${ty}`, bad: src.dataset.ptrBad === '1' });
        }
      });
      setArrows(out);
    };
    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; draw(); });
    };
    draw();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => { ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [snap, hideChanges, showAddr]);

  const ptrLabel = (c: CellView): string => {
    const p = c.ptr!;
    if (p.blockId === 0) return 'NULL';
    if (p.file) return `→ ${p.file.name}${p.file.open ? '' : '(閉じた)'}`;
    if (p.blockId < 0) return '(どこでもない)';
    if (p.path) return `→ ${p.path}`;
    const t = names.get(p.blockId);
    if (!t) return c.text;
    if (t.isArray || p.index) return `→ ${t.name}[${p.index ?? 0}]`;
    return `→ ${t.name}`;
  };

  const renderVar = (v: VarView, kind: 'var' | 'heap') => (
    <div className="mem-var" key={v.blockId}>
      <div className="mem-name">
        {v.name}
        <small>{v.type}</small>
        {showAddr && <small className="mem-addr">{v.addr}</small>}
      </div>
      <div className="mem-cells" role="list" aria-label={`${v.name} の中身`}>
        {v.cells.map((c, i) => {
          const key = `${v.blockId}:${i}`;
          const prevVal = prevCells.get(`${v.blockId}:${c.off}`);
          const changed = prev !== undefined && prevVal !== undefined && prevVal !== c.text;
          const fresh = prev !== undefined && prevVal === undefined && kind === 'var';
          const masked = hideChanges && (changed || fresh);
          const isBad = bad?.blockId === v.blockId && bad.offset !== undefined &&
            bad.offset >= c.off && bad.offset < c.off + c.size;
          // 解放済みヒープ(dead)でも矢印を残し、赤い破線で「消えた先を指している」ことを可視化する
          const target = c.ptr && c.ptr.blockId > 0 && !c.ptr.outside && c.ptr.cell !== undefined ? `${c.ptr.blockId}:${c.ptr.cell}` : undefined;
          const label = c.label ?? (v.isArray ? `[${i}]` : undefined);
          const groupStart = c.group !== undefined && c.group > 0 && v.cells[i - 1]?.group !== c.group;
          return (
            <span
              key={i}
              role="listitem"
              className="mem-cell"
              data-cell={key}
              data-group-start={groupStart ? '' : undefined}
              data-uninit={!c.init ? '' : undefined}
              data-changed={changed && !masked ? '' : undefined}
              data-bad={isBad ? '' : undefined}
              data-ptr={c.ptr ? '' : undefined}
              data-ptr-to={masked ? undefined : target}
              data-ptr-bad={c.ptr && (c.ptr.dead || c.ptr.outside) ? '1' : undefined}
              aria-label={`${v.name}${label ?? ''}: ${masked ? '隠しています' : c.init ? (c.ptr ? ptrLabel(c) : c.text) : '未初期化'}`}
            >
              {label !== undefined && <small>{label}</small>}
              {masked ? '?' : c.ptr ? ptrLabel(c) : c.text}
              {!masked && c.ch !== undefined && <small>'{c.ch}'</small>}
              {showAddr && !masked && c.ptr && c.ptr.blockId > 0 && <small className="mem-addr">{c.text}</small>}
              {showAddr && <small className="mem-addr">+{c.off} ({c.size}B)</small>}
              {!masked && c.ptr && (c.ptr.dead || c.ptr.outside) && <small>{c.ptr.dead ? '消えた先' : '範囲外'}</small>}
            </span>
          );
        })}
        {v.more > 0 && <span className="muted small">ほか {v.more} 個</span>}
      </div>
    </div>
  );

  const frames = [...snap.frames].reverse();
  const hasHeapOrFiles = snap.heap.length > 0 || snap.files.length > 0;
  return (
    <div className={`mem${hasHeapOrFiles ? '' : ' mem-single'}`} ref={box}>
      <div className="mem-area">
        <h3>スタック(関数の変数)</h3>
        {frames.length === 0 && <p className="muted small">関数は動いていません。</p>}
        {frames.map((f, i) => (
          <div className="mem-frame" key={i} data-top={i === 0 ? '' : undefined}>
            <div className="mem-frame-name">{f.fn}(){i === 0 ? ' ← いま動いている' : ''}</div>
            {f.vars.length === 0 ? <p className="muted small">変数はまだありません。</p> : f.vars.map((v) => renderVar(v, 'var'))}
          </div>
        ))}
        {snap.globals.length > 0 && (
          <>
            <h3>大域変数</h3>
            <div className="mem-frame">{snap.globals.map((v) => renderVar(v, 'var'))}</div>
          </>
        )}
      </div>
      {hasHeapOrFiles && (
        <div className="mem-area">
          {snap.heap.length > 0 && (
            <>
              <h3>ヒープ(malloc で確保した領域)</h3>
              {snap.heap.map((h) => (
                <div className="mem-frame mem-heap" key={h.blockId} data-freed={h.freed ? '' : undefined}>
                  <div className="mem-frame-name">{h.line} 行目で確保{h.freed ? `・${h.freedLine} 行目で解放済み` : ''}</div>
                  {renderVar({ ...h, name: h.freed ? '解放済み' : `${h.count} 個` }, 'heap')}
                </div>
              ))}
            </>
          )}
          {snap.files.length > 0 && (
            <>
              <h3>ファイル</h3>
              {snap.files.map((f) => (
                <div className="mem-frame" key={f.name}>
                  <div className="mem-frame-name">{f.name}{f.open ? `(開いている・"${f.mode}")` : ''}</div>
                  <pre className="output">
                    {!f.text ? '(空)' : f.open && f.pos !== undefined ? (
                      <>
                        <span className="file-read">{f.text.slice(0, f.pos)}</span>
                        <span className="file-cursor" aria-label="読み書き位置" />
                        {f.text.slice(f.pos)}
                      </>
                    ) : f.text}
                  </pre>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      <svg className="mem-arrows" aria-hidden="true">
        <defs>
          <marker id="mem-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" />
          </marker>
        </defs>
        {arrows.map((a, i) => <path key={i} d={a.d} data-bad={a.bad ? '' : undefined} markerEnd="url(#mem-head)" />)}
      </svg>
    </div>
  );
}
