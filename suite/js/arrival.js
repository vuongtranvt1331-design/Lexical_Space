(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const here = new URL(location.href);
  const hub = new URL(el('hub').href);
  const book = new URL(el('notebook').href);
  const notebook = here.searchParams.get('app') === 'lexical' ||
    here.searchParams.has('deck') || here.searchParams.has('code') || here.hash.startsWith('#deck');
  // Only the known destinations and study parameters carry across to the new site.
  for (const key of ['user','mode','topic','deck','code']) {
    if (!here.searchParams.has(key)) continue;
    const value = here.searchParams.get(key);
    book.searchParams.set(key, value);
    if (!['deck','code'].includes(key)) hub.searchParams.set(key, value);
  }
  if (here.hash.startsWith('#deck')) book.hash = here.hash;
  el('hub').href = hub.href;
  el('notebook').href = book.href;
  const destination = notebook ? book : hub;
  const label = notebook ? 'LexicalSpace' : 'Arcade Hub';
  let remaining = 6000;
  let paused = false;
  let last = performance.now();
  let timer;
  function render() {
    el('offline').hidden = navigator.onLine;
    el('controls').hidden = !navigator.onLine;
    el('pause').textContent = paused ? 'Tiếp tục' : 'Tạm dừng';
    el('status').textContent = paused ? 'Đã tạm dừng chuyển trang.' :
      'Mở ' + label + ' sau ' + Math.ceil(remaining / 1000) + ' giây';
  }
  function tick() {
    const now = performance.now();
    if (!paused && navigator.onLine && !document.hidden) remaining -= now - last;
    last = now;
    if (remaining <= 0 && navigator.onLine && !document.hidden && !paused) {
      clearInterval(timer);
      location.replace(destination.href);
    } else render();
  }
  function sync() {
    last = performance.now();
    render();
  }
  el('pause').onclick = () => { paused = !paused; sync(); };
  addEventListener('offline', sync);
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', sync);
  addEventListener('pagehide', () => clearInterval(timer));
  addEventListener('pageshow', e => {
    if (e.persisted) {
      paused = true;
      sync();
      timer = setInterval(tick,200);
    }
  });
  sync();
  timer = setInterval(tick,200);
})();
