# 株式会社O-kun 公式サイト

公開 URL: https://ohkun1121-del.github.io/ohkun/

GitHub Pages で公開する静的サイト。ビルドは不要で、ファイルをそのまま配信する（`.nojekyll` で Jekyll の変換を止めている）。

## ページ

| URL | ファイル | 中身 |
|---|---|---|
| `/ohkun/` | `index.html` | トップ（事業内容・進め方・会社概要・お問い合わせフォーム） |
| `/ohkun/web/` | `web/index.html` | ホームページ制作・運用（料金・進め方・よくある質問） |
| `/ohkun/ai/` | `ai/index.html` | AI導入支援・AIコンサルティング・AI研修 |
| `/ohkun/ai/subsidy/` | `ai/subsidy/index.html` | 徳島県「学生起業家AI等導入枠」の補助金を使った AI 導入 |
| `/ohkun/company/` | `company/index.html` | 会社概要 |
| `/ohkun/faq/` | `faq/index.html` | よくある質問（FAQPage の構造化データ付き） |
| `/ohkun/privacy/` | `privacy/index.html` | プライバシーポリシー |
| — | `404.html` | 見つからないページ（検索に出さない） |

お問い合わせフォームはトップの `#contact` だけに置く。下層ページの相談ボタンは `../?kind=<相談の種類>#contact` に飛び、フォームの「ご相談の種類」を選んだ状態で開く。

## フォルダ構成

```
.
├── index.html, 404.html, web/ ai/ company/ faq/ privacy/   各ページ
├── assets/
│   ├── css/style.css   全ページ共通のスタイル
│   ├── js/main.js      スマホのメニューとお問い合わせフォームの送信
│   └── img/            ロゴ（webp）・ファビコン・アプリ用アイコン
├── og.jpg              SNS で共有したときの画像（1200×630）
├── o-kun-logo.png      構造化データ・Google に渡すロゴ
├── sitemap.xml         検索エンジン向けのページ一覧
├── llms.txt            AI アシスタント向けの会社案内（公式情報の要約）
├── site.webmanifest    ホーム画面に追加したときの名前とアイコン
├── scripts/check.py    公開前の点検
└── .github/workflows/check.yml   push のたびに点検を自動で実行
```

`og.jpg` と `o-kun-logo.png` は、検索エンジンや Google ビジネス プロフィールがすでに URL を覚えているため、場所を変えない。

## 直すときの決まり

1. 文章を直すときは、会社の事実と食い違わないようにする（実績・数字を盛らない。料金や所在地を変えるときは代表に確認する）
2. ヘッダーとフッターは全ページに同じものが入っている。直すときは全ページをそろえる
3. ページを増やしたら、`sitemap.xml`・`llms.txt`・フッターのリンクに足す
4. `<title>`・`meta description`・`canonical`・`og:url`・JSON-LD（構造化データ）をページごとに書く。`canonical` と `og:url` は公開 URL と同じにする
5. 直したら点検を通す

```bash
python3 scripts/check.py
```

誤り（リンク切れ・canonical の誤り・sitemap の漏れ・JSON-LD の書き間違い・電話番号らしき文字列・禁止語など）が 0 件になるまで直す。表示はスマホ幅（375px）と PC 幅（1280px）で確かめる。

手元で見るときは、`/ohkun/` の下で開く必要がある（404 ページだけ `/ohkun/` から始まるパスを使っているため）。

```bash
mkdir -p /tmp/site && ln -sfn "$PWD" /tmp/site/ohkun && (cd /tmp/site && python3 -m http.server 8000)
```

ブラウザで http://localhost:8000/ohkun/ を開く。

## 検索（SEO）と AI 検索（AIO）の設定

- Search Console: 公式トップのプロパティで管理している。`sitemap.xml` を送信済み。ページを増やしたら再送信する
- 構造化データ: 全ページに Organization（会社）と BreadcrumbList（パンくず）、ページに応じて Service（料金付き）・FAQPage・AboutPage を入れている。Google の[リッチリザルト テスト](https://search.google.com/test/rich-results)で確かめられる
- `llms.txt`: ChatGPT などの AI アシスタントが公式情報を拾いやすいように置いている。ページの内容を変えたら合わせて直す
- `robots.txt` は置いていない。GitHub Pages のプロジェクトサイト（`/ohkun/` の下）に置いても検索エンジンは読まないため。独自ドメインに移したら、ドメインの直下に置く

## 期限のある情報

- `ai/subsidy/`・トップと `ai/` の補助金の案内・よくある質問の補助金の答え・`llms.txt` は、徳島県の補助金の申請締切（2027-01-29）と事業期間（2027-02-26 まで）を前提にしている。締切を過ぎたら、案内を下げるか「受付終了」に書き換える
