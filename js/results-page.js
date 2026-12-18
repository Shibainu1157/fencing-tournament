(() => {
  const language = document.querySelector('#language'),
    results = document.querySelector('#results');
  function safetyText(ja, en, zh, fr, es) {
    return { ja, en, 'zh-TW': zh, fr, es }[language.value] || en;
  }
  function viewerSupport() {
    return `<aside class="ftm-give noprint" id="support"><div><b>OPEN FENCING PROJECT</b><h2>${safetyText('Open Fencingを応援する', 'Support Open Fencing', '支持 Open Fencing', 'Soutenir Open Fencing', 'Apoya a Open Fencing')}</h2><p>${safetyText('試合結果をチェックしてくださり、ありがとうございます。皆さまの応援が、QRコードで結果を無料で共有できる仕組みを支えます。', 'Thanks for following the tournament. Your support helps keep QR code results sharing free for everyone.', '感謝您關注比賽。您的支持讓大家能繼續免費透過 QR 碼分享賽果。', 'Merci de suivre le tournoi. Votre soutien permet de maintenir le partage gratuit des résultats par code QR.', 'Gracias por seguir el torneo. Tu apoyo nos ayuda a mantener gratuito el servicio de resultados por código QR.')}</p><a class="give-now" href="https://www.buymeacoffee.com/openfencing" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><span aria-hidden="true">🤺</span> ${safetyText('1ドルから応援する', 'Support us from $1', '1 美元起支持我們', 'Nous soutenir dès 1 $ US', 'Apóyanos desde 1 USD')}</a><ul class="gift-info"><li>${safetyText('1回限りのご支援が可能', 'One-time support available', '可單次贊助', 'Don ponctuel possible', 'Puedes hacer una aportación única')}</li><li>${safetyText('単発支援は会員登録不要', 'No account needed for one-time support', '單次贊助無需註冊', 'Aucun compte requis pour un don ponctuel', 'Sin registro para aportaciones únicas')}</li><li>${safetyText('単発支援は自動継続なし', 'One-time payments never renew', '單次贊助不會自動續扣', 'Aucun renouvellement pour un don ponctuel', 'Las aportaciones únicas no se renuevan')}</li><li>${safetyText('外部サービスの Buy Me a Coffee で決済', 'Payment on the external site Buy Me a Coffee', '透過外部平台 Buy Me a Coffee 付款', 'Paiement sur le site externe Buy Me a Coffee', 'Pago en el sitio externo Buy Me a Coffee')}</li><li>${safetyText('当サイトはカード番号を取得・保存しません', 'Open Fencing never collects or stores card numbers', '本站不會取得或儲存卡號', 'Open Fencing ne collecte et ne conserve aucun numéro de carte', 'Open Fencing no recopila ni guarda números de tarjeta')}</li></ul><small>${safetyText('応援は任意です。すべての機能を無料で使えます。', 'Support is optional. All features are free.', '支持完全自願，所有功能皆免費。', 'Le soutien est facultatif. Toutes les fonctionnalités sont gratuites.', 'Tu apoyo es opcional. Todas las funciones son gratuitas.')}</small></div><a class="give-code" href="https://www.buymeacoffee.com/openfencing" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><img src="assets/support-qr.webp" alt="Buy Me a Coffee · openfencing">${safetyText('スマホで読み取って応援', 'Scan to support', '掃碼支持', 'Scannez pour soutenir', 'Escanea para apoyar')}</a></aside>`;
  }
  function sync() {
    const panel = document.querySelector('#support');
    if (!results.childElementCount) {
      panel?.remove();
      return;
    }
    if (panel?.lang === language.value) return;
    panel?.remove();
    document.querySelector('main').insertAdjacentHTML('afterend', viewerSupport());
    document.querySelector('#support').lang = language.value;
  }
  new MutationObserver(sync).observe(results, { childList: true });
  language.addEventListener('change', sync);
  sync();
})();
