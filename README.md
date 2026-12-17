# FencingFlow — 公式紹介サイト / Official website

このパッケージは公式紹介サイトと既存の大会管理アプリをまとめた静的サイトです。

## ファイル
- `index.html`: 日英切替対応の紹介サイト（画面画像は内蔵）
- `app.html`: 提供されたプロフェッショナルUI版（アプリ本体は変更していません）
- `favicon.svg`: サイトアイコン
- `.nojekyll`: GitHub Pages用

## 公開手順
1. GitHubで公開用リポジトリを作成する。
2. このフォルダーの中身をリポジトリのルートへアップロードする。
3. Settings → Pages → Build and deployment の Source で Deploy from a branch を選択。
4. `main` / `(root)` を選び Save。公開URLはPagesの画面で確認する。

## 注意
- FencingFlowは仮の名称です。公開前に名称・商標、第三者素材とコードの利用権、ライセンスを確認してください。
- 公開版アプリのURLが変わると、従来のローカル保存データを直接読めないことがあります。既存の大会はJSONでバックアップしてから移行してください。
- サイトは静的HTMLのみ。外部の分析ツールは追加していません。アプリ内の既存の外部寄付リンクはそのままです。
- デモ環境、PWA、端末間同期は未追加です。サンプル画面は操作可能なデモではありません。
- ライセンスは未指定のため、LICENSEは含めていません。公開前に決定してください。
- 本番前に大会規定に合わせ、得点・順位・印刷・バックアップをテストしてください。

## English
Upload the contents to the repository root and enable GitHub Pages from the `main` branch, root directory. The landing page has Japanese and English localization; `app.html` is the supplied existing tournament manager. Back up event data to JSON before switching origins. Verify naming, rights, license and competition rules before publication. No PWA or multi-device synchronization is included.
