import { Component, Suspense, lazy, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from 'react';
import { BarChart3, BookMarked, BookOpen, Code2, Home as HomeIcon, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { store, useStore } from '../learn/store';
import { dueReviews } from '../learn/catalog';
import { Home } from './pages/Home';

const CourseMap = lazy(() => import('./pages/CourseMap').then((m) => ({ default: m.CourseMap })));
const LessonPage = lazy(() => import('./pages/LessonPage').then((m) => ({ default: m.LessonPage })));
const CheckPage = lazy(() => import('./pages/CheckPage').then((m) => ({ default: m.CheckPage })));
const Review = lazy(() => import('./pages/Review').then((m) => ({ default: m.Review })));
const Playground = lazy(() => import('./pages/Playground').then((m) => ({ default: m.Playground })));
const ProgressPage = lazy(() => import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const Diagnostic = lazy(() => import('./pages/Diagnostic').then((m) => ({ default: m.Diagnostic })));
const ReferencePage = lazy(() => import('./pages/ReferencePage').then((m) => ({ default: m.ReferencePage })));

type ThemePref = 'auto' | 'light' | 'dark';
const THEME_KEY = 'c-michi:theme';

function useTheme(): [ThemePref, () => void] {
  const [pref, setPref] = useState<ThemePref>(() => {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v === 'light' || v === 'dark' ? v : 'auto';
    } catch {
      return 'auto';
    }
  });
  useEffect(() => {
    if (pref === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', pref);
    try { localStorage.setItem(THEME_KEY, pref); } catch { /* ignore */ }
  }, [pref]);
  const cycle = () => setPref((p) => (p === 'auto' ? 'light' : p === 'light' ? 'dark' : 'auto'));
  return [pref, cycle];
}

function useHash(): string[] {
  const get = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [h, setH] = useState(get);
  useEffect(() => {
    const f = () => { setH(get()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return h;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(_err: Error, _info: ErrorInfo) { /* 画面フォールバックで案内 */ }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="main">
        <div className="page page-narrow">
          <h1>画面の表示でエラーが起きました</h1>
          <p className="lead">保存されている記録が壊れている可能性があります。はじめにへ戻るか、記録を初期化してください。</p>
          <div className="row">
            <button className="td-btn" type="button" onClick={() => { location.hash = '#/'; location.reload(); }}>はじめにへ戻る</button>
            <button className="td-btn" data-variant="danger" type="button" onClick={() => { store.reset(); location.hash = '#/'; location.reload(); }}>記録を初期化してやり直す</button>
          </div>
        </div>
      </main>
    );
  }
}

const ic = { className: 'icon', strokeWidth: 1.75, 'aria-hidden': true } as const;
const icSm = { className: 'icon-sm', strokeWidth: 1.75, 'aria-hidden': true } as const;

const PAGE_TITLES: Record<string, string> = {
  '': 'はじめに',
  course: 'コース',
  learn: 'レッスン',
  check: '確認テスト',
  review: '復習',
  play: '自由に書く',
  ref: '早見表',
  progress: '記録',
  diag: '診断テスト',
};

function AppInner() {
  const route = useHash();
  const [theme, cycleTheme] = useTheme();
  const s = useStore();
  // cards が変わったときだけ復習件数を再計算する(タイピング中の drafts 更新等で走らせない)
  const due = useMemo(() => dueReviews(s).length, [s.cards]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = route[0] ?? '';
  const nav = [
    { href: '#/', key: '', label: 'はじめに', icon: <HomeIcon {...ic} /> },
    { href: '#/course', key: 'course', label: 'コース', icon: <BookOpen {...ic} /> },
    { href: '#/review', key: 'review', label: '復習', icon: <RotateCcw {...ic} />, count: due },
    { href: '#/play', key: 'play', label: '自由に書く', icon: <Code2 {...ic} /> },
    { href: '#/ref', key: 'ref', label: '早見表', icon: <BookMarked {...ic} /> },
    { href: '#/progress', key: 'progress', label: '記録', icon: <BarChart3 {...ic} /> },
  ];
  const current = ['learn', 'check', 'diag'].includes(top) ? 'course' : top;

  useEffect(() => {
    const sub = top === 'diag' && route[1] === 'post' ? '実力テスト' : PAGE_TITLES[top];
    document.title = sub ? `${sub} — C のみち` : 'C のみち';
  }, [top, route]);

  const themeLabel = theme === 'light' ? 'ライト表示' : theme === 'dark' ? 'ダーク表示' : '端末に合わせる';
  const themeIcon = theme === 'light' ? <Sun {...icSm} /> : theme === 'dark' ? <Moon {...icSm} /> : <Monitor {...icSm} />;

  let page: ReactNode;
  switch (top) {
    case '': page = <Home />; break;
    case 'course': page = <CourseMap />; break;
    case 'learn': page = <LessonPage courseId={route[1]} unitId={route[2]} lessonId={route[3]} />; break;
    case 'check': page = <CheckPage courseId={route[1]} unitId={route[2]} />; break;
    case 'review': page = <Review />; break;
    case 'play': page = <Playground />; break;
    case 'ref': page = <ReferencePage />; break;
    case 'progress': page = <ProgressPage />; break;
    case 'diag': page = <Diagnostic kind={route[1] === 'post' ? 'post' : 'diag'} />; break;
    default:
      page = (
        <div className="page page-narrow">
          <div className="td-empty">
            <h1>ページが見つかりません</h1>
            <p>URL が間違っているか、移動した可能性があります。</p>
            <a className="td-btn" data-variant="primary" href="#/">はじめにへ戻る</a>
          </div>
        </div>
      );
  }

  return (
    <div className="app">
      <header className="mobile-bar">
        <a className="mobile-brand" href="#/">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>C のみち</span>
        </a>
        <button type="button" className="theme-toggle theme-toggle-inline" onClick={cycleTheme} aria-label={`配色テーマを切り替え(現在: ${themeLabel})`}>
          {themeIcon}
          <span>{themeLabel}</span>
        </button>
      </header>
      <nav className="side" aria-label="メインメニュー">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <div className="brand-text">C のみち<small>メモリを見ながら学ぶ C 言語</small></div>
        </div>
        {nav.map((n) => (
          <a key={n.key} className="nav-link" href={n.href} aria-current={current === n.key ? 'page' : undefined}>
            {n.icon}{n.label}{n.count ? <span className="count" aria-label={`${n.count} 問`}>{n.count}</span> : null}
          </a>
        ))}
        <div className="side-foot">
          <button type="button" className="theme-toggle" onClick={cycleTheme} aria-label={`配色テーマを切り替え(現在: ${themeLabel})`}>
            {themeIcon}
            <span>{themeLabel}</span>
          </button>
        </div>
      </nav>
      <main className="main" id="main">
        <Suspense fallback={<div className="page page-narrow"><p className="small muted">読み込んでいます…</p></div>}>
          {page}
        </Suspense>
      </main>
      <nav className="tabbar" aria-label="メインメニュー">
        {nav.map((n) => (
          <a key={n.key} href={n.href} aria-current={current === n.key ? 'page' : undefined}>
            {n.icon}<span>{n.label}{n.count ? `(${n.count})` : ''}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

export function App() {
  return (
    <AppErrorBoundary>
      <AppInner />
    </AppErrorBoundary>
  );
}
