# なぎ

スマホをつい見すぎてしまう人のための、刺激と習慣の記録サイトです。見た時間が増えるほど、画面の海の波が高くなります。

- **つい見たくなったとき:** 1分間の呼吸をしてから、見ないか、時間を決めて見るかを選びます。
- **記録:** 見た時間と、散歩や読書などの静かな時間を残します。
- **ふりかえり:** 1週間の合計と、見たくなりやすい時間帯が分かります。

脳内のドーパミンを測るものではなく、医療や治療の代わりにもなりません。

## 技術

HTML / CSS / JavaScript のみで、フレームワークやビルドは使っていません。記録は使う人のブラウザの localStorage だけに保存し、サーバーには送りません。文字の表示には Google Fonts を読み込みます。

```
index.html             画面の骨組み
about.html             使い方と記録の扱い(検索からの入口も兼ねる)
sitemap.xml            Google検索向けのページ一覧
google448c5b121a98f7cf.html  Search Consoleの確認用(消すと確認が外れる)
manifest.webmanifest   ホーム画面に追加するための設定
sw.js                  オフライン対応
articles/              検索から来た人向けの記事(追加したら sitemap.xml と about.html にも載せる)
css/style.css          見た目
js/main.js             ボタンなどの操作
js/views.js            画面の描画
js/store.js            記録と設定の保存、バックアップ
js/breath.js           1分間の呼吸
js/sample.js           ふりかえり画面の見本データ
js/util.js             日付などの共通処理
icons/                 アイコン
```

## 手元で動かす

```sh
python3 -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。`index.html` を直接開いても動きません。

ファイルを追加したときは、オフラインでも読めるように `sw.js` の `FILES` に加えます。

## 公開

公開先は https://shetori7.github.io/Nagi/ を想定しています。URLを変えるときは、`index.html`、`about.html`、`sitemap.xml` のURLも書き換えます。

GitHub の Settings > Pages で、Source を「Deploy from a branch」、Branch を `main` と `/(root)` にして保存します。
