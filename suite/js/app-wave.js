(() => {
  'use strict';
  const files = new URL('../wave/', document.currentScript.src);
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  for (const wave of document.querySelectorAll('[data-app-wave]')) {
    const games = shuffle(['grammar', 'dictation', 'sky', 'word', 'space', 'poker']);
    const picks = shuffle(['lexicalspace', 'companion', 'test', ...games.slice(0, 2)]);
    wave.replaceChildren(...picks.map((name, i) => {
      const icon = document.createElement('img');
      icon.alt = '';
      icon.width = icon.height = 52;
      icon.src = new URL(name + '.webp', files).href;
      icon.style.setProperty('--step', i);
      return icon;
    }));
    wave.dataset.started = String(performance.now());
  }
})();
