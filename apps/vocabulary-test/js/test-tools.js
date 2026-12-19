(() => {
  'use strict';
  // One annotation layer for either a single question or a complete listening part.
  function underline(sheet, toolbar, save) {
    const [pen,undo,clear] = toolbar.querySelectorAll('button');
    let tokens = [], marks = new Set(), history = [], drag;
    function paint() {
      tokens.forEach((el,i) => el.classList.toggle('marked',marks.has(i)));
      undo.disabled = !history.length;
      clear.disabled = !marks.size;
    }
    function apply(next, remember = true) {
      if (remember) history.push(marks);
      if (history.length > 30) history.shift();
      marks = next;
      paint();
      save([...marks]);
    }
    pen.onclick = () => {
      const on = sheet.classList.toggle('pen');
      pen.setAttribute('aria-pressed',String(on));
      toolbar.querySelector('small').hidden = !on;
    };
    undo.onclick = () => { if (history.length) apply(history.pop(), false); };
    clear.onclick = () => apply(new Set());
    sheet.addEventListener('click', e => {
      if (sheet.classList.contains('pen') && e.target.closest('.token')) e.stopPropagation();
    }, true);
    function indexAt(e) {
      const token = document.elementFromPoint(e.clientX,e.clientY)?.closest('.token');
      return token && sheet.contains(token) ? Number(token.dataset.index) : null;
    }
    sheet.onpointerdown = e => {
      if (!sheet.classList.contains('pen') || !e.isPrimary || e.button !== 0 || !e.target.matches('.token')) return;
      const start = Number(e.target.dataset.index);
      drag = {id:e.pointerId,start,last:start,erase:marks.has(start)};
      sheet.setPointerCapture(e.pointerId);
    };
    sheet.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const idx = indexAt(e);
      if (idx === null || idx === drag.last) return;
      drag.last = idx;
      paint();
      for (let i=Math.min(drag.start,idx);i<=Math.max(drag.start,idx);i++) tokens[i].classList.toggle('marked',!drag.erase);
    };
    sheet.onpointerup = e => {
      if (drag?.id !== e.pointerId) return;
      const {start,erase} = drag, end = indexAt(e) ?? drag.last;
      drag = null;
      const next = new Set(marks);
      for (let i=Math.min(start,end);i<=Math.max(start,end);i++) erase ? next.delete(i) : next.add(i);
      apply(next);
    };
    sheet.onlostpointercapture = sheet.onpointercancel = () => { if (drag) { drag = null; paint(); } };
    return function render(saved = []) {
      drag = null; tokens = []; history = [];
      for (const field of sheet.querySelectorAll('[data-markable]')) {
        const fragments = document.createDocumentFragment();
        for (const piece of field.textContent.match(/\S+|\s+/gu) || []) {
          if (!piece.trim()) { fragments.append(piece); continue; }
          const part = document.createElement('span');
          part.className = 'token';
          part.dataset.index = tokens.length;
          part.textContent = piece;
          tokens.push(part);
          fragments.append(part);
        }
        field.replaceChildren(fragments);
      }
      marks = new Set(Array.isArray(saved) ? saved.filter(i => Number.isInteger(i) && tokens[i]) : []);
      paint();
    };
  }
  function palette(grid, entries, jump) {
    if (grid.children.length !== entries.length) grid.replaceChildren(...entries.map((_, i) => {
      const btn = document.createElement('button');
      btn.textContent = i+1;
      btn.onclick = () => jump(i);
      return btn;
    }));
    entries.forEach(({answer, flag, current}, i) => {
      const el = grid.children[i];
      el.setAttribute('aria-label','Câu '+(i+1)+(answer?', chọn '+answer:', chưa chọn')+(flag?', đã đánh dấu':''));
      if (current) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
      el.classList.toggle('answered',!!answer);
      el.classList.toggle('flagged',!!flag);
    });
  }
  const time = seconds => [Math.floor(seconds / 60),seconds % 60].map(v=>String(v).padStart(2,'0')).join(':');
  window.TestTools = {underline,palette,time};
})();
