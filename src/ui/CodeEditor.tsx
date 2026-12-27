import { useEffect, useRef } from 'react';
import { EditorState, StateEffect, StateField, RangeSetBuilder } from '@codemirror/state';
import { EditorView, Decoration, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, type DecorationSet } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
import { tags } from '@lezer/highlight';

const codeHighlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.definitionKeyword], color: 'var(--syn-kw)', fontWeight: '500' },
  { tag: [tags.typeName, tags.standard(tags.typeName), tags.bool, tags.null], color: 'var(--syn-type)' },
  { tag: [tags.string, tags.character, tags.special(tags.string)], color: 'var(--syn-str)' },
  { tag: [tags.number, tags.integer, tags.float], color: 'var(--syn-num)' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: 'var(--syn-com)', fontStyle: 'italic' },
  { tag: [tags.processingInstruction, tags.meta], color: 'var(--syn-pre)' },
]);

const setErrorLine = StateEffect.define<number | null>();
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(setErrorLine)) continue;
      const b = new RangeSetBuilder<Decoration>();
      const n = e.value;
      if (n && n >= 1 && n <= tr.state.doc.lines) {
        const line = tr.state.doc.line(n);
        b.add(line.from, line.from, Decoration.line({ class: 'cm-errorLine' }));
      }
      deco = b.finish();
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** タッチ端末の画面キーボードで打ちにくい記号。CSS で (pointer: coarse) のときだけ見せる */
const SYMBOLS = ['{', '}', '(', ')', '[', ']', ';', '*', '&', '"', "'", '<', '>', '=', '+', '-', '/', '%', '#', ',', '!', '|', '\\'];

interface Props {
  value: string;
  onChange: (v: string) => void;
  label: string;
  errorLine?: number | null;
  /** Ctrl/Cmd+Enter で実行する */
  onRun?: () => void;
}

export function CodeEditor({ value, onChange, label, errorLine, onRun }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const cb = useRef({ onChange, onRun });
  cb.current = { onChange, onRun };

  useEffect(() => {
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          // 教材のコードと同じ 4 文字の字下げにする
          indentUnit.of('    '),
          lineNumbers(), highlightActiveLine(), highlightActiveLineGutter(), history(), indentOnInput(),
          bracketMatching(), closeBrackets(), cpp(), syntaxHighlighting(codeHighlightStyle), errorLineField,
          EditorState.tabSize.of(4),
          keymap.of([
            { key: 'Mod-Enter', run: () => { cb.current.onRun?.(); return true; } },
            ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap,
            // Tab でインデントする。Esc の後の Tab でエディタの外に出られる(キーボードだけで操作するため)
            indentWithTab,
          ]),
          EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); }),
          EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
    // エディタは 1 回だけ作る。外から値が変わったときは下の effect で差し替える
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: setErrorLine.of(errorLine ?? null) });
  }, [errorLine]);

  const insert = (text: string) => {
    const v = view.current;
    if (!v) return;
    v.dispatch({ ...v.state.replaceSelection(text), scrollIntoView: true });
    v.focus();
  };
  // 押してもエディタからフォーカスを奪わない(画面キーボードが閉じないようにする)
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault();

  return (
    <div className="stack">
      <div className="sym-keys" role="toolbar" aria-label="記号の入力">
        <button type="button" className="sym-key" aria-label="字下げ" onPointerDown={keep} onMouseDown={keep} onClick={() => { const v = view.current; if (v) insert(v.state.facet(indentUnit)); }}>Tab</button>
        {SYMBOLS.map((s) => (
          <button key={s} type="button" className="sym-key" onPointerDown={keep} onMouseDown={keep} onClick={() => insert(s)}>{s}</button>
        ))}
      </div>
      <div className="editor" ref={host} />
    </div>
  );
}

const C_TOKEN = /(\/\/.*$|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|^\s*#\s*[a-zA-Z_]\w*|\b(?:if|else|for|while|do|switch|case|default|break|continue|return|sizeof|struct|typedef|enum|union|const|static|extern|goto)\b|\b(?:int|char|long|short|double|float|void|unsigned|signed|size_t|FILE|NULL|EOF|bool|true|false)\b|\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)/g;

const C_KW = new Set(['if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break', 'continue', 'return', 'sizeof', 'struct', 'typedef', 'enum', 'union', 'const', 'static', 'extern', 'goto']);
const C_TYPE = new Set(['int', 'char', 'long', 'short', 'double', 'float', 'void', 'unsigned', 'signed', 'size_t', 'FILE', 'NULL', 'EOF', 'bool', 'true', 'false']);

function highlightLine(line: string): React.ReactNode {
  if (!line) return ' ';
  const out: React.ReactNode[] = [];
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

/** 読むだけのコード表示。行番号付きで、指定した行に印を付ける */
export function CodeView({ code, current, errorLine, warnLines, noLineNumbers }: { code: string; current?: number; errorLine?: number; warnLines?: number[]; noLineNumbers?: boolean }) {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (!current) return;
    const el = ref.current?.querySelector<HTMLElement>('[data-current]');
    // 画面の外に出たときだけスクロールする(毎回動くと読みにくい)
    el?.scrollIntoView({ block: 'nearest' });
  }, [current]);
  return (
    <pre className="code-view" data-no-ln={noLineNumbers ? '' : undefined} ref={ref} aria-label="コード">
      {code.replace(/\n$/, '').split('\n').map((l, i) => (
        <span
          key={i}
          className="code-line"
          data-current={current === i + 1 ? '' : undefined}
          data-error={errorLine === i + 1 ? '' : undefined}
          data-warn={warnLines?.includes(i + 1) ? '' : undefined}
          aria-current={current === i + 1 ? 'step' : undefined}
        >
          {highlightLine(l)}
        </span>
      ))}
    </pre>
  );
}
