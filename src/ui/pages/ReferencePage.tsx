import { useState } from 'react';
import { CodeView } from '../CodeView';
import { ConceptDiagram } from '../ConceptDiagram';

type Tab = 'types' | 'recipes' | 'errors' | 'local';

const TABS: { id: Tab; label: string }[] = [
  { id: 'types', label: '型と書式' },
  { id: 'recipes', label: 'やりたいこと逆引き' },
  { id: 'errors', label: 'エラー対処表' },
  { id: 'local', label: '自分の PC で動かす' },
];

export function ReferencePage() {
  const [tab, setTab] = useState<Tab>('types');

  return (
    <div className="page">
      <div>
        <h1>早見表・卒業ガイド</h1>
        <p className="lead">自分でコードを書くときにすぐ引けるリファレンスと、自分の PC（gcc / clang）へ移行するための手引きです。</p>
      </div>

      <div className="row" role="tablist" aria-label="リファレンスの種類">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className="td-btn"
            data-size="sm"
            data-variant={tab === t.id ? 'primary' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'types' && (
        <div className="stack">
          <section className="stack">
            <h2>主な型とサイズ・printf / scanf の書式</h2>
            <div className="td-table-wrap">
              <table className="td-table">
                <thead>
                  <tr><th>型</th><th>大きさ</th><th>printf</th><th>scanf</th><th>用途・注意点</th></tr>
                </thead>
                <tbody>
                  <tr><td><code>int</code></td><td>4B</td><td><code>%d</code></td><td><code>%d</code></td><td>通常の整数（約 ±21 億）。割り算は小数点以下切り捨て</td></tr>
                  <tr><td><code>long</code></td><td>8B</td><td><code>%ld</code></td><td><code>%ld</code></td><td>大きい整数。<code>printf</code> でも <code>%ld</code> を合わせる</td></tr>
                  <tr><td><code>size_t</code></td><td>8B</td><td><code>%zu</code></td><td>—</td><td><code>sizeof</code> や <code>strlen</code> の戻り値（符号なし整数）</td></tr>
                  <tr><td><code>double</code></td><td>8B</td><td><code>%f</code> / <code>%.2f</code></td><td><code>%lf</code></td><td>小数。<code>scanf</code> は必ず <code>%lf</code>（<code>%f</code> ではない）</td></tr>
                  <tr><td><code>char</code></td><td>1B</td><td><code>%c</code></td><td><code>%c</code></td><td>1 文字（中身は文字コードの数値。<code>'A'</code>=65, <code>'0'</code>=48）</td></tr>
                  <tr><td><code>char[]</code> / <code>char *</code></td><td>文字数+1</td><td><code>%s</code></td><td><code>%15s</code></td><td>文字列。末尾の <code>'\0'</code>（0）が 1 バイト必要。<code>scanf</code> では <code>&amp;</code> 不要</td></tr>
                  <tr><td><code>T *</code>（ポインタ）</td><td>8B</td><td><code>%p</code></td><td>—</td><td>変数の番地（アドレス）。<code>p + 1</code> は <code>sizeof(T)</code> バイト進む</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="td-card stack">
            <h2>混同しやすい 3 つの「ゼロ」の違い</h2>
            <ConceptDiagram id="three-zeros" />
            <div className="prose small">
              <ul>
                <li><code>0</code>（数値のゼロ）: 整数の 0。C の条件式では <strong>0 が偽、0 以外が真</strong>。</li>
                <li><code>'\0'</code>（ヌル文字）: 文字列の終わりを表す 1 バイト（中身の数値は 0）。文字の <code>'0'</code>（文字コード 48）とは別物。</li>
                <li><code>NULL</code>（ヌルポインタ）: 「どこも指していない」ことを表すポインタ（番地が 0）。<code>*p</code> で読むとクラッシュする。</li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {tab === 'recipes' && (
        <div className="stack">
          <section className="td-card stack">
            <h2>1 行ずつ安全に読んで、末尾の改行を消す（fgets）</h2>
            <CodeView noLineNumbers code={`char line[256];\nwhile (fgets(line, sizeof(line), stdin) != NULL) {\n    char *nl = strchr(line, '\\n');\n    if (nl != NULL) *nl = '\\0';\n    printf("[%s]\\n", line);\n}`} />
          </section>

          <section className="td-card stack">
            <h2>文字列を比べる・安全にコピーする（string.h）</h2>
            <CodeView noLineNumbers code={`// 中身の比較は == ではなく strcmp（等しいとき 0）\nif (strcmp(cmd, "add") == 0) { ... }\n\n// 長さ制限付きコピー（最後に必ず '\\0' を入れる）\nstrncpy(dst, src, sizeof(dst) - 1);\ndst[sizeof(dst) - 1] = '\\0';`} />
          </section>

          <section className="td-card stack">
            <h2>実行時に配列を借りて広げ、必ず返す（malloc / realloc / free）</h2>
            <CodeView noLineNumbers code={`int cap = 4, n = 0;\nint *a = malloc(sizeof(int) * cap);\nif (a == NULL) return 1;\n\n// 容量が足りなくなったら一時変数 tmp で受けて 2 倍に広げる\nif (n == cap) {\n    int *tmp = realloc(a, sizeof(int) * cap * 2);\n    if (tmp == NULL) { free(a); return 1; }\n    a = tmp;\n    cap *= 2;\n}\n\nfree(a);\na = NULL;`} />
          </section>

          <section className="td-card stack">
            <h2>ファイルを読み書きして閉じる（fopen / fclose）</h2>
            <CodeView noLineNumbers code={`FILE *fp = fopen("stock.txt", "r"); // "w": 書き直し, "a": 追記\nif (fp == NULL) {\n    printf("開けません\\n");\n    return 1;\n}\nchar name[16];\nint qty;\nwhile (fscanf(fp, "%15s %d", name, &qty) == 2) {\n    printf("%s: %d\\n", name, qty);\n}\nfclose(fp);`} />
          </section>
        </div>
      )}

      {tab === 'errors' && (
        <div className="stack">
          <h2>よくあるエラー・クラッシュと直し方</h2>
          <div className="td-table-wrap">
            <table className="td-table">
              <thead>
                <tr><th>エラー / 症状</th><th>よくある原因</th><th>確認・修正ポイント</th></tr>
              </thead>
              <tbody>
                <tr><td><code>scanf</code> で落ちる / 値が入らない</td><td><code>&amp;</code> の付け忘れ、または <code>double</code> に <code>%f</code></td><td>数値変数には <code>&amp;x</code>、<code>double</code> は <code>%lf</code>、文字列配列は <code>&amp;</code> 不要</td></tr>
                <tr><td><code>implicit declaration of function</code>（gcc/clang）</td><td><code>#include</code> 忘れ、または関数定義が <code>main</code> より後</td><td>必要なヘッダ（<code>stdlib.h</code>, <code>string.h</code> 等）を書く・プロトタイプ宣言を上に書く</td></tr>
                <tr><td><code>Segmentation fault</code></td><td><code>NULL</code> 参照、配列の範囲外、<code>free</code> 後の参照</td><td><code>fopen</code>/<code>malloc</code> の <code>NULL</code> チェック、添字 <code>0 .. n-1</code>、<code>free(p); p = NULL;</code></td></tr>
                <tr><td><code>AddressSanitizer: heap-buffer-overflow</code></td><td><code>malloc</code> した領域の後ろにはみ出し（<code>'\0'</code> 分の +1 忘れ等）</td><td>文字列は <code>strlen(s) + 1</code> バイト確保、ループ上限 <code>i &lt; n</code> を確認</td></tr>
                <tr><td>文字列比較 <code>if (s == "ok")</code> が偽になる</td><td>中身ではなくアドレス（番地）を比べている</td><td><code>strcmp(s, "ok") == 0</code> を使う</td></tr>
                <tr><td><code>if (x = 0)</code> で必ず偽になる</td><td>比較 <code>==</code> のつもりで代入 <code>=</code> を書いた</td><td>比較は <code>==</code>。gcc の <code>-Wall</code> を付けると警告してくれる</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'local' && (
        <div className="stack">
          <section className="td-card stack">
            <h2>1. 自分の PC にコンパイラを入れる</h2>
            <div className="prose small">
              <ul>
                <li><strong>Mac</strong>: ターミナルで <code>xcode-select --install</code> を実行（<code>clang</code> / <code>gcc</code> が入ります）。</li>
                <li><strong>Windows</strong>: WSL（Ubuntu）を入れて <code>sudo apt install build-essential</code>、または MSYS2 で <code>gcc</code> を導入。</li>
                <li><strong>Linux</strong>: <code>sudo apt install build-essential</code>（Ubuntu/Debian 系）。</li>
              </ul>
            </div>
          </section>

          <section className="td-card stack">
            <h2>2. 本物の C で安全にビルド＆実行するコマンド</h2>
            <p className="small muted">このサイトが自動で守ってくれていた「範囲外アクセス」「解放後の使用」「メモリリーク」は、本物のコンパイラに <code>-fsanitize=address,undefined</code> を付けると同じように検出できます。</p>
            <CodeView noLineNumbers code={`# 警告を全部出し、メモリ安全チェック(ASan/UBSan)付きでビルド\ngcc -Wall -Wextra -g -fsanitize=address,undefined main.c -o app\n\n# 実行（ファイルから入力を渡すこともできる）\n./app\n./app < input.txt\ncat sample.txt | ./app`} />
          </section>

          <section className="td-card stack">
            <h2>3. このサイトの機能 ＝ 本物の開発ツールの対応表</h2>
            <div className="td-table-wrap">
              <table className="td-table">
                <thead>
                  <tr><th>C のみちの機能</th><th>本物の C 開発での対応</th></tr>
                </thead>
                <tbody>
                  <tr><td>「1 行進める」ステップ実行</td><td>VS Code デバッガ / <code>lldb</code> / <code>gdb</code> のステップオーバー（Next）</td></tr>
                  <tr><td>スタック・変数のメモリ図</td><td>デバッガの「変数（Variables）」＋「コールスタック（Call Stack）」ビュー</td></tr>
                  <tr><td>範囲外・解放後アクセス検知</td><td><code>-fsanitize=address,undefined</code>（ASan / UBSan）</td></tr>
                  <tr><td>「試しに実行」の入力欄</td><td>ターミナルのリダイレクト <code>./app &lt; input.txt</code> やパイプ</td></tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="td-card stack">
            <h2>4. 次のステップ（複数ファイル分割＆マイコン）</h2>
            <div className="prose small">
              <ul>
                <li><strong>複数ファイルに分ける</strong>: 構造体や関数の宣言を <code>item.h</code>（<code>#pragma once</code> 付き）に、中身を <code>item.c</code> に書き、<code>gcc -Wall -Wextra main.c item.c -o app</code> でまとめてビルドします。</li>
                <li><strong>コマンドライン引数</strong>: <code>int main(int argc, char *argv[])</code> にすると <code>./app stock.txt</code> のように起動時の引数を受け取れます。エラー表示は <code>fprintf(stderr, ...)</code> へ出し、失敗時は <code>return 1;</code> で終了します。</li>
                <li><strong>マイコンへ進む人が次に知る 4 つ</strong>: ①幅固定型（<code>&lt;stdint.h&gt;</code> の <code>uint8_t</code>, <code>uint32_t</code>）、②ビット演算（<code>&amp;</code>, <code>|</code>, <code>&lt;&lt;</code> で特定ビットを操作）、③レジスタ（決まった番地へのポインタ読み書き）、④割り込みと <code>volatile</code>。</li>
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
