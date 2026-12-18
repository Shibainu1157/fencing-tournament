# Fencing Tournament Manager ・ 分割版 39

## GitHub Pages への配置

ZIPを展開し、index.html が従来の index.html と同じ階層になるよう、js、css、assets、manuals を含む全ファイルをまとめて配置します。既存の検索確認用ファイルやクラウド側の設定は残します。Node.js やビルド作業は不要です。HTMLだけの差し替えでは動作しません。

大会中の入れ替えは避け、更新前に大会のバックアップと旧サイト一式を保存してください。更新後に再読み込みし、デモ、通常版、結果表示を確認します。戻す場合は旧サイト一式を同じ階層へ復元します。

## 修正場所

JavaScript は通常の外部スクリプトです。既存のボタンから関数を呼べるようグローバルスコープを共有しています。app.html と demo.html の defer の記載順に読み込み、最後の start.js で初期表示します。共通ファイルを追加する場合は両方のHTMLに追加してください。更新時は対象ファイルを参照する各ページの ?v=38 などのバージョン番号を新しい番号にそろえます。

|対象|主なファイル（特記以外は js/ 内）|
|---|---|
|ホーム|index.html、home-language.js、home-menu.js、home-features.js、recommend.js|
|通常版とデモの切り替え|tournament-mode.js は端末保存、demo-mode.js はメモリ上の見本大会。デモから本番公開用の sharing.js は読み込まない|
|初期状態・翻訳・画面|core.js、event.js、i18n.js、ui.js。画面ごとの短い案内は各機能にも含む|
|参加者と出欠|roster.js、attendance.js、qualification.js|
|予選と通過判定|pools.js、scores.js、rankings.js、qualification.js|
|決勝トーナメント|draw.js は対戦・順位計算、bracket.js は表示、elimination.js は得点編集、standings.js は順位表|
|団体・進行・掲示|teams.js、schedule.js、board.js|
|保存と復元|storage.js、validation.js、snapshots.js、backup.js、restore.js|
|履歴と設定|audit.js、history.js、settings.js|
|印刷と出力|print.js、paper.js、export.js、graphics.js、final.js|
|共有結果|results-page.js、sample-page.js。ルート直下の config.js、shared.js、sharing.js、qrcode.js、viewer.js、results.css は従来の場所を維持|
|デザイン・画像|css/、assets/。印刷の用紙サイズだけは HTML の pgst を動的に書き換える|
|説明書|manuals/ の一覧と5言語のPDF|

## 更新後の確認

1. デモで得点を変更し、再読み込みで見本の状態に戻ること、通常版の大会が変わらないことを確認します。
2. 通常版で名簿、プール、予選順位、決勝、最終順位を確認します。印刷プレビューに操作メニューが出ないことを確認します。
3. バックアップを出力し、テスト環境で復元して得点と順位を照合します。
4. 結果共有のプレビューを確認します。実際の公開には主催者による手動操作が必要です。

## デモ表示（38）

デモとサンプル結果にオレンジ色の識別帯、印刷用の透かしを追加しました。通常版の大会を安全に続けられるよう、デモから通常版へのリンクは別タブで開きます。今回の変更ファイルは app.html、demo.html、sample.html、css/demo.css、js/demo-mode.js、js/sample-page.js、js/board.js、MODULES.md です。

## プール結果（39）

通常版とデモ版ではプール戦の「総当たり表」を開きます。試合順での入力も引き続き利用できます。得点のセルから両者の得点を編集でき、確定した組の得点は解除するまで編集できません。選手名を押すと対戦詳細と通過状況が表示されます。未確定の組の順位は暫定です。組内順位は勝率、得失点差、総得点の順に比較し、同じ成績には同じ順位を表示します。

- js/pool-host.js で大会記録から表示用データを作成します。
- js/pool-grid.js と css/pool-grid.css が主催者・閲覧者共通の表を、js/pool-detail.js が選手別の結果を担当します。
- 公開時に選手名・所属・ピスト・開始時刻・審判名・得点・集計結果が共有されます。公開前に内容を確認してください。
- 既存の共有データは旧形式の一覧で表示されます。更新後に主催者が「最新結果を公開」を実行し、閲覧者が更新すると新しい総当たり表に切り替わります。閲覧ページを開いたままの場合はページも再読み込みしてください。
- 主催者は個別または全プールの印刷が可能です。閲覧者は表示中のプールを印刷できます。順位表の # はプール内順位、№ はプール内の選手番号です。
