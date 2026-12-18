(() => {
  const b = document.querySelector('#menu33'),
    n = document.querySelector('#mobile33'),
    a = document.querySelector('.dock33');
  function toggle(on) {
    n.hidden = !on;
    b.setAttribute('aria-expanded', String(on));
  }
  b.onclick = () => toggle(n.hidden);
  document.addEventListener('click', (e) => {
    if (!b.contains(e.target)) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !n.hidden) {
      toggle(false);
      b.focus();
    }
  });
  const update = () =>
    a.classList.toggle(
      'show',
      document.querySelector('.hero').getBoundingClientRect().bottom < 60 &&
        document.querySelector('.cta').getBoundingClientRect().top > innerHeight - 60,
    );
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
