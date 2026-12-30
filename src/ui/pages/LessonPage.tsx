import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Flame } from 'lucide-react';
import { findCourse, findUnit, lessonProgress } from '../../learn/catalog';
import { guessFor } from '../../learn/engine';
import { computeStudyStats } from '../../learn/stats';
import { store, useStore } from '../../learn/store';
import { run } from '../../interp/interp';
import { FilesView, ProblemView } from '../Problems';
import { Stepper } from '../Stepper';
import { Md } from '../Md';
import { ConceptDiagram } from '../ConceptDiagram';
import { passThreshold } from './CheckPage';

const ic = { className: 'icon-sm', strokeWidth: 1.75, 'aria-hidden': true } as const;

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function LessonPage({ courseId, unitId, lessonId }: { courseId: string; unitId: string; lessonId?: string }) {
  const s = useStore();
  const course = findCourse(courseId);
  const unit = findUnit(courseId, unitId);
  if (!course || !unit) {
    return (
      <div className="page page-narrow">
        <div className="td-empty">
          <h1>単元が見つかりません</h1>
          <a className="td-btn" data-variant="primary" href="#/course">コースへ戻る</a>
        </div>
      </div>
    );
  }

  if (!lessonId) {
    return (
      <div className="page page-narrow">
        <a href="#/course" className="small back-link"><ArrowLeft {...ic} /> コース</a>
        <h1>{unit.title}</h1>
        <p className="lead">{unit.summary}</p>
        <ul className="td-list list-card">
          {unit.lessons.map((l) => {
            const d = lessonProgress(s, courseId, unitId, l.id, l.steps.length);
            return (
              <li key={l.id}><a className="td-row" href={`#/learn/${courseId}/${unitId}/${l.id}`}>
                <span className="td-row-main"><span className="td-row-title">{l.title}</span></span>
                <span className="td-row-end">{d === l.steps.length ? <span className="status-pass"><CheckCircle2 {...ic} />完了</span> : <span className="num">{d}/{l.steps.length}</span>}</span>
              </a></li>
            );
          })}
          {unit.check.length > 0 && (() => {
            const isLastUnit = course.units[course.units.length - 1]?.id === unit.id;
            const th = passThreshold(unit.check.length);
            return (
              <li><a className="td-row" href={`#/check/${courseId}/${unitId}`}>
                <span className="td-row-main">
                  <span className="td-row-title">確認テスト</span>
                  <span className="td-row-meta">{th}% 以上で合格です。{isLastUnit ? '合格するとこのコースを修了します。' : '合格すると次の単元が開きます。'}</span>
                </span>
                <span className="td-row-end">{s.passed[unitId] !== undefined ? <span className="status-pass"><CheckCircle2 {...ic} />{s.passed[unitId]}%</span> : `${unit.check.length} 問`}</span>
              </a></li>
            );
          })()}
        </ul>
      </div>
    );
  }

  const lesson = unit.lessons.find((l) => l.id === lessonId);
  if (!lesson) {
    return (
      <div className="page page-narrow">
        <div className="td-empty">
          <h1>レッスンが見つかりません</h1>
          <a className="td-btn" data-variant="primary" href={`#/learn/${courseId}/${unitId}`}>単元の目次へ戻る</a>
        </div>
      </div>
    );
  }
  return <LessonPlayer key={`${courseId}/${unitId}/${lesson.id}`} courseId={courseId} unitId={unitId} lesson={lesson} next={unit.lessons[unit.lessons.indexOf(lesson) + 1]?.id} hasCheck={unit.check.length > 0} />;
}

function LessonPlayer({ courseId, unitId, lesson, next, hasCheck }: { courseId: string; unitId: string; lesson: import('../../content/types').Lesson; next?: string; hasCheck: boolean }) {
  const s = store.get();
  const keyOf = (i: number) => `${courseId}/${unitId}/${lesson.id}/${i}`;
  const firstTodo = lesson.steps.findIndex((_, i) => !s.done[keyOf(i)]);
  const [i, setI] = useState(firstTodo < 0 ? 0 : firstTodo);
  const [solved, setSolved] = useState(false);
  const [finished, setFinished] = useState(false);
  const step = lesson.steps[i];
  useEffect(() => { setSolved(step.kind === 'read' || !!store.get().done[keyOf(i)]); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const exampleRun = useMemo(() => (step.kind === 'read' && step.example ? run(step.example, { stdin: step.stdin, files: step.files, trace: true }) : null), [step]);
  const goNext = () => {
    store.markDone(keyOf(i));
    if (i + 1 < lesson.steps.length) setI(i + 1);
    else setFinished(true);
  };

  if (finished) {
    const latest = store.get();
    const stats = computeStudyStats(latest, 14);
    const goal = latest.dailyGoal ?? 5;
    const goalDone = stats.todayCount >= goal;
    const nextHref = next ? `#/learn/${courseId}/${unitId}/${next}` : hasCheck ? `#/check/${courseId}/${unitId}` : `#/learn/${courseId}/${unitId}`;
    const nextLabel = next ? '次のレッスンへ' : hasCheck ? '確認テストへ進む' : '単元の目次へ';
    return (
      <div className="page page-narrow">
        <section className="td-card stack" aria-label="レッスン完了">
          <div className="row">
            <span className="status-pass">
              <svg className="done-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M8.5 12.5l2.3 2.3 4.7-5.3" />
              </svg>
              レッスン完了
            </span>
            <span className="streak-pill num" style={{ marginLeft: 'auto' }}><Flame {...ic} />連続 {stats.streak} 日</span>
          </div>
          <h1>{lesson.title}</h1>
          <p className="muted">
            {goalDone
              ? `今日の目標（${goal} 件）を達成しました！このまま進んでも、ここで気持ちよく終えても大丈夫です。`
              : `今日の進捗は ${stats.todayCount} / ${goal} 件です。あと ${goal - stats.todayCount} 件で今日の目標を達成します。`}
          </p>
          <div className="progress-bar" role="progressbar" aria-label="今日の目標の進み具合" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(stats.todayCount, goal)}>
            <i style={{ width: `${Math.min(100, Math.round((stats.todayCount / goal) * 100))}%` }} />
          </div>
          <div className="row row-end">
            <a className="td-btn" href="#/">今日はここまで</a>
            <a className="td-btn" data-variant="primary" href={nextHref}>{nextLabel}<ArrowRight {...ic} /></a>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="lesson-head">
        <a href={`#/learn/${courseId}/${unitId}`} className="small back-link"><ArrowLeft {...ic} /> 単元の目次</a>
        <h1>{lesson.title}</h1>
        <div className="lesson-progress">
          <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={lesson.steps.length} aria-valuenow={i + 1} aria-label="レッスンの進み具合"><i style={{ width: `${((i + 1) / lesson.steps.length) * 100}%` }} /></div>
          <span className="xs muted num">{i + 1} / {lesson.steps.length}</span>
        </div>
      </div>
      {step.kind === 'read' ? (
        <section className="stack">
          <div className={step.example ? 'lesson-brief' : 'stack'}>
            <h2>{step.title}</h2>
            <Md text={step.body} />
            {step.diagram && <ConceptDiagram id={step.diagram} />}
          </div>
          {step.example && exampleRun && (
            <div className="stack">
              <Stepper code={step.example} result={exampleRun} />
              {step.files && <FilesView files={step.files} label="例の前に置いたファイル" />}
            </div>
          )}
        </section>
      ) : (
        <ProblemView
          key={step.problem.id}
          problem={step.problem}
          seed={hashSeed(step.problem.id)}
          onResult={(ok) => store.answer(step.problem.id, step.problem.kcs, ok, step.problem.type === 'choice' ? guessFor(step.problem.choices.length) : undefined)}
          onSolved={() => { store.markDone(keyOf(i)); setSolved(true); }}
        />
      )}
      <div className="lesson-nav">
        <button className="td-btn" data-variant="ghost" type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}><ArrowLeft {...ic} />前へ</button>
        {solved ? (
          <button className="td-btn" data-variant="primary" type="button" onClick={goNext}>{i + 1 < lesson.steps.length ? '次のステップへ' : 'レッスンを終える'}<ArrowRight {...ic} /></button>
        ) : (
          <span className="small muted">答え合わせをすると進めます</span>
        )}
      </div>
    </div>
  );
}
