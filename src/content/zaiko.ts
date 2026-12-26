// 作品コース「在庫管理ツール」。ターミナルでコマンドを打って在庫を出し入れする道具を、少しずつ育てる。
// 単元 3 で構造体を入れ、後の単元で malloc とファイル保存に進む
import type { Course } from './types';
import { C, r, src } from './util';

const L = (...s: string[]) => s.join('\n');
const IOS = ['stdio.h', 'string.h'];

/** 単元 3 以降で使う品物の型 */
const ITEM = src(r`
  typedef struct {
      char name[16];
      int qty;
      int price;
  } Item;
`);
const HEAD = '#include <stdio.h>\n#include <string.h>\n\n';

/** 単元 4 以降で使う、名前で品物を探す関数 */
const FIND = src(r`
  int find(const Item *items, int count, const char *name) {
      for (int i = 0; i < count; i++) {
          if (strcmp(items[i].name, name) == 0) return i;
      }
      return -1;
  }
`);

const LOAD = src(r`
  int load(Item *items, int max) {
      FILE *fp = fopen("stock.txt", "r");
      if (fp == NULL) return 0;
      int count = 0;
      while (count < max && fscanf(fp, "%15s %d %d", items[count].name, &items[count].qty, &items[count].price) == 3) {
          count++;
      }
      fclose(fp);
      return count;
  }
`);

const SAVE = src(r`
  void save(const Item *items, int count) {
      FILE *fp = fopen("stock.txt", "w");
      if (fp == NULL) return;
      for (int i = 0; i < count; i++) {
          fprintf(fp, "%s %d %d\n", items[i].name, items[i].qty, items[i].price);
      }
      fclose(fp);
  }
`);

// 道具の main。命令の枝(8 文字下げの "} else if ..." から始まる行)を差し込んで、単元ごとの版を作る
const ADD_PLAIN = L(
  '            Item *it = &items[count];',
  '            scanf("%15s %d %d", it->name, &it->qty, &it->price);',
  '            count++;',
  '',
);
const ADD_MERGE = L(
  '            int qty, price;',
  '            scanf("%15s %d %d", name, &qty, &price);',
  '            int i = find(items, count, name);',
  '            if (i == -1) {',
  '                strcpy(items[count].name, name);',
  '                items[count].qty = qty;',
  '                items[count].price = price;',
  '                count++;',
  '            } else {',
  '                items[i].qty += qty;',
  '            }',
  '',
);
const INOUT = L(
  '        } else if (strcmp(cmd, "in") == 0) {',
  '            scanf("%15s %d", name, &n);',
  '            int i = find(items, count, name);',
  '            if (i == -1) printf("no such item: %s\\n", name);',
  '            else items[i].qty += n;',
  '        } else if (strcmp(cmd, "out") == 0) {',
  '            scanf("%15s %d", name, &n);',
  '            int i = find(items, count, name);',
  '            if (i == -1) printf("no such item: %s\\n", name);',
  '            else if (items[i].qty < n) printf("not enough: %s %d\\n", name, items[i].qty);',
  '            else items[i].qty -= n;',
  '',
);
const DEL_ONLY = L(
  '        } else if (strcmp(cmd, "del") == 0) {',
  '            scanf("%15s", name);',
  '            int i = find(items, count, name);',
  '            if (i == -1) {',
  '                printf("no such item: %s\\n", name);',
  '            } else {',
  '                for (int j = i; j < count - 1; j++) items[j] = items[j + 1];',
  '                count--;',
  '            }',
  '',
);
const DEL_REPORT = DEL_ONLY + L(
  '        } else if (strcmp(cmd, "report") == 0) {',
  '            int total = 0;',
  '            for (int i = 0; i < count; i++) total += items[i].qty * items[i].price;',
  '            printf("total %d\\n", total);',
  '            for (int i = 0; i < count; i++) {',
  '                if (items[i].qty < 10) printf("low: %s\\n", items[i].name);',
  '            }',
  '',
);
const SAVE_CMD = L(
  '        } else if (strcmp(cmd, "save") == 0) {',
  '            save(items, count);',
  '            printf("saved %d\\n", count);',
  '',
);

function toolMain(o: { load?: boolean; add?: string; extra?: string; quit?: string; vars?: boolean }): string {
  return L(
    'int main(void) {',
    '    Item items[10];',
    o.load ? '    int count = load(items, 10);' : '    int count = 0;',
    '    char cmd[16];',
    ...(o.vars === false ? [] : ['    char name[16];', '    int n;']),
    '    while (scanf("%15s", cmd) == 1) {',
    '        if (strcmp(cmd, "add") == 0) {',
  ) + '\n' + (o.add ?? ADD_PLAIN) + L(
    '        } else if (strcmp(cmd, "list") == 0) {',
    '            for (int i = 0; i < count; i++) {',
    '                printf("%-10s %5d %5d\\n", items[i].name, items[i].qty, items[i].price);',
    '            }',
  ) + '\n' + (o.extra ?? '') + L(
    '        } else if (strcmp(cmd, "quit") == 0) {',
  ) + '\n' + (o.quit ?? '') + L(
    '            break;',
    '        }',
    '    }',
    '    return 0;',
    '}',
    '',
  );
}
const TOOL_MAIN = (extra: string, add = ADD_PLAIN) => toolMain({ extra, add });
const SAVE_MAIN = toolMain({ load: true, extra: SAVE_CMD, vars: false });
const FINAL_MAIN = (del: string, quit: string) => toolMain({ load: true, extra: del, quit });

export const ZAIKO: Course = {
  id: 'zaiko',
  title: '作品: 在庫管理ツール',
  summary: 'add や list のコマンドで在庫を出し入れする道具を作ります。本編の「配列」まで終えると取り組めます。単元 3 からは「ポインタ」も使い、構造体で品物をまとめます。単元 5 で realloc を、単元 6 でファイルへの保存を使い、最後は起動のたびに在庫を読み戻す道具に仕上げます。',
  units: [
    {
      id: 'stock', title: '在庫表を出す',
      summary: '品物の名前と個数を配列に入れ、幅をそろえた表にして出します。',
      kcs: ['printfwidth'],
      lessons: [{
        id: 'l1', title: '表の形にそろえる',
        steps: [
          {
            kind: 'read', title: '幅を決めて出す',
            body: L(
              'このコースでは、文房具の在庫を管理する小さな道具を作ります。最初は、在庫を表にして見せるところからです。',
              '',
              '- `%5d` は「5 文字分の幅で、右に寄せて」出します。数が短いときは左に空白が入ります。',
              '- `%-10s` のように `-` を付けると左に寄せます。名前の後ろに空白が入り、次の列の位置がそろいます。',
              '- 名前と個数は、同じ番号で 2 つの配列に入れておきます。`names[1]` の個数は `qty[1]` です。',
            ),
            example: C(r`
              // 1. 品物の名前と個数を、同じ番号で並べておく
              char *names[3] = {"pen", "notebook", "tape"};
              int qty[3] = {12, 5, 30};
              // 2. 見出しを、中身と同じ幅で出す
              printf("%-10s %5s\n", "name", "qty");
              // 3. 1 行に 1 品ずつ、幅をそろえて出す
              for (int i = 0; i < 3; i++) {
                  printf("%-10s %5d\n", names[i], qty[i]);
              }
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'stock-p1', type: 'predict', kcs: ['printfwidth'],
              prompt: '出力を予測してください。空白の数まで書きます(`[` と `]` は、幅の見当を付けやすくするためのものです)。',
              params: { n: [1, 999], m: [1, 99] },
              code: C(r`
                printf("[%-6s][%4d]\n", "ink", $n);
                printf("[%3d][%-3d]\n", $m, $m);
              `),
            },
          },
          {
            kind: 'problem', problem: {
              id: 'stock-c1', type: 'choice', kcs: ['printfwidth'],
              prompt: '名前の長さがばらばらでも、個数の列の位置をそろえたいとします。名前に使う書式はどれですか。',
              choices: [
                { text: '%s', why: '幅を決めないので、名前の長さだけ次の列がずれます。' },
                { text: '%10s', why: '幅はそろいますが、右に寄るので名前の前に空白が入ります。表としては読みにくくなります。' },
                { text: '%-10s', why: 'そのとおりです。左に寄せて、足りない分を名前の後ろの空白で埋めます。' },
              ],
              answer: 2,
            },
          },
          {
            kind: 'problem', problem: {
              id: 'stock-f1', type: 'fill', kcs: ['printfwidth', 'array'],
              prompt: '在庫表の最後に、個数の合計を `total` の行として出します。空欄を埋めてください。',
              code: C(r`
                char *names[3] = {"pen", "notebook", "tape"};
                int qty[3] = {12, 5, 30};
                int total = 0;
                for (int i = 0; i < 3; i++) {
                    printf("%-10s %5d\n", names[i], qty[i]);
                    total += ___;
                }
                printf("___\n", "total", total);
              `),
              answers: ['qty[i]', '%-10s %5d'],
              tests: [{}],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'stock-w1', type: 'write', kcs: ['printfwidth', 'array'],
              prompt: L(
                '最初に品物の数 n、続いて「名前 個数」が n 行入力されます。在庫表を、見出しの行と一緒に出してください。',
                '',
                '- 見出しは `%-10s %5s` で `name` と `qty`、中身は `%-10s %5d` で出します。',
                '- 名前は 15 文字まで、品物は 10 個までです。',
              ),
              starter: C(r`
                int n;
                char names[10][16];
                int qty[10];
                scanf("%d", &n);
              `),
              solution: C(r`
                int n;
                char names[10][16];
                int qty[10];
                scanf("%d", &n);
                for (int i = 0; i < n; i++) {
                    scanf("%15s %d", names[i], &qty[i]);
                }
                printf("%-10s %5s\n", "name", "qty");
                for (int i = 0; i < n; i++) {
                    printf("%-10s %5d\n", names[i], qty[i]);
                }
              `),
              tests: [{ stdin: '3\npen 12\nnotebook 5\ntape 30\n' }, { stdin: '1\neraser 140\n' }, { stdin: '4\na 1\nbb 22\nccc 333\ndddd 4444\n', hidden: true }],
              hints: [
                '読むループと出すループを分けると考えやすくなります。',
                '`names[i]` はそれだけで文字の配列の先頭を表すので、scanf で `&` は要りません。個数のほうは `&qty[i]` です。',
              ],
            },
          },
        ],
      }],
      check: [{
        id: 'stock-k1', type: 'write', kcs: ['printfwidth', 'array'],
        prompt: L(
          '最初に品物の数 n、続いて「名前 個数」が n 行入力されます。在庫表を出し、最後に個数の合計を `total` の行として出してください。',
          '',
          '- 見出しはなしで、どの行も `%-10s %5d` の形です。',
        ),
        starter: C(r`
          int n;
          char names[10][16];
          int qty[10];
          scanf("%d", &n);
        `),
        solution: C(r`
          int n;
          char names[10][16];
          int qty[10];
          int total = 0;
          scanf("%d", &n);
          for (int i = 0; i < n; i++) {
              scanf("%15s %d", names[i], &qty[i]);
          }
          for (int i = 0; i < n; i++) {
              printf("%-10s %5d\n", names[i], qty[i]);
              total += qty[i];
          }
          printf("%-10s %5d\n", "total", total);
        `),
        tests: [{ stdin: '3\npen 12\nnotebook 5\ntape 30\n' }, { stdin: '1\nclip 7\n' }, { stdin: '2\nx 1000\ny 2000\n', hidden: true }],
        hints: ['合計は、出すループの中で一緒に足していけます。'],
      }],
    },
    {
      id: 'commands', title: 'コマンドを読む',
      summary: '「add pen 12」や「list」のような命令を読み、命令ごとに動きを分けます。',
      kcs: ['cmdloop'],
      lessons: [{
        id: 'l1', title: '命令で動きを分ける',
        steps: [
          {
            kind: 'read', title: '読んで、比べて、分ける',
            body: L(
              '道具らしくするために、使う人が命令(コマンド)を打てるようにします。',
              '',
              '- `scanf("%15s", cmd)` で、まず命令の 1 語だけを読みます。命令によって、続きに何が来るかが違うからです。',
              '- `scanf` は読めた数を返します。入力が終わると 1 にならないので、`while (scanf(...) == 1)` で「読める間くり返す」と書けます。',
              '- 文字列が同じかは `strcmp(cmd, "add") == 0` で比べます。`cmd == "add"` はアドレスを比べるので、中身が同じでも成り立ちません。',
              '- `add` のときだけ、続けて名前と個数を読みます。新しい品物は、いまの品物の数 `count` の位置に入れてから `count` を 1 増やします。',
            ),
            example: C(r`
              char names[10][16];
              int qty[10];
              int count = 0;
              char cmd[16];
              // 1. 命令を 1 語読む。読めなくなったら(入力の終わり)止まる
              while (scanf("%15s", cmd) == 1) {
                  // 2. どの命令かで分ける
                  if (strcmp(cmd, "add") == 0) {
                      // 3. add の続き(名前と個数)を読み、末尾に足す
                      scanf("%15s %d", names[count], &qty[count]);
                      count++;
                  } else if (strcmp(cmd, "list") == 0) {
                      for (int i = 0; i < count; i++) printf("%-10s %5d\n", names[i], qty[i]);
                  } else if (strcmp(cmd, "quit") == 0) {
                      break;
                  } else {
                      printf("unknown: %s\n", cmd);
                  }
              }
              printf("bye\n");
            `, IOS),
            stdin: 'add pen 12\nadd tape 30\nlist\nsell\nquit\n',
          },
          {
            kind: 'problem', problem: {
              id: 'commands-p1', type: 'predict', kcs: ['cmdloop'],
              prompt: '入力を読んだときの出力を予測してください。',
              params: { w: ['add a 3\nlist\nquit\nlist\n', 'list\nadd b 5\nhi\nlist\n', 'add c 1\nadd d 2\nquit\nadd e 3\n'] },
              code: C(r`
                char names[10][16];
                int qty[10];
                int count = 0;
                char cmd[16];
                while (scanf("%15s", cmd) == 1) {
                    if (strcmp(cmd, "add") == 0) {
                        scanf("%15s %d", names[count], &qty[count]);
                        count++;
                    } else if (strcmp(cmd, "list") == 0) {
                        printf("%d items\n", count);
                    } else if (strcmp(cmd, "quit") == 0) {
                        break;
                    } else {
                        printf("?\n");
                    }
                }
                printf("end %d\n", count);
              `, IOS),
              stdin: '$w',
            },
          },
          {
            kind: 'problem', problem: {
              id: 'commands-c1', type: 'choice', kcs: ['cmdloop', 'string'],
              prompt: '`if (cmd == "add")` と書くと、`add` と打っても中に入りません。なぜですか。',
              choices: [
                { text: 'cmd の最後に改行が入っているから', why: '`%s` は空白や改行の手前で止まるので、cmd に改行は入りません。' },
                { text: '`==` は文字列の中身ではなく、置き場所(アドレス)を比べるから', why: 'そのとおりです。cmd の配列と "add" の文字列は別の場所にあります。中身は `strcmp(cmd, "add") == 0` で比べます。' },
                { text: '`"add"` は 3 文字だが cmd は 16 文字の配列だから', why: '大きさの違いが理由ではありません。strcmp なら、`\\0` までの中身だけを比べます。' },
              ],
              answer: 1,
            },
          },
          {
            kind: 'problem', problem: {
              id: 'commands-s1', type: 'parsons', kcs: ['cmdloop'],
              prompt: '命令を読む繰り返しの中身を作ります。`add` で品物を足し、`quit` で止まります。行を並べてください。使わない行が 2 つあります。',
              before: src(r`
                #include <stdio.h>
                #include <string.h>

                int main(void) {
                    char names[10][16];
                    int qty[10];
                    int count = 0;
                    char cmd[16];
                    while (scanf("%15s", cmd) == 1) {
              `).replace(/\n$/, ''),
              after: L('    }', '    printf("%d items\\n", count);', '    return 0;', '}'),
              lines: [
                '        if (strcmp(cmd, "add") == 0) {',
                '            scanf("%15s %d", names[count], &qty[count]);',
                '            count++;',
                '        } else if (strcmp(cmd, "quit") == 0) {',
                '            break;',
                '        }',
              ],
              distractors: ['            count = 0;', '            continue;'],
              tests: [{ stdin: 'add pen 1\nadd ink 2\nquit\nadd x 9\n' }, { stdin: 'quit\n' }, { stdin: 'add a 1\nadd b 2\nadd c 3\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'commands-w1', type: 'write', kcs: ['cmdloop'],
              prompt: L(
                '命令 `total` を足してください。打つと、全部の品物の個数の合計を `total 42` の形で出します。',
                '',
                'ほかの命令(add・list・quit)の動きは変えません。',
              ),
              starter: C(r`
                char names[10][16];
                int qty[10];
                int count = 0;
                char cmd[16];
                while (scanf("%15s", cmd) == 1) {
                    if (strcmp(cmd, "add") == 0) {
                        scanf("%15s %d", names[count], &qty[count]);
                        count++;
                    } else if (strcmp(cmd, "list") == 0) {
                        for (int i = 0; i < count; i++) printf("%-10s %5d\n", names[i], qty[i]);
                    } else if (strcmp(cmd, "quit") == 0) {
                        break;
                    } else {
                        printf("unknown: %s\n", cmd);
                    }
                }
              `, IOS),
              solution: C(r`
                char names[10][16];
                int qty[10];
                int count = 0;
                char cmd[16];
                while (scanf("%15s", cmd) == 1) {
                    if (strcmp(cmd, "add") == 0) {
                        scanf("%15s %d", names[count], &qty[count]);
                        count++;
                    } else if (strcmp(cmd, "list") == 0) {
                        for (int i = 0; i < count; i++) printf("%-10s %5d\n", names[i], qty[i]);
                    } else if (strcmp(cmd, "total") == 0) {
                        int total = 0;
                        for (int i = 0; i < count; i++) total += qty[i];
                        printf("total %d\n", total);
                    } else if (strcmp(cmd, "quit") == 0) {
                        break;
                    } else {
                        printf("unknown: %s\n", cmd);
                    }
                }
              `, IOS),
              tests: [
                { stdin: 'add pen 12\nadd tape 30\ntotal\nquit\n' },
                { stdin: 'total\nadd a 5\ntotal\n' },
                { stdin: 'add x 1\nadd y 2\nadd z 3\nlist\ntotal\nsell\nquit\ntotal\n', hidden: true },
              ],
              hints: [
                '`else if (strcmp(cmd, "total") == 0) { ... }` を、ほかの命令と同じ並びに 1 つ足します。',
                '合計を入れる変数は、命令のたびに 0 から数え直すよう、その枝の中で作ります。',
              ],
            },
          },
        ],
      }],
      check: [{
        id: 'commands-k1', type: 'write', kcs: ['cmdloop'],
        prompt: L(
          '命令を読む繰り返しを作ってください。命令は次の 3 つです。',
          '',
          '- `add 名前 個数`: 品物を末尾に足す(何も出さない)',
          '- `list`: 品物を 1 行ずつ、`1: pen 12` のように番号(1 から)・名前・個数を空白 1 つで区切って出す',
          '- `quit`: 繰り返しを終える',
          '',
          'ほかの語が来たら `unknown: 語` と出します。最後に `bye` と出してください。',
        ),
        starter: C(r`
          char names[10][16];
          int qty[10];
          int count = 0;
          char cmd[16];
          printf("bye\n");
        `, IOS),
        solution: C(r`
          char names[10][16];
          int qty[10];
          int count = 0;
          char cmd[16];
          while (scanf("%15s", cmd) == 1) {
              if (strcmp(cmd, "add") == 0) {
                  scanf("%15s %d", names[count], &qty[count]);
                  count++;
              } else if (strcmp(cmd, "list") == 0) {
                  for (int i = 0; i < count; i++) printf("%d: %s %d\n", i + 1, names[i], qty[i]);
              } else if (strcmp(cmd, "quit") == 0) {
                  break;
              } else {
                  printf("unknown: %s\n", cmd);
              }
          }
          printf("bye\n");
        `, IOS),
        tests: [
          { stdin: 'add pen 12\nadd tape 30\nlist\nquit\n' },
          { stdin: 'hello\nlist\nadd a 1\nlist\n' },
          { stdin: 'add x 5\nquit\nlist\n', hidden: true },
        ],
        hints: ['例題と同じ形です。list の出し方だけが違います。番号は `i + 1` です。'],
      }],
    },
    {
      id: 'structs', title: '構造体にまとめる',
      summary: '名前・個数・値段を 1 つの「品物」の型にまとめ、配列やポインタで扱います。',
      kcs: ['struct', 'structptr'],
      lessons: [
        {
          id: 'l1', title: '品物を 1 つの型に',
          steps: [
            {
              kind: 'read', title: '別々の配列の困りごと',
              body: L(
                '在庫に値段も持たせたいとします。いまの作りでは、配列がもう 1 つ増えます。',
                '',
                '- 品物を足す・消す・並べ替えるたびに、3 つの配列を同じように動かす必要があります。1 つでも忘れると、名前と値段の組がずれます。',
                '- 関数に「品物 1 つ」を渡したくても、3 つの値を別々に渡すことになります。',
                '',
                '下の例は、2 番目と 3 番目の品物を入れ替えています。値段の入れ替えを忘れたので、tape の値段がおかしくなっています。',
              ),
              example: C(r`
                char names[3][16] = {"pen", "notebook", "tape"};
                int qty[3] = {12, 5, 30};
                int price[3] = {80, 150, 120};
                // 1 番と 2 番を入れ替える。名前と個数は入れ替えた
                char tmp[16];
                strcpy(tmp, names[1]); strcpy(names[1], names[2]); strcpy(names[2], tmp);
                int t = qty[1]; qty[1] = qty[2]; qty[2] = t;
                // price の入れ替えを忘れている
                for (int i = 0; i < 3; i++) printf("%-10s %5d %5d\n", names[i], qty[i], price[i]);
              `, IOS),
            },
            {
              kind: 'read', title: '構造体',
              body: L(
                '構造体(struct)は、いくつかの値を 1 つにまとめた型です。',
                '',
                '- `typedef struct { ... } Item;` で、`Item` という型を作ります。中の `name`・`qty`・`price` をメンバーと呼びます。',
                '- `Item items[3];` は品物 3 つ分の配列です。`items[1].qty` のように、`.` でメンバーを取り出します。',
                '- 構造体を指すポインタからメンバーを取り出すときは `->` を使います。`it->qty` は `(*it).qty` と同じ意味です。',
                '- 関数には `&items[i]` のようにアドレスを渡すのがふつうです。中身を丸ごと写さずに済み、関数の中で書き換えることもできます。読むだけなら `const` を付けます。',
                '',
                'ステップ実行でメモリ図を見ると、`items` の中に `[0].name`・`[0].qty`・`[0].price` の順でマスが並んでいます。構造体は、メンバーを決まった順に並べた 1 つの箱です。',
              ),
              example: HEAD + ITEM + '\n' + src(r`
                // 2. 品物 1 つを出す。ポインタで受け取り、-> でメンバーを読む
                void print_item(const Item *it) {
                    printf("%-10s %5d %5d\n", it->name, it->qty, it->price);
                }

                int main(void) {
                    // 1. 構造体の配列。{ } の中は、メンバーを書いた順に並べる
                    Item items[3] = {
                        {"pen", 12, 80},
                        {"notebook", 5, 150},
                        {"tape", 30, 120},
                    };
                    // 3. 入れ替えは、品物 1 つ分を丸ごと動かせば済む
                    Item t = items[1];
                    items[1] = items[2];
                    items[2] = t;
                    for (int i = 0; i < 3; i++) print_item(&items[i]);
                    return 0;
                }
              `),
            },
            {
              kind: 'problem', problem: {
                id: 'structs-c1', type: 'choice', kcs: ['structptr'],
                prompt: '`Item *p = &items[0];` のとき、p の指す品物の個数を表すのはどれですか。',
                choices: [
                  { text: 'p.qty', why: 'p は構造体ではなくポインタなので、`.` は使えません。' },
                  { text: 'p->qty', why: 'そのとおりです。`(*p).qty` と書いても同じです。' },
                  { text: '*p.qty', why: '`.` のほうが `*` より先に結び付くので、`*(p.qty)` の意味になってしまいます。括弧を付けて `(*p).qty` なら正しくなります。' },
                ],
                answer: 1,
              },
            },
            {
              kind: 'problem', problem: {
                id: 'structs-f1', type: 'fill', kcs: ['structptr', 'struct'],
                prompt: '番号 i と個数 n を読み、`restock` で i 番目の品物の個数を n だけ増やします。空欄を埋めてください。',
                code: HEAD + ITEM + '\n' + src(r`
                  void restock(Item *it, int n) {
                      ___ += n;
                  }

                  int main(void) {
                      Item items[2] = {{"pen", 12, 80}, {"tape", 30, 120}};
                      int i, n;
                      scanf("%d %d", &i, &n);
                      restock(___, n);
                      printf("%s %d\n", items[i].name, items[i].qty);
                      return 0;
                  }
                `),
                answers: ['it->qty', '&items[i]'],
                tests: [{ stdin: '0 5' }, { stdin: '1 100' }, { stdin: '1 0', hidden: true }],
              },
            },
          ],
        },
        {
          id: 'l2', title: '代入は中身を写す',
          steps: [
            {
              kind: 'read', title: 'コピーとポインタ',
              body: L(
                '構造体は `=` で丸ごと代入できます(配列はできないのと違います)。',
                '',
                '- `Item b = a;` は、a のメンバーを全部 b に写します。写した後の a と b は別の箱なので、b を変えても a は変わりません。',
                '- 関数の引数に構造体をそのまま渡したときも同じで、関数の中にあるのは写しです。',
                '- 元の品物を変えたいときは、ポインタで指して `->` で書き換えます。',
                '',
                'ステップ実行で、a と b が別々の箱として並び、p の矢印が a を指すのを確かめてください。',
              ),
              example: HEAD + ITEM + '\n' + src(r`
                // 2. 写しを受け取るので、元の品物は変わらない
                void clear_copy(Item it) {
                    it.qty = 0;
                }

                // 3. ポインタで受け取るので、元の品物が変わる
                void clear(Item *it) {
                    it->qty = 0;
                }

                int main(void) {
                    Item a = {"pen", 12, 80};
                    // 1. b は a の写し。b を変えても a はそのまま
                    Item b = a;
                    b.qty = 99;
                    clear_copy(a);
                    printf("%d %d\n", a.qty, b.qty);
                    Item *p = &a;
                    clear(p);
                    printf("%d %d\n", a.qty, b.qty);
                    return 0;
                }
              `),
            },
            {
              kind: 'problem', problem: {
                id: 'structs-p1', type: 'predict', kcs: ['struct', 'structptr'],
                prompt: '出力を予測してください。',
                params: { n: [2, 9], m: [10, 40] },
                code: HEAD + ITEM + '\n' + src(r`
                  int main(void) {
                      Item a = {"ink", $n, $m};
                      Item b = a;
                      b.qty += 3;
                      Item *p = &a;
                      p->qty *= 2;
                      printf("%d %d\n", a.qty, b.qty);
                      return 0;
                  }
                `),
              },
            },
            {
              kind: 'problem', problem: {
                id: 'structs-p2', type: 'predict', kcs: ['struct', 'byvalue'],
                prompt: '出力を予測してください。関数に何が渡るかに注意します。',
                params: { n: [3, 20] },
                code: HEAD + ITEM + '\n' + src(r`
                  void sell(Item it, int n) {
                      it.qty -= n;
                  }

                  void sell_p(Item *it, int n) {
                      it->qty -= n;
                  }

                  int main(void) {
                      Item a = {"tape", 30, 120};
                      sell(a, $n);
                      printf("%d\n", a.qty);
                      sell_p(&a, $n);
                      printf("%d\n", a.qty);
                      return 0;
                  }
                `),
              },
            },
            {
              kind: 'problem', problem: {
                id: 'structs-w1', type: 'write', kcs: ['struct', 'cmdloop'],
                prompt: L(
                  '前の単元の道具を、構造体の配列で書き直します。命令は次の 3 つです。',
                  '',
                  '- `add 名前 個数 値段`: 品物を末尾に足す',
                  '- `list`: 品物を `%-10s %5d %5d` の形(名前・個数・値段)で 1 行ずつ出す',
                  '- `quit`: 終える',
                ),
                starter: HEAD + ITEM + '\n' + src(r`
                  int main(void) {
                      Item items[10];
                      int count = 0;
                      char cmd[16];
                      return 0;
                  }
                `),
                solution: HEAD + ITEM + '\n' + src(r`
                  int main(void) {
                      Item items[10];
                      int count = 0;
                      char cmd[16];
                      while (scanf("%15s", cmd) == 1) {
                          if (strcmp(cmd, "add") == 0) {
                              Item *it = &items[count];
                              scanf("%15s %d %d", it->name, &it->qty, &it->price);
                              count++;
                          } else if (strcmp(cmd, "list") == 0) {
                              for (int i = 0; i < count; i++) {
                                  printf("%-10s %5d %5d\n", items[i].name, items[i].qty, items[i].price);
                              }
                          } else if (strcmp(cmd, "quit") == 0) {
                              break;
                          }
                      }
                      return 0;
                  }
                `),
                tests: [
                  { stdin: 'add pen 12 80\nadd tape 30 120\nlist\nquit\n' },
                  { stdin: 'list\nadd a 1 2\nlist\n' },
                  { stdin: 'add x 5 10\nadd y 6 20\nadd z 7 30\nlist\nquit\nlist\n', hidden: true },
                ],
                hints: [
                  'add では `scanf("%15s %d %d", items[count].name, &items[count].qty, &items[count].price);` のように、メンバーへ直接読み込めます。',
                  '`Item *it = &items[count];` と名前を付けると、`it->name` のように短く書けます。',
                ],
              },
            },
          ],
        },
      ],
      check: [
        {
          id: 'structs-k1', type: 'choice', kcs: ['struct'],
          prompt: '`Item b = a;` の後に `b.qty = 0;` としました。a.qty はどうなりますか。',
          choices: [
            { text: '0 になる。b は a の別名だから', why: '構造体の代入は別名を作るのではなく、中身を写します。' },
            { text: '元のまま。b は a の写しで、別の箱だから', why: 'そのとおりです。a も変えたいなら、ポインタで a を指して書き換えます。' },
            { text: 'コンパイルエラーになる。構造体は = で代入できないから', why: '構造体は = で丸ごと代入できます。できないのは配列です。' },
          ],
          answer: 1,
        },
        {
          id: 'structs-k2', type: 'write', kcs: ['struct', 'structptr'],
          prompt: L(
            '最初に品物の数 n、続いて「名前 個数 値段」が n 行入力されます。在庫の金額の合計(個数 × 値段 の合計)を返す関数 `total_value` を書いてください。main はそのまま使います。',
          ),
          starter: HEAD + ITEM + '\n' + src(r`
            int total_value(const Item *items, int count) {
                return 0;
            }

            int main(void) {
                Item items[10];
                int n;
                scanf("%d", &n);
                for (int i = 0; i < n; i++) scanf("%15s %d %d", items[i].name, &items[i].qty, &items[i].price);
                printf("%d\n", total_value(items, n));
                return 0;
            }
          `),
          solution: HEAD + ITEM + '\n' + src(r`
            int total_value(const Item *items, int count) {
                int sum = 0;
                for (int i = 0; i < count; i++) {
                    sum += items[i].qty * items[i].price;
                }
                return sum;
            }

            int main(void) {
                Item items[10];
                int n;
                scanf("%d", &n);
                for (int i = 0; i < n; i++) scanf("%15s %d %d", items[i].name, &items[i].qty, &items[i].price);
                printf("%d\n", total_value(items, n));
                return 0;
            }
          `),
          tests: [{ stdin: '3\npen 12 80\nnotebook 5 150\ntape 30 120\n' }, { stdin: '1\nclip 7 3\n' }, { stdin: '2\nx 0 500\ny 4 25\n', hidden: true }],
          hints: ['配列を受け取った関数の中でも、`items[i].qty` のように添字と `.` で読めます。'],
        },
      ],
    },
    {
      id: 'search', title: '検索と入出庫',
      summary: '名前で品物を探す関数を作り、in と out の命令で個数を増やしたり減らしたりします。',
      kcs: ['linsearch', 'cmdloop'],
      lessons: [{
        id: 'l1', title: '名前で探す',
        steps: [
          {
            kind: 'read', title: '見つけた位置を返す',
            body: L(
              '「tape を 5 個出庫」のように、品物は名前で指定されます。まず、名前から配列の何番目かを探す関数を作ります。',
              '',
              '- 先頭から 1 つずつ `strcmp` で比べ、同じ名前があればその番号を返します。',
              '- 最後まで見ても無ければ `-1` を返します。0 は「0 番目にあった」という意味で使うので、「無い」の印には使えません。',
              '- 呼び出した側は、戻り値が `-1` かどうかを先に調べてから `items[i]` を使います。`-1` のまま使うと配列の外を読みます。',
            ),
            example: HEAD + ITEM + '\n' + FIND + '\n' + src(r`
              int main(void) {
                  Item items[3] = {{"pen", 12, 80}, {"notebook", 5, 150}, {"tape", 30, 120}};
                  // 1. 見つかれば番号、無ければ -1 が返る
                  int i = find(items, 3, "tape");
                  int j = find(items, 3, "glue");
                  printf("%d %d\n", i, j);
                  // 2. -1 でないことを確かめてから使う
                  if (i != -1) printf("%s %d\n", items[i].name, items[i].qty);
                  if (j == -1) printf("no such item: glue\n");
                  return 0;
              }
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'search-p1', type: 'predict', kcs: ['linsearch'],
              prompt: '出力を予測してください。',
              params: { s: ['ink', 'clip', 'glue', 'pen'], n: [2, 9] },
              code: HEAD + ITEM + '\n' + FIND + '\n' + src(r`
                int main(void) {
                    Item items[4] = {{"pen", 12, 80}, {"ink", 4, 300}, {"tape", 30, 120}, {"clip", 50, 5}};
                    int i = find(items, 4, "$s");
                    if (i == -1) {
                        printf("no such item\n");
                    } else {
                        items[i].qty += $n;
                        printf("%d: %s %d\n", i, items[i].name, items[i].qty);
                    }
                    return 0;
                }
              `),
            },
          },
          {
            kind: 'problem', problem: {
              id: 'search-s1', type: 'parsons', kcs: ['linsearch'],
              prompt: '`find` の中身を並べてください。名前が無いときは -1 を返します。使わない行が 2 つあります。',
              before: (HEAD + ITEM + '\n' + 'int find(const Item *items, int count, const char *name) {'),
              after: L(
                '}',
                '',
                'int main(void) {',
                '    Item items[3] = {{"pen", 12, 80}, {"ink", 4, 300}, {"tape", 30, 120}};',
                '    char name[16];',
                '    while (scanf("%15s", name) == 1) printf("%d\\n", find(items, 3, name));',
                '    return 0;',
                '}',
              ),
              lines: [
                '    for (int i = 0; i < count; i++) {',
                '        if (strcmp(items[i].name, name) == 0) {',
                '            return i;',
                '        }',
                '    }',
                '    return -1;',
              ],
              distractors: ['        return -1;', '    return 0;'],
              tests: [{ stdin: 'ink\nglue\n' }, { stdin: 'tape\npen\n' }, { stdin: 'x\npen\nink\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'search-f1', type: 'fill', kcs: ['linsearch', 'cmdloop'],
              prompt: L(
                '`名前 個数` を読むたびに出庫します。名前が無いときは `no such item: 名前`、在庫が足りないときは `not enough: 名前 今の個数` と出し、個数は変えません。空欄を埋めてください。',
              ),
              code: HEAD + ITEM + '\n' + FIND + '\n' + src(r`
                int main(void) {
                    Item items[2] = {{"pen", 12, 80}, {"tape", 30, 120}};
                    char name[16];
                    int n;
                    while (scanf("%15s %d", name, &n) == 2) {
                        int i = find(items, 2, name);
                        if (i == ___) {
                            printf("no such item: %s\n", name);
                        } else if (items[i].qty < ___) {
                            printf("not enough: %s %d\n", name, items[i].qty);
                        } else {
                            items[i].qty -= n;
                        }
                    }
                    printf("%d %d\n", items[0].qty, items[1].qty);
                    return 0;
                }
              `),
              answers: ['-1', 'n'],
              tests: [{ stdin: 'pen 5\nglue 1\n' }, { stdin: 'tape 31\ntape 30\npen 12\n' }, { stdin: 'pen 13\nink 2\npen 1\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'search-w1', type: 'write', kcs: ['linsearch', 'cmdloop'],
              prompt: L(
                '在庫の道具に、入庫と出庫の命令を足してください。',
                '',
                '- `in 名前 個数`: その品物の個数を増やす',
                '- `out 名前 個数`: その品物の個数を減らす。足りないときは `not enough: 名前 今の個数` と出し、個数は変えない',
                '- どちらも、名前が無いときは `no such item: 名前` と出す',
                '',
                'add・list・quit はそのままです。',
              ),
              starter: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN(''),
              solution: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN(INOUT),
              tests: [
                { stdin: 'add pen 12 80\nadd tape 30 120\nin pen 3\nout tape 10\nlist\nquit\n' },
                { stdin: 'add ink 2 300\nout ink 5\nin glue 1\nout glue 1\nlist\n' },
                { stdin: 'add a 1 1\nout a 1\nout a 1\nin a 9\nin b 1\nlist\nquit\nlist\n', hidden: true },
              ],
              hints: [
                'in も out も、まず `scanf("%15s %d", name, &n);` で名前と個数を読み、`int i = find(items, count, name);` で番号を探します。',
                '`i == -1` の確認を一番先に書きます。その後で個数を見て、足りるときだけ減らします。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'search-k1', type: 'choice', kcs: ['linsearch'],
          prompt: '`find` が「見つからない」ときに 0 ではなく -1 を返すのはなぜですか。',
          choices: [
            { text: '0 は「0 番目にあった」という正しい答えと区別できないから', why: 'そのとおりです。どの番号とも重ならない値を「無い」の印にします。' },
            { text: '-1 を返すと、C が自動でエラーを出してくれるから', why: '-1 は普通の int です。調べずに `items[-1]` と使えば、配列の外を読んでしまいます。' },
            { text: 'return 0 は main だけで使う決まりだから', why: 'そういう決まりはありません。どの関数でも 0 を返せます。' },
          ],
          answer: 0,
        },
        {
          id: 'search-k2', type: 'write', kcs: ['linsearch', 'cmdloop'],
          prompt: L(
            '`add` を直してください。すでにある名前を足したときは、新しい行を作らずに、その品物の個数に足します(値段は前のまま)。無い名前なら、今までどおり末尾に足します。',
          ),
          starter: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN('', ADD_PLAIN),
          solution: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN('', ADD_MERGE),
          tests: [
            { stdin: 'add pen 12 80\nadd tape 30 120\nadd pen 3 999\nlist\n' },
            { stdin: 'add a 1 10\nadd a 1 10\nadd b 2 20\nadd a 1 10\nlist\nquit\n' },
            { stdin: 'add x 5 1\nlist\nadd y 1 1\nadd x 5 2\nlist\n', hidden: true },
          ],
          hints: [
            'まず名前・個数・値段を、items に入れる前に別の変数へ読みます。',
            '`int i = find(items, count, name);` が -1 なら末尾に足し、そうでなければ `items[i].qty += qty;` です。',
          ],
        },
      ],
    },
    {
      id: 'grow', title: '品物の数を増やせるように',
      summary: 'malloc で作った配列を、足りなくなったら realloc で広げます。最後に free で返します。',
      kcs: ['realloc', 'malloc'],
      lessons: [{
        id: 'l1', title: 'realloc で広げる',
        steps: [
          {
            kind: 'read', title: '決まった大きさの配列の限界',
            body: L(
              'いまの道具は `Item items[10];` なので、11 個目を足すと配列の外に書き込みます。大きめに取っておく手もありますが、どこまで取れば足りるかは、使うまで分かりません。',
              '',
              '- 最初は小さく `malloc` で取り、何個分取ったかを `cap` に、何個使ったかを `count` に覚えます。',
              '- `count == cap` になったら、`realloc` で倍の大きさに広げます。中身は新しい領域へ写されます。',
              '- `realloc` は失敗すると `NULL` を返し、元の領域はそのまま残します。`a = realloc(a, ...)` と直接書くと、失敗したときに元の領域を指すものが無くなります。いったん `tmp` で受けます。',
              '- 使い終わったら `free` で返します。',
              '',
              'ステップ実行で、ヒープの箱が大きいものへ置き換わる様子を見てください。',
            ),
            example: C(r`
              // 1. 最初は 2 個分だけ取る
              int cap = 2;
              int count = 0;
              int *a = malloc(cap * sizeof(int));
              if (a == NULL) return 1;
              for (int v = 1; v <= 5; v++) {
                  // 2. いっぱいなら、倍に広げてから入れる
                  if (count == cap) {
                      cap *= 2;
                      int *tmp = realloc(a, cap * sizeof(int));
                      if (tmp == NULL) {
                          free(a);
                          return 1;
                      }
                      a = tmp;
                      printf("cap -> %d\n", cap);
                  }
                  a[count] = v * 10;
                  count++;
              }
              for (int i = 0; i < count; i++) printf("%d ", a[i]);
              printf("\n");
              // 3. 最後に返す
              free(a);
            `, ['stdio.h', 'stdlib.h']),
          },
          {
            kind: 'problem', problem: {
              id: 'grow-p1', type: 'predict', kcs: ['realloc'],
              prompt: '出力を予測してください。',
              params: { c: [1, 3], n: [4, 9] },
              code: C(r`
                int cap = $c;
                int count = 0;
                int *a = malloc(cap * sizeof(int));
                if (a == NULL) return 1;
                for (int v = 0; v < $n; v++) {
                    if (count == cap) {
                        cap *= 2;
                        int *tmp = realloc(a, cap * sizeof(int));
                        if (tmp == NULL) {
                            free(a);
                            return 1;
                        }
                        a = tmp;
                        printf("grow %d\n", cap);
                    }
                    a[count] = v;
                    count++;
                }
                printf("%d/%d\n", count, cap);
                free(a);
              `, ['stdio.h', 'stdlib.h']),
            },
          },
          {
            kind: 'problem', problem: {
              id: 'grow-s1', type: 'parsons', kcs: ['realloc'],
              prompt: '品物を足す前に、いっぱいなら広げる部分を並べてください。使わない行が 2 つあります。',
              before: L(
                '#include <stdio.h>',
                '#include <stdlib.h>',
                '#include <string.h>',
                '',
                ITEM.replace(/\n$/, ''),
                '',
                'int main(void) {',
                '    int cap = 1;',
                '    int count = 0;',
                '    Item *items = malloc(cap * sizeof(Item));',
                '    if (items == NULL) return 1;',
                '    Item it;',
                '    while (scanf("%15s %d %d", it.name, &it.qty, &it.price) == 3) {',
              ),
              after: L(
                '        items[count] = it;',
                '        count++;',
                '    }',
                '    for (int i = 0; i < count; i++) printf("%s %d\\n", items[i].name, items[i].qty);',
                '    printf("cap %d\\n", cap);',
                '    free(items);',
                '    return 0;',
                '}',
              ),
              lines: [
                '        if (count == cap) {',
                '            cap *= 2;',
                '            Item *tmp = realloc(items, cap * sizeof(Item));',
                '            if (tmp == NULL) { free(items); return 1; }',
                '            items = tmp;',
                '        }',
              ],
              distractors: ['            items = realloc(items, cap);', '            free(items);'],
              tests: [{ stdin: 'pen 12 80\ntape 30 120\nink 4 300\n' }, { stdin: 'a 1 1\n' }, { stdin: 'a 1 1\nb 2 2\nc 3 3\nd 4 4\ne 5 5\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'grow-f1', type: 'fill', kcs: ['realloc', 'malloc'],
              prompt: '数を読み終わるまで配列に足し、最後に合計を出します。広げる大きさと、受け直す先を埋めてください。',
              code: C(r`
                int cap = 2;
                int count = 0;
                int *a = malloc(cap * sizeof(int));
                if (a == NULL) return 1;
                int v;
                while (scanf("%d", &v) == 1) {
                    if (count == cap) {
                        cap *= 2;
                        int *tmp = realloc(a, ___ * sizeof(int));
                        if (tmp == NULL) {
                            free(a);
                            return 1;
                        }
                        ___ = tmp;
                    }
                    a[count] = v;
                    count++;
                }
                int sum = 0;
                for (int i = 0; i < count; i++) sum += a[i];
                printf("%d %d\n", count, sum);
                free(a);
              `, ['stdio.h', 'stdlib.h']),
              answers: ['cap', 'a'],
              tests: [{ stdin: '1 2 3 4 5' }, { stdin: '7' }, { stdin: '9 9 9 9 9 9 9 9 9', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'grow-w1', type: 'write', kcs: ['realloc', 'malloc', 'struct'],
              noLeak: true,
              prompt: L(
                '道具の `Item items[4];` を、malloc と realloc で広がる配列に直してください。命令(add・list・quit)の動きは変えません。',
                '',
                '- 最初は 2 個分を malloc で取ります。',
                '- add で足りなくなったら、realloc で倍に広げます。',
                '- 終わるときに free で返します。',
              ),
              starter: L(
                '#include <stdio.h>',
                '#include <stdlib.h>',
                '#include <string.h>',
                '',
              ) + ITEM + '\n' + src(r`
                int main(void) {
                    Item items[4];
                    int count = 0;
                    char cmd[16];
                    while (scanf("%15s", cmd) == 1) {
                        if (strcmp(cmd, "add") == 0) {
                            Item *it = &items[count];
                            scanf("%15s %d %d", it->name, &it->qty, &it->price);
                            count++;
                        } else if (strcmp(cmd, "list") == 0) {
                            for (int i = 0; i < count; i++) {
                                printf("%-10s %5d %5d\n", items[i].name, items[i].qty, items[i].price);
                            }
                        } else if (strcmp(cmd, "quit") == 0) {
                            break;
                        }
                    }
                    return 0;
                }
              `),
              solution: L(
                '#include <stdio.h>',
                '#include <stdlib.h>',
                '#include <string.h>',
                '',
              ) + ITEM + '\n' + src(r`
                int main(void) {
                    int cap = 2;
                    Item *items = malloc(cap * sizeof(Item));
                    if (items == NULL) return 1;
                    int count = 0;
                    char cmd[16];
                    while (scanf("%15s", cmd) == 1) {
                        if (strcmp(cmd, "add") == 0) {
                            if (count == cap) {
                                cap *= 2;
                                Item *tmp = realloc(items, cap * sizeof(Item));
                                if (tmp == NULL) {
                                    free(items);
                                    return 1;
                                }
                                items = tmp;
                            }
                            Item *it = &items[count];
                            scanf("%15s %d %d", it->name, &it->qty, &it->price);
                            count++;
                        } else if (strcmp(cmd, "list") == 0) {
                            for (int i = 0; i < count; i++) {
                                printf("%-10s %5d %5d\n", items[i].name, items[i].qty, items[i].price);
                            }
                        } else if (strcmp(cmd, "quit") == 0) {
                            break;
                        }
                    }
                    free(items);
                    return 0;
                }
              `),
              tests: [
                { stdin: 'add a 1 1\nadd b 2 2\nadd c 3 3\nadd d 4 4\nadd e 5 5\nlist\nquit\n' },
                { stdin: 'list\nadd pen 12 80\nlist\n' },
                { stdin: 'add a 1 1\nadd b 2 2\nadd c 3 3\nadd d 4 4\nadd e 5 5\nadd f 6 6\nadd g 7 7\nadd h 8 8\nadd i 9 9\nlist\n', hidden: true },
              ],
              hints: [
                '`Item *items = malloc(cap * sizeof(Item));` にすれば、`items[i].qty` などの書き方はそのまま使えます。',
                '広げる確認は、add で `&items[count]` に読み込む前に置きます。',
                'quit で break した後も、入力が尽きて繰り返しが終わった後も、同じ `free(items);` を通るように、繰り返しの後に置きます。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'grow-k1', type: 'choice', kcs: ['realloc'],
          prompt: '`a = realloc(a, n * sizeof(int));` と書くと、何が困りますか。',
          choices: [
            { text: 'realloc が失敗して NULL を返すと、元の領域を指すものが無くなり、free できなくなる', why: 'そのとおりです。いったん `tmp` で受け、NULL でないときだけ a に入れます。' },
            { text: 'realloc は中身を写さないので、前に入れた値が消える', why: 'realloc は前の中身を新しい領域へ写します(広げた分は不定です)。' },
            { text: '同じ変数に代入すると、コンパイルエラーになる', why: '文法としては正しく、コンパイルは通ります。困るのは失敗したときです。' },
          ],
          answer: 0,
        },
        {
          id: 'grow-k2', type: 'write', kcs: ['realloc', 'malloc'],
          noLeak: true,
          prompt: '整数を読み終わるまで読み、読んだ順と逆の順に、空白で区切って 1 行で出してください。いくつ来るかは分からないので、malloc と realloc で広がる配列に入れ、最後に free します。',
          starter: C(r`
            int a[4];
            int count = 0;
            int v;
            while (scanf("%d", &v) == 1) {
                a[count] = v;
                count++;
            }
            for (int i = count - 1; i >= 0; i--) printf("%d ", a[i]);
            printf("\n");
          `, ['stdio.h', 'stdlib.h']),
          solution: C(r`
            int cap = 2;
            int count = 0;
            int *a = malloc(cap * sizeof(int));
            if (a == NULL) return 1;
            int v;
            while (scanf("%d", &v) == 1) {
                if (count == cap) {
                    cap *= 2;
                    int *tmp = realloc(a, cap * sizeof(int));
                    if (tmp == NULL) {
                        free(a);
                        return 1;
                    }
                    a = tmp;
                }
                a[count] = v;
                count++;
            }
            for (int i = count - 1; i >= 0; i--) printf("%d ", a[i]);
            printf("\n");
            free(a);
          `, ['stdio.h', 'stdlib.h']),
          tests: [{ stdin: '1 2 3 4 5 6' }, { stdin: '42' }, { stdin: '5 4 3 2 1 0 -1 -2 -3 -4 -5', hidden: true }],
          hints: ['単元の例題と同じ形です。`count == cap` のときに広げます。'],
        },
      ],
    },
    {
      id: 'save', title: 'ファイルに保存する',
      summary: '在庫をファイルに書き出し、次に起動したときに読み戻します。fopen・fprintf・fscanf・fclose を使います。',
      kcs: ['fileio'],
      lessons: [
        {
          id: 'l1', title: '書き出す',
          steps: [
            {
              kind: 'read', title: 'fopen と fprintf',
              body: L(
                'プログラムが終わると、変数の中身は消えます。在庫を次の日も使うには、ファイルに書いておきます。',
                '',
                'ここからの問題は、話をファイルに絞るため、品物 10 個までの配列に戻して書きます。',
                '',
                '- `FILE *fp = fopen("stock.txt", "w");` でファイルを開きます。2 つ目の引数は開き方(モード)です。',
                '- `"w"` は書き込み用です。ファイルが無ければ作り、あれば中身を空にしてから書きます。',
                '- `"a"` も書き込み用ですが、中身を消さずに後ろへ足します。記録を積み重ねるときに使います。',
                '- `"r"` は読み込み用です。ファイルが無いときは `NULL` が返ります。',
                '- 書くのは `fprintf(fp, ...)` です。printf と同じ書式で、画面の代わりにファイルへ出します。',
                '- 使い終わったら `fclose(fp);` で閉じます。閉じたファイルは、もう使えません。',
                '',
                'ステップ実行すると、メモリ図の下の「ファイル」に、書いた中身が増えていくのが見えます。',
              ),
              example: HEAD + ITEM + '\n' + src(r`
                int main(void) {
                    Item items[2] = {{"pen", 12, 80}, {"tape", 30, 120}};
                    // 1. 書き込み用に開く。開けなかったら NULL
                    FILE *fp = fopen("stock.txt", "w");
                    if (fp == NULL) {
                        printf("cannot open\n");
                        return 1;
                    }
                    // 2. 1 品を 1 行に、空白で区切って書く
                    for (int i = 0; i < 2; i++) {
                        fprintf(fp, "%s %d %d\n", items[i].name, items[i].qty, items[i].price);
                    }
                    // 3. 閉じる
                    fclose(fp);
                    printf("saved 2\n");
                    return 0;
                }
              `),
            },
            {
              kind: 'problem', problem: {
                id: 'save-c1', type: 'choice', kcs: ['fileio'],
                prompt: '`stock.txt` に 3 行入っています。`fopen("stock.txt", "w")` で開き、1 行書いて閉じました。ファイルは何行になりますか。',
                choices: [
                  { text: '1 行', why: 'そのとおりです。`"w"` は開いた時点で中身を空にします。' },
                  { text: '4 行', why: '後ろに足すのは `"a"` で開いたときです。' },
                  { text: '3 行(1 行目が書き換わる)', why: 'C のファイルは、`"w"` で開いた時点で中身が空になります。行ごとの上書きにはなりません。' },
                ],
                answer: 0,
              },
            },
            {
              kind: 'problem', problem: {
                id: 'save-f1', type: 'fill', kcs: ['fileio'],
                prompt: '`save` は、品物を 1 行に 1 品ずつ `名前 個数 値段` の形で `stock.txt` に書きます。前の中身は残しません。空欄を埋めてください。',
                code: HEAD + ITEM + '\n' + src(r`
                  void save(const Item *items, int count) {
                      FILE *fp = fopen("stock.txt", ___);
                      if (fp == NULL) return;
                      for (int i = 0; i < count; i++) {
                          fprintf(___, "%s %d %d\n", items[i].name, items[i].qty, items[i].price);
                      }
                      fclose(fp);
                  }

                  int main(void) {
                      Item items[10];
                      int count = 0;
                      while (count < 10 && scanf("%15s %d %d", items[count].name, &items[count].qty, &items[count].price) == 3) {
                          count++;
                      }
                      save(items, count);
                      printf("saved %d\n", count);
                      return 0;
                  }
                `),
                answers: ['"w"', 'fp'],
                tests: [
                  { stdin: 'pen 12 80\ntape 30 120\n', files: { 'stock.txt': 'old 1 1\n' } },
                  { stdin: 'ink 4 300\n' },
                  { stdin: '', files: { 'stock.txt': 'pen 1 1\n' }, hidden: true },
                ],
              },
            },
          ],
        },
        {
          id: 'l2', title: '読み戻す',
          steps: [
            {
              kind: 'read', title: 'fscanf で 1 品ずつ',
              body: L(
                '書いたファイルを読み戻します。',
                '',
                '- `fopen("stock.txt", "r")` で開きます。初めて使う日はファイルが無いので、`NULL` なら「品物 0 個から始める」とします。',
                '- `fscanf(fp, "%15s %d %d", ...)` は、scanf と同じ書式でファイルから読みます。戻り値は、読めた値の数です。',
                '- 3 つとも読めた間だけ繰り返します。ファイルの終わりや、形の崩れた行に来ると 3 にならないので止まります。',
                '- 読み終わったら `fclose` します。',
                '',
                'この例の前に、`stock.txt` が置いてあります。中身は例の下に出ています。',
              ),
              files: { 'stock.txt': 'pen 12 80\ntape 30 120\nink 4 300\n' },
              example: HEAD + ITEM + '\n' + src(r`
                int main(void) {
                    Item items[10];
                    int count = 0;
                    // 1. 読み込み用に開く。無ければ 0 個から始める
                    FILE *fp = fopen("stock.txt", "r");
                    if (fp != NULL) {
                        // 2. 3 つとも読めた間だけ、1 品ずつ足す
                        while (count < 10 && fscanf(fp, "%15s %d %d", items[count].name, &items[count].qty, &items[count].price) == 3) {
                            count++;
                        }
                        // 3. 閉じる
                        fclose(fp);
                    }
                    printf("loaded %d\n", count);
                    for (int i = 0; i < count; i++) printf("%-10s %5d %5d\n", items[i].name, items[i].qty, items[i].price);
                    return 0;
                }
              `),
            },
            {
              kind: 'problem', problem: {
                id: 'save-p1', type: 'predict', kcs: ['fileio'],
                prompt: '`stock.txt` には、下に出ている中身が入っています。出力を予測してください。',
                params: { n: [5, 40] },
                files: { 'stock.txt': 'pen 12 80\nnotebook 5 150\ntape 30 120\nclip 50 5\n' },
                code: HEAD + src(r`
                  int main(void) {
                      char name[16];
                      int qty, price;
                      int low = 0;
                      FILE *fp = fopen("stock.txt", "r");
                      if (fp == NULL) return 1;
                      while (fscanf(fp, "%15s %d %d", name, &qty, &price) == 3) {
                          if (qty < $n) {
                              printf("%s\n", name);
                              low++;
                          }
                      }
                      fclose(fp);
                      printf("%d\n", low);
                      return 0;
                  }
                `),
              },
            },
            {
              kind: 'problem', problem: {
                id: 'save-s1', type: 'parsons', kcs: ['fileio'],
                prompt: '`load` を並べてください。ファイルが無いときは 0 を返し、あれば読めた品物の数を返します。使わない行が 2 つあります。',
                before: HEAD + ITEM + '\n' + 'int load(Item *items, int max) {',
                after: L(
                  '}',
                  '',
                  'int main(void) {',
                  '    Item items[10];',
                  '    int count = load(items, 10);',
                  '    printf("loaded %d\\n", count);',
                  '    for (int i = 0; i < count; i++) printf("%s %d\\n", items[i].name, items[i].qty);',
                  '    return 0;',
                  '}',
                ),
                lines: [
                  '    FILE *fp = fopen("stock.txt", "r");',
                  '    if (fp == NULL) return 0;',
                  '    int count = 0;',
                  '    while (count < max && fscanf(fp, "%15s %d %d", items[count].name, &items[count].qty, &items[count].price) == 3) {',
                  '        count++;',
                  '    }',
                  '    fclose(fp);',
                  '    return count;',
                ],
                distractors: ['    if (fp != NULL) return 0;', '    FILE *fp = fopen("stock.txt", "w");'],
                tests: [
                  { files: { 'stock.txt': 'pen 12 80\ntape 30 120\n' } },
                  {},
                  { files: { 'stock.txt': 'a 1 1\nb 2 2\nc 3 3\n' }, hidden: true },
                ],
              },
            },
            {
              kind: 'problem', problem: {
                id: 'save-w1', type: 'write', kcs: ['fileio', 'cmdloop'],
                noLeak: true,
                prompt: L(
                  '道具に保存の働きを付けます。`load` と `save` の中身を書いてください。main はそのまま使います。',
                  '',
                  '- `load`: 起動したときに `stock.txt` を読み、品物を items に入れて、その数を返す。ファイルが無ければ 0 を返す',
                  '- `save`: `stock.txt` を書き直し、品物を 1 行に 1 品ずつ `名前 個数 値段` の形(空白 1 つで区切る)で書く',
                  '',
                  '開いたファイルは、どちらも閉じてください。',
                ),
                starter: HEAD + ITEM + '\n' + src(r`
                  int load(Item *items, int max) {
                      return 0;
                  }

                  void save(const Item *items, int count) {
                  }
                `) + '\n' + SAVE_MAIN,
                solution: HEAD + ITEM + '\n' + LOAD + '\n' + SAVE + '\n' + SAVE_MAIN,
                tests: [
                  { stdin: 'list\nadd ink 4 300\nsave\nquit\n', files: { 'stock.txt': 'pen 12 80\ntape 30 120\n' } },
                  { stdin: 'list\nadd pen 1 80\nsave\n' },
                  { stdin: 'add a 1 1\nlist\nquit\nsave\n', files: { 'stock.txt': 'x 9 9\n' }, hidden: true },
                ],
                hints: [
                  'load は「読み戻す」の例題とほぼ同じです。`max` を超えて読まないようにします。',
                  'save は `"w"` で開き、`fprintf(fp, "%s %d %d\\n", ...)` を品物の数だけ繰り返します。',
                  'テストの結果には、終わった時点の `stock.txt` の中身も出ます。',
                ],
              },
            },
          ],
        },
      ],
      check: [
        {
          id: 'save-k1', type: 'choice', kcs: ['fileio'],
          prompt: '`save` で、`fopen("stock.txt", "w")` を `fopen("stock.txt", "a")` に変えました。save を 2 回打つと、ファイルはどうなりますか。',
          choices: [
            { text: '同じ品物が 2 回ずつ並ぶ。次に load すると品物が倍に増える', why: 'そのとおりです。`"a"` は前の中身を残して後ろへ足します。全部を書き直す save には `"w"` を使います。' },
            { text: '2 回目の save だけが残る', why: 'それは `"w"` のときの動きです。' },
            { text: '"a" では書き込めないので、ファイルは空のまま', why: '`"a"` も書き込み用です。後ろへ足す点が `"w"` と違います。' },
          ],
          answer: 0,
        },
        {
          id: 'save-k2', type: 'write', kcs: ['fileio'],
          noLeak: true,
          prompt: L(
            '`stock.txt` を読み、個数が 10 より少ない品物の名前を、1 行に 1 つずつ `order.txt` に書いてください(注文票です)。最後に、書いた数を `order N` の形で画面に出します。',
            '',
            '`stock.txt` が無いときは、`order.txt` を作らずに `no stock` と出して終えます。',
          ),
          starter: HEAD + src(r`
            int main(void) {
                printf("order 0\n");
                return 0;
            }
          `),
          solution: HEAD + src(r`
            int main(void) {
                FILE *in = fopen("stock.txt", "r");
                if (in == NULL) {
                    printf("no stock\n");
                    return 0;
                }
                FILE *out = fopen("order.txt", "w");
                if (out == NULL) {
                    fclose(in);
                    return 1;
                }
                char name[16];
                int qty, price;
                int n = 0;
                while (fscanf(in, "%15s %d %d", name, &qty, &price) == 3) {
                    if (qty < 10) {
                        fprintf(out, "%s\n", name);
                        n++;
                    }
                }
                fclose(in);
                fclose(out);
                printf("order %d\n", n);
                return 0;
            }
          `),
          tests: [
            { files: { 'stock.txt': 'pen 12 80\nnotebook 5 150\nink 4 300\n' } },
            {},
            { files: { 'stock.txt': 'a 10 1\nb 9 1\nc 0 1\n' }, hidden: true },
          ],
          hints: [
            '読むファイルと書くファイルを、別々の `FILE *` 変数で開きます。',
            '両方とも閉じます。',
          ],
        },
      ],
    },
    {
      id: 'features', title: '機能を足す',
      summary: '品物を消す del と、金額の合計と残りの少ない品物を出す report を足し、保存まで含めて仕上げます。',
      kcs: ['array', 'linsearch', 'cmdloop'],
      lessons: [{
        id: 'l1', title: '消すと集計',
        steps: [
          {
            kind: 'read', title: '後ろを詰めて消す',
            body: L(
              '配列の途中の品物を消すには、その後ろの品物を 1 つずつ前へずらし、`count` を 1 減らします。',
              '',
              '- `i` 番目を消すなら、`j` を `i` から始めて `items[j] = items[j + 1];` を繰り返します。',
              '- 繰り返しは `j < count - 1`(`j = count - 2` の回まで)にします。`j < count` にして `j = count - 1` まで回すと `items[count]` を読み、使っていないマス(配列がいっぱいのときは範囲外)に手を出します。',
              '- 並び順を気にしないなら、最後の品物を `i` 番目に移すだけでも消せます。このコースでは、list の順が変わらないように詰めるほうを使います。',
            ),
            example: HEAD + ITEM + '\n' + FIND + '\n' + src(r`
              int main(void) {
                  Item items[4] = {{"pen", 12, 80}, {"ink", 4, 300}, {"tape", 30, 120}, {"clip", 50, 5}};
                  int count = 4;
                  int i = find(items, count, "ink");
                  if (i != -1) {
                      // 1. 後ろの品物を 1 つずつ前へ
                      for (int j = i; j < count - 1; j++) {
                          items[j] = items[j + 1];
                      }
                      // 2. 数を 1 減らす
                      count--;
                  }
                  for (int k = 0; k < count; k++) printf("%s\n", items[k].name);
                  return 0;
              }
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'features-p1', type: 'predict', kcs: ['array'],
              prompt: '出力を予測してください。',
              params: { k: [0, 4] },
              code: C(r`
                int a[5] = {10, 20, 30, 40, 50};
                int count = 5;
                int i = $k;
                for (int j = i; j < count - 1; j++) {
                    a[j] = a[j + 1];
                }
                count--;
                for (int j = 0; j < count; j++) printf("%d ", a[j]);
                printf("\n");
              `),
            },
          },
          {
            kind: 'problem', problem: {
              id: 'features-s1', type: 'parsons', kcs: ['array', 'linsearch'],
              prompt: '`del 名前` の枝を並べてください。名前が無いときは `no such item: 名前` と出します。使わない行が 2 つあります。',
              before: HEAD + ITEM + '\n' + FIND + '\n' + L(
                'int main(void) {',
                '    Item items[4] = {{"pen", 12, 80}, {"ink", 4, 300}, {"tape", 30, 120}, {"clip", 50, 5}};',
                '    int count = 4;',
                '    char name[16];',
                '    while (scanf("%15s", name) == 1) {',
              ),
              after: L(
                '    }',
                '    for (int k = 0; k < count; k++) printf("%s\\n", items[k].name);',
                '    return 0;',
                '}',
              ),
              lines: [
                '        int i = find(items, count, name);',
                '        if (i == -1) {',
                '            printf("no such item: %s\\n", name);',
                '        } else {',
                '            for (int j = i; j < count - 1; j++) items[j] = items[j + 1];',
                '            count--;',
                '        }',
              ],
              distractors: ['            for (int j = i; j < count; j++) items[j] = items[j + 1];', '            count = 0;'],
              tests: [{ stdin: 'ink\n' }, { stdin: 'glue\nclip\npen\n' }, { stdin: 'tape\ntape\npen\nink\nclip\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'features-f1', type: 'fill', kcs: ['struct', 'cmdloop'],
              prompt: '`report` は、在庫の金額の合計(個数 × 値段 の合計)を `total 金額` の形で出し、続けて個数が 10 より少ない品物を `low: 名前` の形で出します。空欄を埋めてください。',
              code: HEAD + ITEM + '\n' + src(r`
                void report(const Item *items, int count) {
                    int total = 0;
                    for (int i = 0; i < count; i++) total += ___;
                    printf("total %d\n", total);
                    for (int i = 0; i < count; i++) {
                        if (___) printf("low: %s\n", items[i].name);
                    }
                }

                int main(void) {
                    Item items[10];
                    int count = 0;
                    while (count < 10 && scanf("%15s %d %d", items[count].name, &items[count].qty, &items[count].price) == 3) {
                        count++;
                    }
                    report(items, count);
                    return 0;
                }
              `),
              answers: ['items[i].qty * items[i].price', 'items[i].qty < 10'],
              tests: [{ stdin: 'pen 12 80\nink 4 300\ntape 30 120\n' }, { stdin: 'a 10 1\nb 9 2\n' }, { stdin: '', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'features-w1', type: 'write', kcs: ['linsearch', 'cmdloop', 'array'],
              prompt: L(
                '道具に 2 つの命令を足してください。',
                '',
                '- `del 名前`: その品物を消し、後ろの品物を前へ詰める。名前が無いときは `no such item: 名前` と出す',
                '- `report`: `total 金額`(個数 × 値段 の合計)を出し、続けて個数が 10 より少ない品物を、並んでいる順に `low: 名前` の形で出す',
                '',
                'add・list・quit はそのままです。',
              ),
              starter: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN(''),
              solution: HEAD + ITEM + '\n' + FIND + '\n' + TOOL_MAIN(DEL_REPORT),
              tests: [
                { stdin: 'add pen 12 80\nadd ink 4 300\nadd tape 30 120\nreport\ndel ink\nlist\nreport\nquit\n' },
                { stdin: 'del pen\nreport\nadd a 1 1\ndel a\nlist\n' },
                { stdin: 'add a 9 1\nadd b 10 2\nadd c 0 3\ndel b\ndel x\nreport\nlist\n', hidden: true },
              ],
              hints: [
                'del は「消すと集計」の並べ替え問題と同じ形です。名前は `scanf("%15s", name);` で読みます。',
                'report の合計は、命令のたびに 0 から数え直します。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'features-k1', type: 'choice', kcs: ['array', 'bounds'],
          prompt: '消すときの繰り返しを `for (int j = i; j < count; j++) items[j] = items[j + 1];` と書きました。何が困りますか。',
          choices: [
            { text: '最後の回に items[count] を読む。配列がちょうどいっぱいなら、配列の外を読む', why: 'そのとおりです。`j < count - 1` にして、`j = count - 2` の回で終えます(`j = count - 1` で止めます)。' },
            { text: '最初の品物が消えない', why: '`j` は `i` から始まるので、`i` 番目は上書きされます。' },
            { text: '困ることはない。count を減らせば最後の 1 個は使わないから', why: '使わないマスでも、配列の外にあれば読むこと自体が誤りです。' },
          ],
          answer: 0,
        },
        {
          id: 'features-k2', type: 'write', kcs: ['fileio', 'linsearch', 'cmdloop'],
          noLeak: true,
          prompt: L(
            '仕上げです。この道具は起動したときに `stock.txt` を読みます。次の 2 つを足してください。',
            '',
            '- `del 名前`: その品物を消して前へ詰める。名前が無いときは `no such item: 名前` と出す',
            '- `quit`: 終える前に、品物を `stock.txt` に保存する(書き方は `save` 関数がもうあります)',
            '',
            '入力が尽きて終わったときは保存しません。',
          ),
          starter: HEAD + ITEM + '\n' + FIND + '\n' + LOAD + '\n' + SAVE + '\n' + FINAL_MAIN('', ''),
          solution: HEAD + ITEM + '\n' + FIND + '\n' + LOAD + '\n' + SAVE + '\n' + FINAL_MAIN(DEL_ONLY, '                save(items, count);\n'),
          tests: [
            { stdin: 'del ink\nadd clip 50 5\nlist\nquit\n', files: { 'stock.txt': 'pen 12 80\nink 4 300\ntape 30 120\n' } },
            { stdin: 'del pen\nadd pen 1 80\nquit\n' },
            { stdin: 'del a\ndel a\nlist\n', files: { 'stock.txt': 'a 1 1\nb 2 2\n' }, hidden: true },
          ],
          hints: [
            'del は前の問題と同じ形です。',
            'quit の枝で `save(items, count);` を呼んでから break します。',
          ],
        },
      ],
    },
  ],
};
