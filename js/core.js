const KEY = 'fencing-tournament-v2';
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const uid = () => Math.random().toString(36).slice(2, 9);
let G,
  PR = false;
let H = { undo: [], redo: [], last: null, t: 0 };
const LIBK = 'fencing-library-v1';
let LIB = [];
let LT = null,
  RL = null;
function renderLater() {
  clearTimeout(RL);
  RL = setTimeout(function f() {
    const a = document.activeElement,
      t = a && a.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') {
      RL = setTimeout(f, 600);
      return;
    }
    render();
  }, 350);
}
