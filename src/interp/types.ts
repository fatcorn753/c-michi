// 型の表現と、型どうしの計算
export type CType =
  | { k: 'int'; size: 1 | 2 | 4 | 8; unsigned: boolean; bool?: boolean }
  | { k: 'double'; size: 8 }
  | { k: 'void' }
  | { k: 'ptr'; to: CType }
  | { k: 'array'; of: CType; len: number | null }
  | { k: 'func'; ret: CType; params: CType[]; variadic: boolean }
  | StructType;

/** 構造体の型。同じ定義から作った型は同じオブジェクトなので、== で同じ型かを判断できる */
export interface StructType {
  k: 'struct';
  tag: string | null;
  /** typedef で付けた名前。エラー文や図ではこちらを見せる */
  alias?: string;
  /** 中身がまだ決まっていない(struct Node; と書いただけ、または定義の途中)ときは null */
  fields: Field[] | null;
  size: number;
  align: number;
}

export interface Field { name: string; ty: CType; offset: number }

export const T = {
  char: { k: 'int', size: 1, unsigned: false } as CType,
  uchar: { k: 'int', size: 1, unsigned: true } as CType,
  short: { k: 'int', size: 2, unsigned: false } as CType,
  int: { k: 'int', size: 4, unsigned: false } as CType,
  uint: { k: 'int', size: 4, unsigned: true } as CType,
  long: { k: 'int', size: 8, unsigned: false } as CType,
  ulong: { k: 'int', size: 8, unsigned: true } as CType,
  bool: { k: 'int', size: 1, unsigned: true, bool: true } as CType,
  double: { k: 'double', size: 8 } as CType,
  void: { k: 'void' } as CType,
};

export const ptrTo = (t: CType): CType => ({ k: 'ptr', to: t });

/** stdio.h の FILE。中身は見せないので、中身の決まっていない構造体として扱う */
export const FILE_TY: StructType = { k: 'struct', tag: '_IO_FILE', alias: 'FILE', fields: null, size: 0, align: 1 };

export function sizeOf(t: CType): number {
  switch (t.k) {
    case 'int': return t.size;
    case 'double': return 8;
    case 'ptr': return 8;
    case 'array': return t.len === null ? 0 : t.len * sizeOf(t.of);
    case 'void': return 1;
    case 'func': return 8;
    case 'struct': return t.size;
  }
}

/** 置き場所の境目。構造体のメンバーの間にすき間(パディング)ができる理由 */
export function alignOf(t: CType): number {
  switch (t.k) {
    case 'array': return alignOf(t.of);
    case 'struct': return t.align;
    case 'void': return 1;
    default: return sizeOf(t);
  }
}

/** メンバーの並びから、それぞれの位置と全体の大きさを決める(本物の C と同じ規則) */
export function layoutStruct(st: StructType, fields: { name: string; ty: CType }[]) {
  let off = 0, align = 1;
  const out: Field[] = [];
  for (const f of fields) {
    const a = alignOf(f.ty);
    off = Math.ceil(off / a) * a;
    out.push({ name: f.name, ty: f.ty, offset: off });
    off += sizeOf(f.ty);
    align = Math.max(align, a);
  }
  st.fields = out;
  st.align = align;
  st.size = Math.max(1, Math.ceil(off / align) * align);
}

/** 中身の決まっていない構造体を含むか(配列の要素も見る) */
export function isIncomplete(t: CType): boolean {
  if (t.k === 'array') return isIncomplete(t.of);
  return t.k === 'struct' && t.fields === null;
}

export const isInt = (t: CType) => t.k === 'int';
export const isArith = (t: CType) => t.k === 'int' || t.k === 'double';
export const isPtrLike = (t: CType) => t.k === 'ptr' || t.k === 'array';
export const isScalar = (t: CType) => isArith(t) || t.k === 'ptr';

/** 配列は式の中ではポインタとして振る舞う */
export function decay(t: CType): CType {
  if (t.k === 'array') return ptrTo(t.of);
  if (t.k === 'func') return ptrTo(t);
  return t;
}

export function typeName(t: CType): string {
  switch (t.k) {
    case 'int':
      if (t.bool) return 'bool';
      return (t.unsigned ? 'unsigned ' : '') + ({ 1: 'char', 2: 'short', 4: 'int', 8: 'long' } as const)[t.size];
    case 'double': return 'double';
    case 'void': return 'void';
    case 'ptr': return t.to.k === 'func' ? '関数ポインタ' : `${typeName(t.to)} *`;
    case 'array': return `${typeName(t.of)}[${t.len ?? ''}]`;
    case 'func': return `${typeName(t.ret)}(${t.params.map(typeName).join(', ')})`;
    case 'struct': return t.alias ?? (t.tag ? `struct ${t.tag}` : 'struct { … }');
  }
}

/** 算術変換。int より小さい整数は int に上げ、片方が double なら double */
export function arithResult(a: CType, b: CType): CType {
  if (a.k === 'double' || b.k === 'double') return T.double;
  const sa = a.k === 'int' ? Math.max(a.size, 4) : 4;
  const sb = b.k === 'int' ? Math.max(b.size, 4) : 4;
  const size = Math.max(sa, sb) as 4 | 8;
  const unsigned = (a.k === 'int' && a.unsigned && a.size >= size && !a.bool) || (b.k === 'int' && b.unsigned && b.size >= size && !b.bool);
  return { k: 'int', size, unsigned };
}

export function promote(t: CType): CType {
  if (t.k === 'int' && t.size < 4) return T.int;
  return t;
}

export function sameType(a: CType, b: CType): boolean {
  if (a.k !== b.k) return false;
  if (a.k === 'int' && b.k === 'int') return a.size === b.size && a.unsigned === b.unsigned;
  if (a.k === 'ptr' && b.k === 'ptr') return sameType(a.to, b.to);
  if (a.k === 'array' && b.k === 'array') return sameType(a.of, b.of) && a.len === b.len;
  if (a.k === 'struct') return a === b;
  return true;
}

/** 整数を型の幅に切り詰める(2 の補数で折り返す) */
export function wrapInt(v: number, t: CType): number {
  if (t.k !== 'int') return v;
  if (t.bool) return v ? 1 : 0;
  if (!Number.isFinite(v)) return 0;
  v = Math.trunc(v);
  if (t.size === 8) {
    // 8 バイト整数は JS の数で扱える範囲(±2^53)だけを正確に扱う
    if (t.unsigned && v < 0) return Number(BigInt.asUintN(64, BigInt(v)));
    return v;
  }
  const bits = t.size * 8;
  const mod = 2 ** bits;
  let r = ((v % mod) + mod) % mod;
  if (!t.unsigned && r >= mod / 2) r -= mod;
  return r;
}

export function intRange(t: CType): [number, number] {
  if (t.k !== 'int') return [-Infinity, Infinity];
  if (t.size === 8) return t.unsigned ? [0, Number.MAX_SAFE_INTEGER] : [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER];
  const bits = t.size * 8;
  return t.unsigned ? [0, 2 ** bits - 1] : [-(2 ** (bits - 1)), 2 ** (bits - 1) - 1];
}
