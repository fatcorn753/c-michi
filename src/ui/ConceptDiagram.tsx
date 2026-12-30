import type { DiagramId } from '../content/types';

/** 難所 4 テーマだけのミニマルな概念図(SVG)。ライト/ダーク両方のトークンに連動し、1 画面に収まる高さに抑える */
export function ConceptDiagram({ id }: { id: DiagramId }) {
  return (
    <figure className="concept-diagram">
      {id === 'string-nul' && <StringNulSvg />}
      {id === 'byval-vs-ptr' && <ByValVsPtrSvg />}
      {id === 'stack-vs-heap' && <StackVsHeapSvg />}
      {id === 'three-zeros' && <ThreeZerosSvg />}
    </figure>
  );
}

function StringNulSvg() {
  const cells = [
    { idx: '[0]', ch: "'c'", code: '99', kind: 'ch' },
    { idx: '[1]', ch: "'a'", code: '97', kind: 'ch' },
    { idx: '[2]', ch: "'t'", code: '116', kind: 'ch' },
    { idx: '[3]', ch: "'\\0'", code: '0 (終わり)', kind: 'nul' },
    { idx: '[4]', ch: '?', code: '未使用', kind: 'empty' },
    { idx: '[5]', ch: '?', code: '未使用', kind: 'empty' },
  ];
  return (
    <svg viewBox="0 0 640 108" role="img" aria-label='char s[6] = "cat"; のメモリ配置。末尾の [3] に終端文字 \0 (0) が入り、printf や strlen はここで止まる'>
      <text x="8" y="18" className="dg-title">char s[6] = "cat"; の中身（連続した 1 バイトの箱）</text>
      {cells.map((c, i) => {
        const x = 8 + i * 102;
        const fill = c.kind === 'nul' ? 'var(--accent-tint)' : c.kind === 'empty' ? 'var(--bg-subtle)' : 'var(--bg-surface)';
        const stroke = c.kind === 'nul' ? 'var(--accent-solid)' : 'var(--border-control)';
        return (
          <g key={c.idx} transform={`translate(${x}, 28)`}>
            <rect width="94" height="66" rx="7" fill={fill} stroke={stroke} strokeWidth={c.kind === 'nul' ? 2 : 1.2} strokeDasharray={c.kind === 'empty' ? '4 3' : undefined} />
            <text x="47" y="16" textAnchor="middle" className="dg-sub">{c.idx}</text>
            <text x="47" y="39" textAnchor="middle" className={c.kind === 'nul' ? 'dg-accent' : 'dg-val'}>{c.ch}</text>
            <text x="47" y="56" textAnchor="middle" className="dg-sub">{c.code}</text>
          </g>
        );
      })}
    </svg>
  );
}

function ByValVsPtrSvg() {
  return (
    <svg viewBox="0 0 640 112" role="img" aria-label="値渡しは箱の中身をコピーして渡すため元の変数は変わらない。ポインタ渡しは番地を渡すため指す先の変数を直接書き換えられる">
      {/* 左: 値渡し */}
      <g transform="translate(6, 6)">
        <rect width="306" height="100" rx="8" fill="var(--bg-canvas)" stroke="var(--border-subtle)" />
        <text x="14" y="22" className="dg-title">値渡し: f(x)（中身をコピー）</text>
        <rect x="14" y="36" width="84" height="48" rx="6" fill="var(--bg-surface)" stroke="var(--border-control)" />
        <text x="56" y="54" textAnchor="middle" className="dg-sub">main の x</text>
        <text x="56" y="74" textAnchor="middle" className="dg-val">5</text>

        <path d="M104 60 H164" stroke="var(--border-control)" strokeWidth="1.6" strokeDasharray="4 3" />
        <polygon points="164,55 174,60 164,65" fill="var(--border-control)" />
        <text x="136" y="51" textAnchor="middle" className="dg-sub">コピー</text>

        <rect x="180" y="36" width="112" height="48" rx="6" fill="var(--bg-subtle)" stroke="var(--border-control)" />
        <text x="236" y="54" textAnchor="middle" className="dg-sub">f の n（別の箱）</text>
        <text x="236" y="74" textAnchor="middle" className="dg-val">5 → 6</text>
      </g>

      {/* 右: ポインタ渡し */}
      <g transform="translate(328, 6)">
        <rect width="306" height="100" rx="8" fill="var(--bg-canvas)" stroke="var(--accent-solid)" strokeOpacity="0.45" />
        <text x="14" y="22" className="dg-accent-title">ポインタ渡し: f(&amp;x)（番地を渡す）</text>
        <rect x="14" y="36" width="94" height="48" rx="6" fill="var(--change-bg)" stroke="var(--change-border)" strokeWidth="1.5" />
        <text x="61" y="54" textAnchor="middle" className="dg-sub">main の x</text>
        <text x="61" y="74" textAnchor="middle" className="dg-val">5 → 6</text>

        <path d="M180 60 H118" stroke="var(--accent-solid)" strokeWidth="2" />
        <polygon points="118,55 108,60 118,65" fill="var(--accent-solid)" />
        <text x="146" y="51" textAnchor="middle" className="dg-accent-sm">*p で書き換え</text>

        <rect x="184" y="36" width="108" height="48" rx="6" fill="var(--accent-tint)" stroke="var(--accent-solid)" />
        <text x="238" y="54" textAnchor="middle" className="dg-sub">f の p (int *)</text>
        <text x="238" y="74" textAnchor="middle" className="dg-accent-sm">x の番地</text>
      </g>
    </svg>
  );
}

function StackVsHeapSvg() {
  return (
    <svg viewBox="0 0 640 108" role="img" aria-label="スタックは関数が終わると自動で片付く領域、ヒープは malloc で借りて free で返すまで残り続ける領域">
      <g transform="translate(6, 6)">
        <rect width="306" height="96" rx="8" fill="var(--bg-canvas)" stroke="var(--border-subtle)" />
        <text x="14" y="22" className="dg-title">スタック（通常の変数・配列）</text>
        <rect x="14" y="34" width="278" height="24" rx="5" fill="var(--bg-surface)" stroke="var(--border-control)" />
        <text x="24" y="50" className="dg-val-sm">int x = 5;  // 関数に入ると自動で作られる</text>
        <text x="14" y="78" className="dg-sub">関数から return すると自動で片付く（外へは持ち出せない）</text>
      </g>
      <g transform="translate(328, 6)">
        <rect width="306" height="96" rx="8" fill="var(--bg-canvas)" stroke="var(--accent-solid)" strokeOpacity="0.45" />
        <text x="14" y="22" className="dg-accent-title">ヒープ（malloc で借りる領域）</text>
        <rect x="14" y="34" width="278" height="24" rx="5" fill="var(--accent-tint)" stroke="var(--accent-solid)" />
        <text x="24" y="50" className="dg-accent-sm">malloc(...) // 必要な大きさだけ借りる</text>
        <text x="14" y="78" className="dg-sub">free(p) で返すまで残る（返し忘れ＝リーク / 返却後の参照＝危険）</text>
      </g>
    </svg>
  );
}

function ThreeZerosSvg() {
  const items = [
    { head: '0', sub: '整数のゼロ（int）', body: '条件式では「偽」', tone: 'neutral' },
    { head: "'\\0'", sub: 'ヌル文字（char = 0）', body: '文字列の終わり（\'0\' は 48）', tone: 'accent' },
    { head: 'NULL', sub: 'ヌルポインタ（番地 0）', body: 'どこも指していない（*p 不可）', tone: 'warn' },
  ];
  return (
    <svg viewBox="0 0 640 96" role="img" aria-label="3つのゼロの違い: 0は整数の偽、\0は文字列終端の文字コード0、NULLはどこも指さない番地0のポインタ">
      {items.map((it, i) => {
        const x = 6 + i * 212;
        const fill = it.tone === 'accent' ? 'var(--accent-tint)' : it.tone === 'warn' ? 'var(--warning-tint)' : 'var(--bg-canvas)';
        const stroke = it.tone === 'accent' ? 'var(--accent-solid)' : it.tone === 'warn' ? 'var(--warning-text)' : 'var(--border-control)';
        return (
          <g key={it.head} transform={`translate(${x}, 6)`}>
            <rect width="204" height="84" rx="8" fill={fill} stroke={stroke} strokeOpacity="0.6" />
            <text x="102" y="30" textAnchor="middle" className="dg-val-lg">{it.head}</text>
            <text x="102" y="50" textAnchor="middle" className="dg-title-sm">{it.sub}</text>
            <text x="102" y="70" textAnchor="middle" className="dg-sub">{it.body}</text>
          </g>
        );
      })}
    </svg>
  );
}
