// 作品コース「メモリを守る C」。C で起きやすいセキュリティの穴(あふれ・解放後の使用・書式文字列)を、
// メモリ図で起きる様子を見てから、安全な書き方に直す。構造体は在庫管理コースの単元 3 で学んだ前提
import type { Course } from './types';
import { C, r, src } from './util';

const L = (...s: string[]) => s.join('\n');
const H = (...inc: string[]) => inc.map((h) => `#include <${h}>`).join('\n') + '\n\n';
const IOS = ['stdio.h', 'string.h'];
const IOSL = ['stdio.h', 'string.h', 'stdlib.h'];

/** 単元 1 で使う会員の型。name のすぐ後ろに admin が並ぶ */
const USER = src(r`
  typedef struct {
      char name[8];
      int admin;
  } User;
`);
/** 会員の型を置いたうえで main を書く。body は main の中身 */
const U = (body: string) => H('stdio.h', 'string.h') + USER + '\nint main(void) {\n' + src(body).replace(/\n$/, '').split('\n').map((l) => (l ? '    ' + l : l)).join('\n') + '\n    return 0;\n}\n';

export const MEMSAFE: Course = {
  id: 'memsafe',
  title: '作品: メモリを守る C',
  summary: 'C で起きやすいセキュリティの穴を、メモリ図で起きる様子を見てから直します。本編の「ポインタ」と、在庫管理ツールの単元 3(構造体)まで終えると取り組めます。',
  units: [
    {
      id: 'sec-overflow', title: 'あふれが隣を書き換える',
      summary: '配列に入りきらない文字列を写すと、隣のメンバーが静かに書き換わります。長さを制限して直します。',
      kcs: ['overflow'],
      lessons: [{
        id: 'l1', title: '名前が長いと管理者になる',
        steps: [
          {
            kind: 'read', title: '隣のメンバーが書き換わる',
            body: L(
              '会員を表す構造体 `User` は、8 バイトの `name` のすぐ後ろに `admin`(0 なら一般、0 以外なら管理者)を並べています。',
              '',
              '- `strcpy` は書き込み先の大きさを知りません。`\\0` まで全部写します。',
              '- 9 文字の名前を写すと、9 文字目と終わりの `\\0` が `name` からはみ出し、隣の `admin` に入ります。',
              '- リトルエンディアンの環境では、`admin` の 1 バイト目に `A`(文字コード 65)が入るので、`admin` は 65 になります。0 ではないので、管理者として扱われます。',
              '- 構造体全体の大きさは超えていないので、このサイトでも止まりません。本物の C でも、AddressSanitizer などの一般的な実行時検査では構造体内の隣への上書きを見落としやすく、壊れた結果だけが残ります。',
              '',
              'ステップ実行で、`strcpy` の行の後に `.admin` のマスが 0 から 65 に変わるのを見てください。',
            ),
            example: U(r`
              User u;
              u.admin = 0;
              // 1. 8 バイトの name に、9 文字の名前を写す(入りきらない)
              strcpy(u.name, "aaaaaaaaA");
              // 2. はみ出した "A" と '\0' が admin に入っている
              printf("name=%s admin=%d\n", u.name, u.admin);
              // 3. admin が 0 でないので、管理者として通ってしまう
              if (u.admin) {
                  printf("admin login\n");
              }
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'ovf-p1', type: 'predict', kcs: ['overflow'],
              prompt: '今度は管理者(`admin` が 1)の会員に、ちょうど 8 文字の名前を写します。出力を予測してください。',
              params: { s: ['abcdefgh', 'notebook', 'password'] },
              code: U(r`
                User u;
                u.admin = 1;
                strcpy(u.name, "$s");
                printf("admin=%d\n", u.admin);
              `),
              explain: '8 文字でも、終わりの `\\0` を入れると 9 バイトです。9 バイト目の `\\0`(0)が `admin` の 1 バイト目に入り、1 が 0 に変わります。管理者が一般の会員に落ちてしまいます。',
            },
          },
          {
            kind: 'problem', problem: {
              id: 'ovf-c1', type: 'choice', kcs: ['overflow'],
              prompt: '`char name[8];` に入れてよい名前は、最大で何文字ですか。',
              choices: [
                { text: '8 文字', why: '8 文字だと、終わりの `\\0` の入る場所がありません。`\\0` が隣にはみ出します。' },
                { text: '7 文字', why: 'そのとおりです。7 文字 + 終わりの `\\0` で、ちょうど 8 バイトです。' },
                { text: '9 文字', why: '9 文字では 10 バイト要ります。2 バイトはみ出して、隣のメンバーを書き換えます。' },
              ],
              answer: 1,
            },
          },
          {
            kind: 'read', title: '長さを決めて読む・写す',
            body: L(
              '直し方は「書き込む先の大きさを、読む・写す関数に必ず教える」です。',
              '',
              '- 入力から読むなら `fgets(u.name, sizeof u.name, stdin)`。`sizeof u.name` は 8 なので、7 文字までしか読みません。残りは入力に残ります。',
              '- `fgets` は改行も読み込むので、`strchr` で探して `\\0` に置き換えます。',
              '- ほかの文字列から写すなら `strncpy(u.name, 元, sizeof u.name - 1)` の後に、最後のバイトへ `\\0` を自分で入れます。`strncpy` は、長すぎるとき `\\0` を付けないからです。',
              '- `scanf("%s", u.name)` は長さを制限しないので使いません。使うなら `%7s` のように幅を書きます。',
            ),
            example: U(r`
              User u;
              u.admin = 0;
              // 1. 写すのは 7 文字まで
              strncpy(u.name, "aaaaaaaaA", sizeof u.name - 1);
              // 2. 最後のバイトに、終わりの印を自分で入れる
              u.name[sizeof u.name - 1] = '\0';
              // 3. admin は 0 のまま
              printf("name=%s admin=%d\n", u.name, u.admin);
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'ovf-s1', type: 'parsons', kcs: ['overflow', 'fgets'],
              prompt: '名前を 1 行読んで `u.name` に入れ、`name=名前 admin=0` の形で出します。どんなに長い名前でも `admin` が書き換わらないように、行を並べてください。使わない行が 2 つあります。',
              before: (H('stdio.h', 'string.h') + USER + L('', 'int main(void) {', '    User u;', '    u.admin = 0;')),
              after: L('    return 0;', '}'),
              lines: [
                '    fgets(u.name, sizeof u.name, stdin);',
                '    char *nl = strchr(u.name, \'\\n\');',
                '    if (nl != NULL) {',
                '        *nl = \'\\0\';',
                '    }',
                '    printf("name=%s admin=%d\\n", u.name, u.admin);',
              ],
              distractors: ['    scanf("%s", u.name);', '    fgets(u.name, 64, stdin);'],
              tests: [{ stdin: 'pen\n' }, { stdin: 'aaaaaaaaaB\n' }, { stdin: 'administrator\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'ovf-f1', type: 'fill', kcs: ['overflow', 'string'],
              prompt: '長い入力から `u.name` に写すとき、`strncpy` で 7 文字までに切り、最後に終わりの印を入れます。空欄を埋めてください。',
              code: U(r`
                User u;
                u.admin = 0;
                char input[64];
                scanf("%63s", input);
                strncpy(u.name, input, ___);
                u.name[___] = '\0';
                printf("name=%s admin=%d\n", u.name, u.admin);
              `),
              answers: ['sizeof u.name - 1', 'sizeof u.name - 1'],
              tests: [{ stdin: 'pen\n' }, { stdin: 'notebook123\n' }, { stdin: 'aaaaaaaaA\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'ovf-w1', type: 'write', kcs: ['overflow', 'string'],
              prompt: L(
                '会員登録のプログラムです。入力した名前が長いと、`admin` が書き換わって `admin` と出てしまいます。',
                '',
                '- 名前は 7 文字までに切り詰めて保存してください。',
                '- どんな入力でも、最後の行は `user` になるようにします。',
              ),
              starter: U(r`
                User u;
                u.admin = 0;
                char line[64];
                fgets(line, sizeof line, stdin);
                char *nl = strchr(line, '\n');
                if (nl != NULL) {
                    *nl = '\0';
                }
                strcpy(u.name, line);
                printf("name=%s\n", u.name);
                if (u.admin) {
                    printf("admin\n");
                } else {
                    printf("user\n");
                }
              `),
              solution: U(r`
                User u;
                u.admin = 0;
                char line[64];
                fgets(line, sizeof line, stdin);
                char *nl = strchr(line, '\n');
                if (nl != NULL) {
                    *nl = '\0';
                }
                strncpy(u.name, line, sizeof u.name - 1);
                u.name[sizeof u.name - 1] = '\0';
                printf("name=%s\n", u.name);
                if (u.admin) {
                    printf("admin\n");
                } else {
                    printf("user\n");
                }
              `),
              tests: [{ stdin: 'pen\n' }, { stdin: 'aaaaaaaaA\n' }, { stdin: 'abcdefgh\n', hidden: true }],
              hints: [
                '危ないのは `strcpy(u.name, line);` の行です。`line` は 63 文字まで入るのに、`u.name` は 8 バイトしかありません。',
                '`strncpy(u.name, line, sizeof u.name - 1);` で 7 文字までにして、`u.name[sizeof u.name - 1] = \'\\0\';` で終わりの印を入れます。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'ovf-k1', type: 'choice', kcs: ['overflow'],
          prompt: '`char name[8];` に入力を読む書き方のうち、どんなに長い入力でも `name` からはみ出さないものはどれですか。',
          choices: [
            { text: 'scanf("%s", name);', why: '`%s` は長さを制限しません。長い入力はそのまま隣へはみ出します。' },
            { text: 'fgets(name, sizeof name, stdin);', why: 'そのとおりです。`sizeof name`(8)から 1 引いた 7 文字までしか読みません。' },
            { text: 'scanf("%8s", name);', why: '`%8s` は 8 文字まで読み、そのあとに `\\0` を足すので 9 バイト書きます。幅は配列の大きさ - 1 にします。' },
          ],
          answer: 1,
        },
        {
          id: 'ovf-k2', type: 'write', kcs: ['overflow', 'fgets'],
          prompt: L(
            '構造体 `Card` は 6 バイトの `nick` の後ろに、持ち点 `coins` を並べています。最初の持ち点は 100 です。',
            '',
            'ニックネームを 1 行読んで `nick` に入れ、`ニックネーム 持ち点` の形で 1 行出してください。',
            '',
            '- 長いニックネームは 5 文字までに切り詰めます。`coins` が書き換わってはいけません。',
            '- 改行は `nick` に残さないでください。',
          ),
          starter: H(...IOS) + src(r`
            typedef struct {
                char nick[6];
                int coins;
            } Card;

            int main(void) {
                Card c;
                c.coins = 100;
                return 0;
            }
          `),
          solution: H(...IOS) + src(r`
            typedef struct {
                char nick[6];
                int coins;
            } Card;

            int main(void) {
                Card c;
                c.coins = 100;
                fgets(c.nick, sizeof c.nick, stdin);
                char *nl = strchr(c.nick, '\n');
                if (nl != NULL) {
                    *nl = '\0';
                }
                printf("%s %d\n", c.nick, c.coins);
                return 0;
            }
          `),
          tests: [{ stdin: 'cat\n' }, { stdin: 'dragonfly\n' }, { stdin: 'abcde\n', hidden: true }, { stdin: 'abcdef\n', hidden: true }],
          hints: [
            '`fgets(c.nick, sizeof c.nick, stdin);` なら 5 文字までしか読みません。',
            '改行が残ったときだけ、`strchr` で見つけて `\\0` に置き換えます。',
          ],
        },
      ],
    },
    {
      id: 'sec-free', title: '解放したメモリを使わない',
      summary: 'free した領域や、消えたローカル変数を指すポインタを使うと、別のデータを読み書きしてしまいます。',
      kcs: ['dangling'],
      lessons: [{
        id: 'l1', title: 'free の後は NULL',
        steps: [
          {
            kind: 'read', title: '解放した後のポインタ',
            body: L(
              '`free(p)` をしても、`p` の中のアドレスはそのまま残ります。指す先はもう自分のものではありません。',
              '',
              '- 解放した後に `*p` を読み書きすることを use-after-free と呼びます。本物の C では、その場所を次の `malloc` が別のデータに使っていることがあり、他人のデータを読んだり壊したりします。攻撃によく使われる穴です。',
              '- 同じ領域を 2 回 `free` すること(二重解放)も、メモリの管理表を壊します。',
              '- 防ぎ方: `free(p);` のすぐ後に `p = NULL;` を書きます。`NULL` なら使う前に確かめられますし、`free(NULL)` は何もしないので二重解放にもなりません。',
              '',
              'メモリ図では、解放した領域に印が付きます。ステップ実行で確かめてください。',
            ),
            example: C(r`
              // 1. 確保して使う
              int *p = malloc(sizeof(int) * 3);
              for (int i = 0; i < 3; i++) {
                  p[i] = (i + 1) * 10;
              }
              printf("%d\n", p[2]);
              // 2. 使い終わったら解放し、すぐ NULL を入れる
              free(p);
              p = NULL;
              // 3. NULL かどうかで、もう使えないと分かる
              if (p == NULL) {
                  printf("p is gone\n");
              }
              // 4. NULL を free しても何も起きない(二重解放にならない)
              free(p);
            `, IOSL),
          },
          {
            kind: 'problem', problem: {
              id: 'dng-p1', type: 'predict', kcs: ['dangling', 'malloc'],
              prompt: '出力を予測してください。',
              params: { n: [2, 99] },
              code: C(r`
                int *p = malloc(sizeof(int));
                *p = $n;
                int keep = *p;
                free(p);
                p = NULL;
                printf("%d %d\n", keep, p == NULL);
              `, IOSL),
              explain: '`keep` には解放する前に値を写してあるので、解放した後も使えます。`p == NULL` は成り立つので 1 です。',
            },
          },
          {
            kind: 'problem', problem: {
              id: 'dng-c1', type: 'choice', kcs: ['dangling'],
              prompt: 'このプログラムを実行すると、どうなりますか。',
              code: C(r`
                char *name = malloc(8);
                strcpy(name, "pen");
                char *alias = name;
                free(name);
                name = NULL;
                printf("%s\n", alias);
              `, IOSL),
              choices: [
                { text: 'pen と出る', why: '`alias` は解放した領域を指したままです。本物の C ではたまたま pen と出ることもありますが、別のデータに使われていれば違うものが出ます。このサイトでは use-after-free として止まります。' },
                { text: 'name = NULL で alias も NULL になり、(null) と出る', why: '`name = NULL` で変わるのは `name` だけです。`alias` はアドレスの写しなので、元のアドレスのままです。' },
                { text: 'printf の行で、解放した領域を読んで止まる', why: 'そのとおりです。`alias` も同じ領域を指しているので、NULL を入れたのとは別のポインタから use-after-free になります。同じ領域を指すポインタが複数あるときは、全部に気を配ります。' },
              ],
              answer: 2,
            },
          },
          {
            kind: 'problem', problem: {
              id: 'dng-s1', type: 'parsons', kcs: ['dangling', 'malloc'],
              prompt: 'n 個の領域を確保して `i * i` を入れ、最後の値を出します。解放した後の領域を使わないように、行を並べてください。使わない行が 1 つあります。',
              before: L('#include <stdio.h>', '#include <stdlib.h>', '', 'int main(void) {', '    int n;', '    scanf("%d", &n);'),
              after: L('    return 0;', '}'),
              lines: [
                '    int *p = malloc(sizeof(int) * n);',
                '    for (int i = 0; i < n; i++) {',
                '        p[i] = i * i;',
                '    }',
                '    int last = p[n - 1];',
                '    free(p);',
                '    p = NULL;',
                '    printf("%d\\n", last);',
              ],
              distractors: ['    printf("%d\\n", p[n - 1]);'],
              tests: [{ stdin: '3\n' }, { stdin: '5\n' }, { stdin: '1\n', hidden: true }],
            },
          },
          {
            kind: 'read', title: '消えた変数のアドレスを返さない',
            body: L(
              '関数の中の配列は、関数を抜けると消えます。そのアドレスを返すと、呼んだ側は消えた場所を指すポインタを受け取ります。これも解放後の使用と同じ種類の穴です。',
              '',
              '- 関数の外でも使いたい領域は、`malloc` で確保して返します。',
              '- 受け取った側は、使い終わったら `free` して `NULL` を入れます。',
            ),
            example: H(...IOSL) + src(r`
              int *make_counts(int n) {
                  // 1. 関数を抜けても残る領域を確保する(int a[10]; だと消える)
                  int *a = malloc(sizeof(int) * n);
                  for (int i = 0; i < n; i++) {
                      a[i] = i + 1;
                  }
                  return a;
              }

              int main(void) {
                  int *c = make_counts(4);
                  printf("%d\n", c[3]);
                  // 2. 受け取った側が解放する
                  free(c);
                  c = NULL;
                  return 0;
              }
            `),
          },
          {
            kind: 'problem', problem: {
              id: 'dng-f1', type: 'fill', kcs: ['dangling', 'malloc'],
              prompt: '関数を抜けても使える領域を返し、使い終わったら解放します。空欄を埋めてください。',
              params: { n: [2, 9] },
              code: H(...IOSL) + src(r`
                int *make_counts(int n) {
                    int *a = ___;
                    for (int i = 0; i < n; i++) {
                        a[i] = (i + 1) * 3;
                    }
                    return a;
                }

                int main(void) {
                    int *c = make_counts($n);
                    printf("%d\n", c[$n - 1]);
                    free(c);
                    c = ___;
                    return 0;
                }
              `),
              answers: ['malloc(sizeof(int) * n)', 'NULL'],
              tests: [{}],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'dng-w1', type: 'write', kcs: ['dangling', 'malloc'],
              prompt: L(
                '品物の名前を 3 つと、消す品物の番号 k(0〜2)を読みます。`removed 名前` と出してから、残りの品物を 1 行ずつ出すプログラムです。',
                '',
                'いまは、解放した名前を読んだり、同じ領域を 2 回解放したりしています。直してください。',
                '',
                '- 確保した領域は、最後にすべて解放します(解放し忘れも採点します)。',
              ),
              starter: C(r`
                char *items[3];
                int k;
                for (int i = 0; i < 3; i++) {
                    items[i] = malloc(16);
                    scanf("%15s", items[i]);
                }
                scanf("%d", &k);
                free(items[k]);
                printf("removed %s\n", items[k]);
                for (int i = 0; i < 3; i++) {
                    if (items[i] != NULL) {
                        printf("%s\n", items[i]);
                    }
                }
                for (int i = 0; i < 3; i++) {
                    free(items[i]);
                }
              `, IOSL),
              solution: C(r`
                char *items[3];
                int k;
                for (int i = 0; i < 3; i++) {
                    items[i] = malloc(16);
                    scanf("%15s", items[i]);
                }
                scanf("%d", &k);
                printf("removed %s\n", items[k]);
                free(items[k]);
                items[k] = NULL;
                for (int i = 0; i < 3; i++) {
                    if (items[i] != NULL) {
                        printf("%s\n", items[i]);
                    }
                }
                for (int i = 0; i < 3; i++) {
                    free(items[i]);
                }
              `, IOSL),
              noLeak: true,
              tests: [{ stdin: 'pen ink tape 1\n' }, { stdin: 'a b c 0\n' }, { stdin: 'x y z 2\n', hidden: true }],
              hints: [
                '名前を出すのは、解放する前にします。',
                '解放したら `items[k] = NULL;` を入れます。残りを出すループは NULL を飛ばし、最後の `free(NULL)` は何もしません。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'dng-k1', type: 'choice', kcs: ['dangling'],
          prompt: '`free(p);` の直後に `p = NULL;` を書く理由として、正しいものはどれですか。',
          choices: [
            { text: 'NULL を入れると、解放した領域が 0 で消される', why: '`p = NULL` で変わるのは変数 `p` の中身だけです。指していた領域には何もしません。' },
            { text: '後で p を使う前に NULL かどうか確かめられ、もう一度 free しても何も起きない', why: 'そのとおりです。解放済みの印になり、`free(NULL)` は何もしないので二重解放も防げます。' },
            { text: 'NULL を入れないと free が終わらない', why: '`free` は `p = NULL` がなくても終わっています。' },
          ],
          answer: 1,
        },
        {
          id: 'dng-k2', type: 'write', kcs: ['dangling', 'malloc'],
          prompt: L(
            '名前を読み、`hello, 名前` と出すプログラムです。いまは関数 `greet` がローカル配列のアドレスを返しているので、消えた変数を読んでしまいます。',
            '',
            '- `greet` が `malloc` で確保した領域を返すように直し、`main` で使い終わったら解放してください。',
            '- 名前は 15 文字までです。解放し忘れも採点します。',
          ),
          starter: H(...IOSL) + src(r`
            char *greet(char *name) {
                char buf[32];
                strcpy(buf, "hello, ");
                strcat(buf, name);
                return buf;
            }

            int main(void) {
                char name[16];
                scanf("%15s", name);
                char *g = greet(name);
                printf("%s\n", g);
                return 0;
            }
          `),
          solution: H(...IOSL) + src(r`
            char *greet(char *name) {
                char *buf = malloc(strlen(name) + 8);
                strcpy(buf, "hello, ");
                strcat(buf, name);
                return buf;
            }

            int main(void) {
                char name[16];
                scanf("%15s", name);
                char *g = greet(name);
                printf("%s\n", g);
                free(g);
                g = NULL;
                return 0;
            }
          `),
          noLeak: true,
          tests: [{ stdin: 'pen\n' }, { stdin: 'abcdefghijklmno\n', hidden: true }],
          hints: [
            '`char buf[32];` は `greet` を抜けると消えます。`malloc` で確保すれば残ります。',
            '大きさは "hello, " の 7 文字 + 名前の長さ + 終わりの `\\0` の 1 です。',
          ],
        },
      ],
    },
    {
      id: 'sec-format', title: '入力を書式にしない',
      summary: 'printf(入力) と書くと、入力の % が書式として読まれます。printf("%s", 入力) で直します。',
      kcs: ['fmtstr'],
      lessons: [{
        id: 'l1', title: 'printf の書式は自分で書く',
        steps: [
          {
            kind: 'read', title: '入力が書式として読まれる',
            body: L(
              '`printf` は 1 つ目の引数(書式)の中の `%` を、値を差し込む印として読みます。',
              '',
              '- `printf(line);` と書くと、入力に含まれた `%` も書式として読まれます。これを書式文字列の脆弱性と呼びます。',
              '- 入力が `%x %x %x` なら、本物の C は渡していない値を探してメモリの中身を次々に表示します。`%n` を使うとメモリに書き込むこともできます。このサイトでは、渡していない値を読もうとした時点で止めます。',
              '- 入力が `50%% off` なら `%%` が `%` 1 つになり、入力と違う文字が出ます。',
              '- 直し方: 書式は自分で書いた文字列リテラルだけにして、入力は `printf("%s", line);` のように値として渡します。',
              '',
              'このサイトでは `printf(line);` と書くと警告が出ます(gcc の `-Wformat-security` と同じ考え方です)。',
            ),
            example: C(r`
              char line[64];
              fgets(line, sizeof line, stdin);
              // 1. 入力は書式にせず、%s で渡す値にする
              printf("%s", line);
              // 2. 書式は自分で書いた文字列リテラルだけ。% を出したいときは %% と書く
              printf("(%d chars, 100%%)\n", (int)strlen(line));
            `, IOS),
            stdin: '50%% off\n',
          },
          {
            kind: 'problem', problem: {
              id: 'fmt-p1', type: 'predict', kcs: ['fmtstr', 'printf'],
              prompt: '出力を予測してください。`msg` の中身は書式ではなく、`%s` で渡す値です。',
              params: { s: ['50%% off', '100%', 'rate %d'], n: [1, 99] },
              code: C(r`
                char msg[32];
                strcpy(msg, "$s");
                printf("[%s]\n", msg);
                printf("[%d%%]\n", $n);
              `, IOS),
              explain: '`%s` で渡した文字列は、`%` を含んでいてもそのまま出ます。書式の中に書いた `%%` だけが `%` 1 つになります。',
            },
          },
          {
            kind: 'problem', problem: {
              id: 'fmt-c1', type: 'choice', kcs: ['fmtstr'],
              prompt: '`msg` を書式としてそのまま渡すと、何が出ますか。',
              code: C(r`
                char msg[32];
                strcpy(msg, "50%% off");
                printf(msg);
                printf("\n");
              `, IOS),
              choices: [
                { text: '50%% off', why: '`msg` を書式として渡したので、`%%` は書式の中の印として読まれ、`%` 1 つになります。' },
                { text: '50% off', why: 'そのとおりです。入力が書式として読まれたので、`%%` が `%` に変わりました。入力した文字と違うものが出ています。' },
                { text: 'コンパイルできない', why: '書式に変数を渡すこと自体は文法上許されます。だから気づきにくい穴になります(このサイトでは警告を出します)。' },
              ],
              answer: 1,
            },
          },
          {
            kind: 'problem', problem: {
              id: 'fmt-s1', type: 'parsons', kcs: ['fmtstr', 'fgets'],
              prompt: '入力を 1 行ずつ読み、行番号を付けて `1: 行の中身` の形で出します。入力に `%` があってもそのまま出るように、行を並べてください。使わない行が 2 つあります。',
              before: L('#include <stdio.h>', '', 'int main(void) {', '    char line[64];', '    int n = 0;'),
              after: L('    return 0;', '}'),
              lines: [
                '    while (fgets(line, sizeof line, stdin) != NULL) {',
                '        n++;',
                '        printf("%d: %s", n, line);',
                '    }',
              ],
              distractors: ['        printf(line);', '        printf("%d: ", n);'],
              tests: [{ stdin: 'hello\n100%% sure\n' }, { stdin: 'rate %d\n%s\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'fmt-f1', type: 'fill', kcs: ['fmtstr', 'printf'],
              prompt: '名前を読んで `hello, 名前` と出し、次の行に `progress: 100%` と出します。空欄を埋めてください。',
              code: C(r`
                char name[32];
                scanf("%31s", name);
                printf("hello, ___\n", name);
                printf("progress: %d___\n", 100);
              `),
              answers: ['%s', '%%'],
              tests: [{ stdin: 'pen\n' }, { stdin: '%x%x\n', hidden: true }],
            },
          },
          {
            kind: 'problem', problem: {
              id: 'fmt-w1', type: 'write', kcs: ['fmtstr', 'fgets'],
              prompt: L(
                '入力を 1 行ずつ読み、行頭に `> ` を付けてそのまま出すプログラムを作ります。',
                '',
                '- 書き始めのコードは入力を書式として渡しているので、`%` を含む行で壊れます。安全な書き方に直してください。',
                '- 1 行は 63 文字までです。',
              ),
              starter: C(r`
                char line[64];
                while (fgets(line, sizeof line, stdin) != NULL) {
                    printf(line);
                }
              `),
              solution: C(r`
                char line[64];
                while (fgets(line, sizeof line, stdin) != NULL) {
                    printf("> %s", line);
                }
              `),
              tests: [{ stdin: 'hi\nthere\n' }, { stdin: '50%% off\n' }, { stdin: 'rate %d\n', hidden: true }],
              hints: [
                '書式は `"> %s"` のように自分で書き、`line` は 2 つ目の引数として渡します。',
                '`line` の最後には改行が入っているので、書式に `\\n` は足しません。',
              ],
            },
          },
        ],
      }],
      check: [
        {
          id: 'fmt-k1', type: 'choice', kcs: ['fmtstr'],
          prompt: '文字列 `s` の中身を、そのまま出したいとします。入力に `%` が入っていても安全な書き方はどれですか。',
          choices: [
            { text: 'printf(s);', why: '`s` が書式として読まれます。`%` があると、渡していない値を読もうとします。' },
            { text: 'printf(s, s);', why: '`s` はやはり書式として読まれます。値を 1 つ渡しても、`%` が 2 つあれば足りません。' },
            { text: 'printf("%s", s);', why: 'そのとおりです。書式は自分で書いたリテラルで、`s` は値として出るだけです。' },
          ],
          answer: 2,
        },
        {
          id: 'fmt-k2', type: 'write', kcs: ['fmtstr', 'printf'],
          prompt: L(
            '最初に品物の数 n、続いて「名前 割引率」が n 行入力されます。1 品ずつ `名前: 割引率% off` の形で出してください。',
            '',
            '- 名前は 15 文字までで、`%` を含むこともあります。名前も入力の一部なので、書式にしてはいけません。',
            '- 例: `pen 30` なら `pen: 30% off` です。',
          ),
          starter: C(r`
            int n;
            char name[16];
            int rate;
            scanf("%d", &n);
          `, IOS),
          solution: C(r`
            int n;
            char name[16];
            int rate;
            scanf("%d", &n);
            for (int i = 0; i < n; i++) {
                scanf("%15s %d", name, &rate);
                printf("%s: %d%% off\n", name, rate);
            }
          `, IOS),
          tests: [{ stdin: '2\npen 30\nink 5\n' }, { stdin: '1\n%d%s 50\n', hidden: true }],
          hints: [
            '名前は `%s` で値として渡します。',
            '`%` の文字そのものを出すには、書式に `%%` と書きます。',
          ],
        },
      ],
    },
  ],
};
