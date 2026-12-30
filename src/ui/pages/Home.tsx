import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Flame } from 'lucide-react';
import { store, useStore, type State } from '../../learn/store';
import { dueReviews, lessonProgress, unitOpen } from '../../learn/catalog';
import { computeStudyStats } from '../../learn/stats';
import { COURSES } from '../../content';
import { ActivityCalendar } from '../ActivityCalendar';

const icSm = { className: 'icon-sm', strokeWidth: 1.75, 'aria-hidden': true } as const;

/** 次に進むべきレッスン(または確認テスト)への直行先を探す */
function findResume(s: State): { href: string; title: string; meta: string } | null {
  for (const c of COURSES) {
    for (let i = 0; i < c.units.length; i++) {
      const u = c.units[i];
      if (!unitOpen(s, c, i) || s.passed[u.id] !== undefined) continue;
      const todoLesson = u.lessons.find((l) => lessonProgress(s, c.id, u.id, l.id, l.steps.length) < l.steps.length);
      if (todoLesson) {
        return {
          href: `#/learn/${c.id}/${u.id}/${todoLesson.id}`,
          title: `続き: ${u.title} — ${todoLesson.title}`,
          meta: u.summary,
        };
      }
      if (u.check.length > 0) {
        return {
          href: `#/check/${c.id}/${u.id}`,
          title: `続き: ${u.title} — 確認テスト`,
          meta: 'レッスンを終えました。確認テストに合格すると次の単元が開きます。',
        };
      }
    }
  }
  return null;
}

export function Home() {
  const s = useStore();
  const due = useMemo(() => dueReviews(s).length, [s.cards]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(() => computeStudyStats(s, 28), [s.done, s.log]); // eslint-disable-line react-hooks/exhaustive-deps
  const resume = findResume(s);
  const goal = s.dailyGoal ?? 5;
  const goalDone = stats.todayCount >= goal;
  const goalPct = Math.min(100, Math.round((stats.todayCount / goal) * 100));
  const returning = s.log.length > 0 || s.tests.length > 0 || Object.keys(s.done).length > 0;

  const markStarted = () => {
    if (s.track === null) store.update(() => ({ track: 'pc' }));
  };

  if (!returning) {
    return (
      <div className="page page-narrow">
        <h1>C 言語を、メモリを見ながら学ぶ</h1>
        <p className="lead">書いたコードを 1 行ずつ動かし、変数やポインタがメモリのどこで何をしているかを図で確かめながら進みます。インストールは要りません。記録はこの端末の中だけに保存されます。</p>
        <div className="prose">
          <p>本編で基本文法からポインタまでを学んだあと、文字数カウント（<code>wc</code>）・文字列検索（<code>grep</code>）・在庫管理ツール・メモリ安全対策まで実践的に作ります。</p>
          <ul>
            <li>書く前に、出力を予測したり、変数の値を追ったりして「読む力」を付けます。</li>
            <li>間違えたら、どこで考えがずれたかをメモリ図で示します。</li>
            <li>単元の終わりの確認テストに合格すると、次の単元が開きます。</li>
            <li>忘れかけたころに、数字を変えた問題で復習します。</li>
          </ul>
        </div>
        <section className="td-card stack" aria-labelledby="start-h">
          <h2 id="start-h">学習を始める</h2>
          <p className="muted small">C 言語がまったく初めてなら「最初から始める」がおすすめです。経験がある方は 10 分の診断テストでちょうどよい出発点を決められます。</p>
          <div className="row row-end">
            <a className="td-btn" href="#/diag" onClick={markStarted}>診断テストで出発点を決める</a>
            <a className="td-btn" data-variant="primary" href="#/learn/main/vars/l1" onClick={markStarted}>最初から始める<ArrowRight {...icSm} /></a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page page-narrow">
      <h1>おかえりなさい</h1>

      <section className="td-card stack" aria-label="今日の学習">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <strong>今日の目標</strong>
            <span className="num small muted">{stats.todayCount} / {goal}</span>
            {goalDone && <span className="status-pass small"><CheckCircle2 {...icSm} />達成</span>}
          </div>
          <span className="streak-pill num" title={`最長 ${stats.bestStreak} 日`}>
            <Flame {...icSm} />連続 {stats.streak} 日
          </span>
        </div>
        <div className="progress-bar" role="progressbar" aria-label="今日の目標の進み具合" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(stats.todayCount, goal)}>
          <i style={{ width: `${goalPct}%` }} />
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <ActivityCalendar days={stats.days.slice(-14)} compact />
          <a className="xs muted" href="#/progress">記録を見る</a>
        </div>
        <div className="row">
          {resume ? (
            <a className="td-btn" data-variant="primary" href={resume.href}>続きを始める<ArrowRight {...icSm} /></a>
          ) : (
            <a className="td-btn" data-variant="primary" href="#/ref">卒業ガイドを見る<ArrowRight {...icSm} /></a>
          )}
          {due > 0 && (
            <a className="td-btn" href="#/review">サクッと復習({Math.min(due, 3)}問・約2分)</a>
          )}
        </div>
      </section>

      <div className="list-card">
        {due > 0 && (
          <a className="td-row" href="#/review">
            <span className="td-row-main"><span className="td-row-title">復習が {due} 問あります</span><span className="td-row-meta">忘れかけたころに 3 問だけ解くだけでも、連続記録がつながります。</span></span>
            <ArrowRight className="icon" strokeWidth={1.75} aria-hidden />
          </a>
        )}
        {resume ? (
          <a className="td-row" href={resume.href}>
            <span className="td-row-main"><span className="td-row-title">{resume.title}</span><span className="td-row-meta">{resume.meta}</span></span>
            <ArrowRight className="icon" strokeWidth={1.75} aria-hidden />
          </a>
        ) : (
          <a className="td-row" href="#/ref">
            <span className="td-row-main"><span className="td-row-title">全コースを終えました。自分の PC で C を動かしてみましょう</span><span className="td-row-meta">卒業ガイド（gcc / clang の使い方・お題チャレンジ）へ進む</span></span>
            <ArrowRight className="icon" strokeWidth={1.75} aria-hidden />
          </a>
        )}
      </div>

      {s.tests.length === 0 && (
        <section className="td-card stack" aria-labelledby="diag-h">
          <h2 id="diag-h">診断テスト(任意)</h2>
          <p className="muted small">今の力を測って、途中から飛ばして進める単元を判定できます。</p>
          <div className="row row-end">
            <a className="td-btn" href="#/diag">診断テストを始める</a>
          </div>
        </section>
      )}
    </div>
  );
}
