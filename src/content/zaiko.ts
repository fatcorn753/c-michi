// 作品コース「在庫管理ツール」。ターミナルでコマンドを打って在庫を出し入れする道具を、少しずつ育てる。
// 単元 3 で構造体を入れ、後の単元で malloc とファイル保存に進む
import type { Course } from './types';
import { C, r, src } from './util';

const L = (...s: string[]) => s.join('\n');
const IOS = ['stdio.h', 'string.h'];

/ 単元 3 以降で使う品物の型 */
const ITEM = src(r`
  typedef struct {
      char name[16];
      int qty;
      int price;
  } Item;
`);
const HEAD = '#include <stdio.h>\n#include <string.h>\n\n';

export const ZAIKO: Course = {
  id: 'zaiko',
  title: '作品: 在庫管理ツール',
  summary: 'add や list のコマンドで在庫を出し入れする道具を作ります。本編の「配列」まで終えると取り組めます。単元 3 からは「ポインタ」も使い、構造体で品物をまとめます。',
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
  ],
};
