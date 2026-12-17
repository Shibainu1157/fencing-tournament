# FENCING TOURNAMENT MANAGER

English-first landing page with English, 日本語, 繁體中文, Français and Español.

## Deploy
Upload `index.html`, `app.html`, `favicon.svg`, `.nojekyll` and this README to the root of your GitHub Pages repository. In Settings → Pages choose Deploy from a branch, main / (root).

## Source visibility / ソース公開について
The direct HTML download links have been removed as a deterrent to casual copying. All files served to a browser remain accessible to users, even when the development repository is private. No source encryption, obfuscation, or anti-debugging is applied. Keep the editable development copy private. A public Pages repository exposes its published files; true secrecy for core algorithms requires a server-side architecture.

HTMLダウンロード導線を削除しましたが、ソース閲覧・コピーの防止ではありません。元コードは非公開で保管し、公開前に著作権表示・利用条件を決定してください。ライセンスは未指定です。

## Notes
- The app opens with the selected site language; tournament calculation and data format are unchanged.
- No direct offline download is promoted. A separately obtained standalone HTML file can still be used offline.
- The supplied app retains its existing links, including donation links. No PWA or real-time synchronization added.
- Export JSON backups before switching origins. Test event rules, storage and printing before live use.
- Verify naming, rights and license before public release. Screenshots show sample data in Japanese.


## Safety update (2026-12-17)
- Score limits: individual 5/15 by default, configurable 1–99 before scores; team 45.
- Bracket score entry requires finalized pools.
- Relay results are committed only when all 9 relays are entered; clearing the relay clears the match result.
- Reserved strips are excluded from repeated automatic assignment, including other categories.
- Match CSV handles unresolved ties and team pools.
- 40 regression tests and 12 boundary tests passed in local Chromium with simulated storage. Live deployment, real storage restart and physical printing not verified.
- Export a JSON backup before replacing app.html. Review any legacy score warnings; existing stored results are not automatically rewritten.
