// 1 文ごとのメモリの様子を、図に描ける形に写し取る
import type { Sym } from './ast';
import type { Frame } from './interp';
import { decodedLength, fromBytes } from './bytes';
import { FILE_BASE, isFilePtr, type Block, type Memory, type Ptr } from './memory';
import { sizeOf, typeName, type CType } from './types';

export interface PtrView {
  /** 指す先のブロック。0 は NULL、負はどこも指していない */
  blockId: number;
  offset: number;
  /** 指す先が配列なら何番目の要素か */
  index?: number;
  dead?: boolean;
  outside?: boolean;
  /** 指す先のマス(指す先の VarView の cells の番号)。矢印の行き先に使う */
  cell?: number;
  /** 指す先を名前で表したもの(items[2] や a.qty)。構造体の中を指すときだけ */
  path?: string;
  /** 構造体を指すポインタか */
  toStruct?: boolean;
  /** FILE * なら、そのファイルの名前と開いているか */
  file?: { name: string; open: boolean };
}

/** 仮想のファイル。開いている FILE * があれば、そのモードと読み書き位置も見せる */
export interface FileView { name: string; text: string; open: boolean; mode?: string; pos?: number }

export interface CellView {
  text: string;
  init: boolean;
  /** ブロックの先頭からの位置と大きさ(バイト)。エラーの場所や矢印の行き先を探すのに使う */
  off: number;
  size: number;
  /** 構造体のメンバーなどの名前([0].qty や .name)。配列の要素だけなら付けない */
  label?: string;
  /** 構造体の配列で、何番目の要素に属するか */
  group?: number;
  ptr?: PtrView;
  /** 文字として読める値なら、その文字 */
  ch?: string;
}

export interface VarView {
  name: string;
  type: string;
  blockId: number;
  addr: string;
  isArray: boolean;
  cells: CellView[];
  /** 表示を省いた要素の数 */
  more: number;
}

export interface HeapView extends VarView {
  /** 要素の数(構造体の配列ならメンバーのマスではなく構造体の数) */
  count: number;
  line: number;
  freed: boolean;
  freedLine?: number;
}

export interface FrameView { fn: string; vars: VarView[] }

export interface Snapshot {
  line: number;
  out: number;
  event?: string;
  error?: boolean;
  frames: FrameView[];
  globals: VarView[];
  heap: HeapView[];
  files: FileView[];
}

const MAX_CELLS = 48;

export function snapshot(
  mem: Memory, frames: Frame[], globals: { sym: Sym; block: Block }[],
  line: number, out: number, event?: string, error?: boolean,
): Snapshot {
  const heap: HeapView[] = [];
  for (const b of mem.blocks.values()) {
    if (b.kind !== 'heap') continue;
    const ty = b.viewTy;
    const v = view(mem, b, b.name, ty ? { k: 'array', of: ty, len: Math.floor(b.size / sizeOf(ty)) } : undefined);
    heap.push({ ...v, count: ty ? Math.floor(b.size / sizeOf(ty)) : 1, line: b.line, freed: !b.alive, freedLine: b.deadLine });
  }
  const snap: Snapshot = {
    line, out, event, error,
    frames: frames.map((f) => ({ fn: f.fn, vars: f.vars.map((x) => view(mem, x.block, x.sym.name, actualType(x.sym, x.block))) })),
    globals: globals.map((g) => view(mem, g.block, g.sym.name, g.sym.ty)),
    heap,
    files: [...mem.disk].map(([name, text]) => {
      const h = [...mem.files.values()].reverse().find((x) => x.name === name && x.open);
      const pos = h ? (h.mode === 'r' ? decodedLength(text, Math.min(h.pos, text.length)) : fromBytes(text).length) : undefined;
      return { name: fromBytes(name), text: fromBytes(text), open: !!h, mode: h?.mode, pos };
    }),
  };
  resolveTargets(snap);
  return snap;
}

/** ポインタの指す先が、相手の図のどのマスかを決める(マスの大きさがそろっていない構造体のため) */
function resolveTargets(snap: Snapshot) {
  const all: VarView[] = [...snap.globals, ...snap.frames.flatMap((f) => f.vars), ...snap.heap];
  const byId = new Map(all.map((v) => [v.blockId, v]));
  for (const v of all) {
    for (const c of v.cells) {
      const p = c.ptr;
      if (!p || p.blockId <= 0 || p.outside) continue;
      const t = byId.get(p.blockId);
      if (!t) continue;
      const i = t.cells.findIndex((x) => p.offset >= x.off && p.offset < x.off + x.size);
      if (i < 0) continue;
      p.cell = i;
      const tc = t.cells[i];
      if (tc.label === undefined) continue;
      // 構造体の先頭を構造体のポインタで指すなら items[2]、メンバーを指すなら items[2].qty のように書く
      const whole = tc.group !== undefined ? `[${tc.group}]` : '';
      const atStart = p.toStruct && t.cells.findIndex((x) => x.group === tc.group) === i;
      p.path = atStart ? `${t.name}${whole}` : `${t.name}${tc.label}`;
    }
  }
}

function actualType(sym: Sym, b: Block): CType {
  // 可変長配列は、実際に確保した大きさで見せる
  if (sym.ty.k === 'array' && sym.ty.len === null) {
    return { k: 'array', of: sym.ty.of, len: Math.floor(b.size / sizeOf(sym.ty.of)) };
  }
  return sym.ty;
}

function view(mem: Memory, b: Block, name: string, ty: CType | undefined): VarView {
  const base: VarView = { name, type: ty ? typeName(ty) : `${b.size} バイト`, blockId: b.id, addr: '0x' + b.base.toString(16), isArray: false, cells: [], more: 0 };
  if (!ty) {
    // 型がまだ分からない malloc の領域は、バイトの数だけ見せる
    base.cells = [{ text: '?', init: false, off: 0, size: b.size }];
    return base;
  }
  if (ty.k === 'array') {
    let inner: CType = ty.of;
    while (inner.k === 'array') inner = inner.of;
    const es = sizeOf(inner);
    const n = Math.floor(b.size / es);
    base.isArray = true;
    if (inner.k === 'struct') {
      // 構造体の配列は、要素ごとにメンバーを並べる。マスが多くなりすぎないよう、見せる要素の数を減らす
      const per = leaves(mem, b, inner, 0, '').length;
      const shown = Math.min(n, Math.max(1, Math.floor(MAX_CELLS / per)));
      for (let i = 0; i < shown; i++) {
        for (const c of leaves(mem, b, inner, i * es, `[${i}]`)) base.cells.push({ ...c, group: i });
      }
      base.more = n - shown;
      return base;
    }
    for (let i = 0; i < Math.min(n, MAX_CELLS); i++) base.cells.push(cell(mem, b, i * es, inner));
    base.more = Math.max(0, n - MAX_CELLS);
    return base;
  }
  base.cells = ty.k === 'struct' ? leaves(mem, b, ty, 0, '') : [cell(mem, b, 0, ty)];
  return base;
}

/** 構造体を、メンバーごとのマスに分ける。文字の配列は 1 つのマスに文字列として見せるが、終端 '\0' が無い短い配列(あふれ発生時など)は 1 バイトずつ展開する */
function leaves(mem: Memory, b: Block, ty: CType, o: number, label: string): CellView[] {
  if (ty.k === 'struct') return ty.fields!.flatMap((f) => leaves(mem, b, f.ty, o + f.offset, `${label}.${f.name}`));
  if (ty.k === 'array') {
    const len = ty.len ?? 0;
    if (ty.of.k === 'int' && ty.of.size === 1 && !ty.of.bool) {
      let allInit = len > 0 && len <= 16;
      let hasNul = false;
      for (let i = 0; i < len && allInit; i++) {
        if (!b.init[o + i]) allInit = false;
        else if (b.bytes[o + i] === 0) hasNul = true;
      }
      if (allInit && !hasNul) {
        return Array.from({ length: len }, (_, i) => ({ ...cell(mem, b, o + i, ty.of), label: `${label}[${i}]` }));
      }
      return [{ ...strCell(b, o, len), label }];
    }
    const es = sizeOf(ty.of);
    return Array.from({ length: len }, (_, i) => leaves(mem, b, ty.of, o + i * es, `${label}[${i}]`)).flat();
  }
  return [{ ...cell(mem, b, o, ty), label }];
}

function strCell(b: Block, o: number, len: number): CellView {
  let s = '';
  for (let i = 0; i < len; i++) {
    if (!b.init[o + i]) {
      if (i === 0) return { text: '?', init: false, off: o, size: len };
      break;
    }
    const c = b.bytes[o + i];
    if (c === 0) return { text: `"${s}"`, init: true, off: o, size: len };
    s += c >= 32 && c < 127 ? String.fromCharCode(c) : '·';
  }
  // 終わりの印 '\0' がない(または途中から未初期化)
  return { text: `"${s}…`, init: true, off: o, size: len };
}

function cell(mem: Memory, b: Block, o: number, ty: CType): CellView {
  const size = sizeOf(ty);
  const at = { off: o, size };
  let init = true;
  for (let i = 0; i < size; i++) if (!b.init[o + i]) init = false;
  if (!init) return { text: '?', init: false, ...at };
  if (ty.k === 'ptr') {
    const p = b.ptrs.get(o);
    const raw = mem.readInt(b, o, 8, false);
    if (!p) return raw === 0 ? { text: 'NULL', init: true, ...at, ptr: { blockId: 0, offset: 0 } } : { text: '0x' + raw.toString(16), init: true, ...at, ptr: { blockId: -1, offset: raw } };
    return { text: '0x' + mem.addr(p).toString(16), init: true, ...at, ptr: ptrView(mem, p, ty.to) };
  }
  if (ty.k === 'double') {
    const v = new DataView(b.bytes.buffer).getFloat64(o, true);
    return { text: Number.isInteger(v) ? v.toFixed(1) : String(+v.toPrecision(8)), init: true, ...at };
  }
  if (ty.k === 'int') {
    const v = mem.readInt(b, o, ty.size, ty.unsigned);
    const c: CellView = { text: String(v), init: true, ...at };
    if (ty.size === 1 && !ty.bool) {
      if (v === 0) c.ch = '\\0';
      else if (v === 10) c.ch = '\\n';
      else if (v >= 32 && v < 127) c.ch = String.fromCharCode(v);
    }
    return c;
  }
  return { text: '?', init: false, ...at };
}

function ptrView(mem: Memory, p: Ptr, to: CType): PtrView {
  if (isFilePtr(p)) {
    const h = mem.files.get(FILE_BASE - p.b);
    return { blockId: p.b, offset: p.o, file: h && { name: fromBytes(h.name), open: h.open } };
  }
  if (p.b <= 0) return { blockId: p.b, offset: p.o };
  const tb = mem.blocks.get(p.b)!;
  const es = to.k === 'void' ? 1 : sizeOf(to.k === 'array' ? to.of : to);
  return {
    blockId: p.b, offset: p.o,
    index: es > 0 ? Math.floor(p.o / es) : undefined,
    dead: !tb.alive,
    outside: p.o < 0 || p.o >= tb.size,
    toStruct: to.k === 'struct' || undefined,
  };
}
