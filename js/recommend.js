(() => {
  const btn = document.querySelector('#recommend');
  const done = document.querySelector('#linkDone');
  const field = document.querySelector('#linkText');
  document.querySelectorAll('.mailSupport').forEach((link) => {
    link.addEventListener('click', () => {
      link.href =
        'mailto:open-fencing@dotmail.com?subject=' +
        encodeURIComponent('Open Fencing · ' + link.querySelector('span').textContent);
    });
  });
  btn.addEventListener('click', async () => {
    const url =
      'https://worldopenfencing.github.io/fencing-tournament/?lang=' +
      encodeURIComponent(document.documentElement.lang);
    done.hidden = field.hidden = true;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Open Fencing', url });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      done.hidden = false;
    } catch {
      field.value = url;
      field.hidden = false;
      field.focus();
      field.select();
    }
  });
})();
