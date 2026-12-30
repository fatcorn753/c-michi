// 学習の記録を端末内(localStorage)に保存する。アカウントは作らない
import { useSyncExternalStore } from 'react';
import { schedule, updateKC, type CardState, type KCState } from './engine';

export interface TestRecord { at: number; kind: 'diag' | 'post'; score: number; total: number; byKc: Record<string, [number, number]> }

export interface State {
  v: 1;
  startedAt: number;
  /** 作品コースの系統 */
  track: 'pc' | 'mcu' | null;
  /** 診断で決めた出発点(単元 ID)。経験者は途中の単元から始める */
  startUnit: string | null;
  kc: Record<string, KCState>;
  cards: Record<string, CardState>;
  /** 終えたステップ(lessonId/index) */
  done: Record<string, number>;
  /** 確認テストに合格した単元と得点 */
  passed: Record<string, number>;
  tests: TestRecord[];
  drafts: Record<string, string>;
  /** 1 日の学習目標(ステップ・解答数) */
  dailyGoal?: number;
  log: { t: number; id: string; ok: boolean }[];
}

const KEY = 'c-michi:v1';

const fresh = (): State => ({
  v: 1, startedAt: Date.now(), track: null, startUnit: null,
  kc: {}, cards: {}, done: {}, passed: {}, tests: [], drafts: {}, log: [],
});

const isRecord = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** 外部から読み込んだオブジェクトを安全に State へ正規化する。strict=true のときは型不正で null を返す */
function sanitizeState(raw: unknown, strict: boolean): State | null {
  if (!isRecord(raw) || raw.v !== 1) return null;
  const f = fresh();
  const checkRec = <T,>(val: unknown, fallback: Record<string, T>): Record<string, T> | null => {
    if (val === undefined) return fallback;
    return isRecord(val) ? (val as Record<string, T>) : (strict ? null : fallback);
  };
  const checkArr = <T,>(val: unknown, fallback: T[]): T[] | null => {
    if (val === undefined) return fallback;
    return Array.isArray(val) ? (val as T[]) : (strict ? null : fallback);
  };
  const kc = checkRec<KCState>(raw.kc, f.kc);
  const cards = checkRec<CardState>(raw.cards, f.cards);
  const done = checkRec<number>(raw.done, f.done);
  const passed = checkRec<number>(raw.passed, f.passed);
  const drafts = checkRec<string>(raw.drafts, f.drafts);
  const tests = checkArr<TestRecord>(raw.tests, f.tests);
  const log = checkArr<{ t: number; id: string; ok: boolean }>(raw.log, f.log);
  if (!kc || !cards || !done || !passed || !drafts || !tests || !log) return null;
  const track = raw.track === 'pc' || raw.track === 'mcu' || raw.track === null ? raw.track : (strict && raw.track !== undefined ? null : f.track);
  if (strict && raw.track !== undefined && raw.track !== 'pc' && raw.track !== 'mcu' && raw.track !== null) return null;
  const startUnit = typeof raw.startUnit === 'string' || raw.startUnit === null ? raw.startUnit : f.startUnit;
  const startedAt = typeof raw.startedAt === 'number' && Number.isFinite(raw.startedAt) ? raw.startedAt : f.startedAt;
  const dailyGoal = typeof raw.dailyGoal === 'number' && raw.dailyGoal >= 1 && raw.dailyGoal <= 50 ? Math.round(raw.dailyGoal) : undefined;
  return { v: 1, startedAt, track, startUnit, kc, cards, done, passed, tests, drafts, dailyGoal, log };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    return sanitizeState(JSON.parse(raw), false) ?? fresh();
  } catch {
    return fresh();
  }
}

let state: State = typeof localStorage === 'undefined' ? fresh() : load();
const subs = new Set<() => void>();
let saveError = false;

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load();
    subs.forEach((f) => f());
  });
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveError = false;
  } catch {
    // 保存できなくても学習は続けられる。画面に「保存できていません」と出す
    saveError = true;
  }
  subs.forEach((f) => f());
}

export const store = {
  get: () => state,
  saveFailed: () => saveError,
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },

  update(fn: (s: State) => Partial<State>) { commit({ ...state, ...fn(state) }); },

  /** 1 問の解答を記録する。KC の習得度と、その問題の復習予定を更新する */
  answer(id: string, kcs: string[], ok: boolean, guess?: number) {
    const kc = { ...state.kc };
    for (const k of kcs) kc[k] = updateKC(kc[k], ok, guess);
    const cards = { ...state.cards, [id]: schedule(state.cards[id], ok) };
    const log = [...state.log, { t: Date.now(), id, ok }].slice(-1000);
    commit({ ...state, kc, cards, log });
  },

  markDone(key: string) {
    if (state.done[key]) return;
    commit({ ...state, done: { ...state.done, [key]: Date.now() } });
  },

  saveDraft(id: string, code: string) { commit({ ...state, drafts: { ...state.drafts, [id]: code } }); },

  clearDraft(id: string) {
    if (!(id in state.drafts)) return;
    const drafts = { ...state.drafts };
    delete drafts[id];
    commit({ ...state, drafts });
  },

  export(): string { return JSON.stringify(state, null, 1); },

  import(text: string): boolean {
    try {
      const next = sanitizeState(JSON.parse(text), true);
      if (!next) return false;
      commit(next);
      return true;
    } catch {
      return false;
    }
  },

  reset() { commit(fresh()); },
};

export function useStore(): State {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
