// 「自由に書く」で読み込める例
import { C, r, src } from './util';

export const EXAMPLES: { title: string; code: string; stdin?: string }[] = [
  {
    title: 'はじめの一歩',
    code: C(r`
      int n = 5;
      for (int i = 1; i <= n; i++) {
          printf("%d の 2 乗は %d\n", i, i * i);
      }
    `),
  },
  {
    title: '入力を読む',
    code: C(r`
      int a, b;
      scanf("%d %d", &a, &b);
      printf("合計 %d\n", a + b);
    `),
    stdin: '3 4',
  },
  {
    title: 'ポインタの矢印',
    code: C(r`
      int a[3] = {10, 20, 30};
      int *p = a;
      p++;
      *p = 99;
      printf("%d %d %d\n", a[0], a[1], a[2]);
    `),
  },
  {
    title: '配列の範囲外(わざと誤り)',
    code: C(r`
      int a[3] = {1, 2, 3};
      for (int i = 0; i <= 3; i++) {
          printf("%d\n", a[i]);
      }
    `),
  },
  {
    title: 'malloc の返し忘れ(わざと誤り)',
    code: C(r`
      int *p = malloc(sizeof(int) * 4);
      for (int i = 0; i < 4; i++) p[i] = i * i;
      printf("%d\n", p[3]);
    `, ['stdio.h', 'stdlib.h']),
  },
  {
    title: '再帰の呼び出し',
    code: src(r`
      #include <stdio.h>

      int fib(int n) {
          if (n < 2) return n;
          return fib(n - 1) + fib(n - 2);
      }

      int main(void) {
          printf("%d\n", fib(5));
          return 0;
      }
    `),
  },
];

export interface Challenge {
  id: string;
  title: string;
  level: string;
  spec: string;
  sampleIn?: string;
  sampleOut: string;
  files?: Record<string, string>;
  starter: string;
}

/** 自分の頭で設計して白紙から書いてみる「お題・改造チャレンジ集」 */
export const CHALLENGES: Challenge[] = [
  {
    id: 'calc',
    title: '繰り返し使える簡易電卓',
    level: '本編「繰り返し」まで',
    spec: '「数値 演算子 数値」（例: 12 + 5）を EOF まで繰り返し読み、+ - * / の結果を 1 行ずつ表示します。0 で割るときは「0 では割れません」と出してください。',
    sampleIn: '12 + 5\n10 / 0\n7 * 6\n',
    sampleOut: '17\n0 では割れません\n42\n',
    starter: src(r`
      #include <stdio.h>

      int main(void) {
          // 1. 入力の受け取り方を決める
          // 2. 演算子で分岐し、0 除算を防ぐ
          return 0;
      }
    `),
  },
  {
    id: 'longest',
    title: '最長行と行数を調べる（wc 改造）',
    level: '本編「配列と文字列」まで',
    spec: '複数行のテキストを EOF まで読み、総行数と「最も長い行の文字数（改行除く）」を表示してください。',
    sampleIn: 'hello\nC language\nok\n',
    sampleOut: 'lines=3 max=10\n',
    starter: src(r`
      #include <stdio.h>
      #include <string.h>

      int main(void) {
          // fgets で 1 行ずつ読み、長さを比べる
          return 0;
      }
    `),
  },
  {
    id: 'ledger',
    title: 'ファイルから集計する簡易家計簿',
    level: '在庫管理コース単元 6 まで',
    spec: '仮想ファイル ledger.txt（「項目 金額」が複数行）を開いて読み込み、合計金額と最高額の項目を表示してください。',
    sampleOut: 'total=2450 max=book(1500)\n',
    files: { 'ledger.txt': 'coffee 450\nbook 1500\nlunch 500\n' },
    starter: src(r`
      #include <stdio.h>
      #include <string.h>

      int main(void) {
          // fopen("ledger.txt", "r") で開き、構造体や変数で集計して fclose する
          return 0;
      }
    `),
  },
  {
    id: 'bitflags',
    title: '8 ビットの LED 状態管理（マイコン風）',
    level: '本編「関数」まで',
    spec: 'unsigned int flags = 0; に対し、コマンド「on 番号」「off 番号」「show」を処理してください（番号は 0〜7）。show では 7 番から 0 番までの ON/OFF を 1/0 で 8 文字表示します。',
    sampleIn: 'on 0\non 3\nshow\noff 0\nshow\n',
    sampleOut: '00001001\n00001000\n',
    starter: src(r`
      #include <stdio.h>
      #include <string.h>

      int main(void) {
          // ビット演算（|, &, ~, <<, >>）で 1 ビットずつ立てたり消したりする
          return 0;
      }
    `),
  },
];
