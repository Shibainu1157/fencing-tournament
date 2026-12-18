document
  .querySelectorAll('.fnButton')
  .forEach(
    (b) =>
      (b.onclick = () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'))),
  );
