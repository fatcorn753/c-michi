import { lazy, Suspense } from 'react';
import type { CodeEditorProps } from './CodeEditor';

const Editor = lazy(() => import('./CodeEditor'));

/** CodeMirror 本体を書く画面を開いたときだけ遅延読み込みするラッパー */
export function LazyCodeEditor(props: CodeEditorProps) {
  return (
    <Suspense fallback={<div className="editor" style={{ minHeight: '9em', padding: '12px' }}><span className="small muted">エディタを読み込んでいます…</span></div>}>
      <Editor {...props} />
    </Suspense>
  );
}
