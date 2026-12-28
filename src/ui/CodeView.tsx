import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react';

const C_TOKEN = /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*#\s*[a-zA-Z_]\w*|\b(?:if|else|for|while|do|switch|case|default|break|continue|return|sizeof|struct|typedef|enum|union|const|static|extern|goto)\b|\b(?:int|char|long|short|double|float|void|unsigned|signed|size_t|FILE|NULL|EOF|bool|true|false)\b|\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)/g;

const C_KW = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'sizeof', 'struct', 'typedef', 'enum', 'union', 'const', 'static', 'extern', 'goto']);
const C_TYPE = new Set(['int', 'char', 'long', 'short', 'double', 'float', 'void', 'unsigned', 'signed', 'size_t', 'FILE', 'NULL', 'EOF', 'bool', 'true', 'false']);

function highlightLine(line: string): ReactNode {
  if (!line) return ' ';
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  C_TOKEN.lastIndex = 0;
  for (let m = C_TOKEN.exec(line); m; m = C_TOKEN.exec(line)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const tok = m[0];
    let cls = '';
    if (tok.startsWith('//') || tok.startsWith('/*')) cls = 'syn-com';
    else if (tok.startsWith('"') || tok.startsWith("'")) cls = 'syn-str';
    else if (tok.trimStart().startsWith('#')) cls = 'syn-pre';
    else if (C_KW.has(tok)) cls = 'syn-kw';
    else if (C_TYPE.has(tok)) cls = 'syn-type';
    else cls = 'syn-num';
    out.push(<span key={k++} className={cls}>{tok}</span>);
    last = m.index + tok.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** 読むだけのコード表示。行番号付きで、指定した行に印を付ける(ハイライト結果は code 単位でメモ化) */
export const CodeView = memo(function CodeView({ code, current, errorLine, warnLines, noLineNumbers }: {
  code: string;
  current?: number;
  errorLine?: number;
  warnLines?: number[];
  noLineNumbers?: boolean;
}) {
  const ref = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => code.replace(/\n$/, '').split('\n').map(highlightLine), [code]);

  useEffect(() => {
    if (!current) return;
    const el = ref.current?.querySelector<HTMLElement>('[data-current]');
    // 画面の外に出たときだけスクロールする(毎回動くと読みにくい)
    el?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  return (
    <pre className="code-view" data-no-ln={noLineNumbers ? '' : undefined} ref={ref} aria-label="コード">
      {lines.map((nodes, i) => (
        <span
          key={i}
          className="code-line"
          data-current={current === i + 1 ? '' : undefined}
          data-error={errorLine === i + 1 ? '' : undefined}
          data-warn={warnLines?.includes(i + 1) ? '' : undefined}
          aria-current={current === i + 1 ? 'step' : undefined}
        >
          {nodes}
        </span>
      ))}
    </pre>
  );
});
