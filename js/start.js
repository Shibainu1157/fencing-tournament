setInterval(refreshGuard, 15000);
G = initialEvent();
norm();
try {
  const siteLang = new URLSearchParams(location.search).get('lang');
  if (['en', 'ja', 'zh-TW', 'fr', 'es'].includes(siteLang)) G.lang = siteLang;
} catch (e) {}
render();
show36();
