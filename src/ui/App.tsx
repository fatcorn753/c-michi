import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Code2, Home as HomeIcon, Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { useStore } from '../learn/store';
import { dueReviews } from '../learn/catalog';
import { Home } from './pages/Home';
import { CourseMap } from './pages/CourseMap';
import { LessonPage } from './pages/LessonPage';
import { CheckPage } from './pages/CheckPage';
import { Review } from './pages/Review';
import { Playground } from './pages/Playground';
import { ProgressPage } from './pages/ProgressPage';
import { Diagnostic } from './pages/Diagnostic';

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

const ic = { className: 'icon', strokeWidth: 1.75, 'aria-hidden': true } as const;
const icSm = { className: 'icon-sm', strokeWidth: 1.75, 'aria-hidden': true } as const;

export function App() {
  const route = useHash();
  const [theme, cycleTheme] = useTheme();
  const s = useStore();
  const due = dueReviews(s).length;
  const top = route[0] ?? '';
  const nav = [
    { href: '#/', key: '', label: 'はじめに', icon: <HomeIcon {...ic} /> },
    { href: '#/course', key: 'course', label: 'コース', icon: <BookOpen {...ic} /> },
    { href: '#/review', key: 'review', label: '復習', icon: <RotateCcw {...ic} />, count: due },
    { href: '#/play', key: 'play', label: '自由に書く', icon: <Code2 {...ic} /> },
    { href: '#/progress', key: 'progress', label: '記録', icon: <BarChart3 {...ic} /> },
  ];
  const current = ['learn', 'check', 'diag'].includes(top) ? 'course' : top;

  const themeLabel = theme === 'light' ? 'ライト表示' : theme === 'dark' ? 'ダーク表示' : '端末に合わせる';
  const themeIcon = theme === 'light' ? <Sun {...icSm} /> : theme === 'dark' ? <Moon {...icSm} /> : <Monitor {...icSm} />;

  let page: React.ReactNode;
  switch (top) {
    case '': page = <Home />; break;
    case 'course': page = <CourseMap />; break;
    case 'learn': page = <LessonPage courseId={route[1]} unitId={route[2]} lessonId={route[3]} />; break;
    case 'check': page = <CheckPage courseId={route[1]} unitId={route[2]} />; break;
    case 'review': page = <Review />; break;
    case 'play': page = <Playground />; break;
    case 'progress': page = <ProgressPage />; break;
    case 'diag': page = <Diagnostic kind={route[1] === 'post' ? 'post' : 'diag'} />; break;
    default: page = <div className="td-empty"><p className="td-empty-title">ページが見つかりません</p><a className="td-btn" href="#/">はじめにへ戻る</a></div>;
  }

  return (
    <div className="app">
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
      <main className="main" id="main">{page}</main>
      <nav className="tabbar" aria-label="メインメニュー">
        {nav.map((n) => (
          <a key={n.key} href={n.href} aria-current={current === n.key ? 'page' : undefined}>
            {n.icon}<span>{n.label}{n.count ? `(${n.count})` : ''}</span>
          </a>
        ))}
      </nav>
      <div className="td-toast-region" aria-live="polite" />
    </div>
  );
}
