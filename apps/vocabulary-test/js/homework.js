import { readPackage, fileLimit, letter, score } from './listening-format.js';

const $ = id => document.getElementById(id);
const audio = $('hwAudio'), sheet = $('hwSheet'), zone = $('assignmentDrop'), message = $('assignmentMessage');
const profile = window.SpaceSuite?.profile() || '';
let lesson, key, state, result, current = 0, audioUrl, clipEnd = Infinity, serial = 0;
let words = [], history = [], drag;
const create = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
const button = (text, action) => {
  const el = create('button', text);
  el.onclick = action;
  return el;
};
const focusTop = id => {
  $(id).focus({preventScroll:true});
  window.scrollTo(0, 0);
};
const fresh = () => ({answers:{}, marks:{}, track:0, submitted:false});
function resume() {
  const draft = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return draft;
    if (Number.isInteger(saved.track) && lesson.tracks[saved.track]) draft.track = saved.track;
    draft.submitted = saved.submitted === true;
    lesson.tracks.forEach((track, i) => {
      if (Array.isArray(saved.marks?.[i])) draft.marks[i] = saved.marks[i].filter(Number.isInteger);
      track.questions.forEach((q, j) => {
        const id = i + '-' + j, value = saved.answers?.[id];
        if (typeof value === 'string' && (!q.o.length || q.o.some((_, n) => letter(n) === value)))
          draft.answers[id] = value;
      });
    });
  } catch { /* The lesson is usable without persistent storage. */ }
  return draft;
}
function save() {
  try {
    if (!key) throw Error();
    localStorage.setItem(key, JSON.stringify(state));
    $('hwSaved').textContent = 'Đã lưu trên máy · Mở lại cùng tệp để tiếp tục';
  } catch {
    $('hwSaved').textContent = 'Chỉ lưu trong phiên này. Hãy tải bài làm trước khi thoát.';
  }
}
async function open(files) {
  if ($('setup').hidden) return;
  const ticket = ++serial;
  const file = files[0];
  message.className = '';
  try {
    if (files.length !== 1 || !/\.(html?|json)$/i.test(file.name))
      throw Error('Chọn một tệp bài nghe HTML hoặc JSON đã đóng gói, gồm đề và audio. Nếu nhận ZIP, hãy giải nén trước.');
    if (!file.size || file.size > fileLimit) throw Error('Tệp trống hoặc vượt quá 96 MB. Hãy kiểm tra lại tệp.');
    message.textContent = 'Đang đọc bài nghe trên thiết bị…';
    const bytes = await file.arrayBuffer();
    if (ticket !== serial || $('setup').hidden) return;
    const data = readPackage(new TextDecoder().decode(bytes), quiz => {
      message.textContent = '';
      document.dispatchEvent(new CustomEvent('test:quiz-file', {detail:{quiz,name:file.name}}));
      $('bankSelect').scrollIntoView({block:'center'});
    });
    if (!data) return;
    const digest = window.crypto?.subtle && await window.crypto.subtle.digest('SHA-256', bytes);
    if (ticket !== serial || $('setup').hidden) return;
    key = digest ? 'spacesuite:listening:v1:' + JSON.stringify([profile, [...new Uint8Array(digest)].join('.')]) : '';
    lesson = data;
    state = resume();
    $('hwTitle').textContent = lesson.title;
    $('hwInfo').textContent = lesson.tracks.length + ' phần · ' + lesson.total + ' câu · ' +
      (lesson.keyed === lesson.total ? 'Tự chấm' : lesson.keyed ? lesson.keyed+' câu tự chấm' : 'Giáo viên chấm');
    $('hwProgress').max = lesson.total;
    $('hwTracks').replaceChildren(...lesson.tracks.map((t, i) => {
      const item = button('', () => loadTrack(i));
      item.append(create('span', String(i+1).padStart(2,'0')), create('span', t.title), create('small'));
      return item;
    }));
    message.textContent = '';
    $('setup').hidden = true;
    $('homework').hidden = false;
    renderSession();
  } catch (error) {
    if (ticket === serial) {
      message.className = 'status';
      message.textContent = error.message;
    }
  }
}

$('assignmentFile').onchange = e => {
  if (e.target.files.length) open([...e.target.files]);
  e.target.value = '';
};
document.addEventListener('test:listening-file', e => open([e.detail]));
document.addEventListener('dragover', e => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  if (!$('setup').hidden) zone.classList.add('dragging');
});
document.addEventListener('dragleave', e => {
  if (!e.relatedTarget) zone.classList.remove('dragging');
});
document.addEventListener('drop', e => {
  zone.classList.remove('dragging');
  if (!e.dataTransfer?.files.length) return;
  e.preventDefault();
  open([...e.dataTransfer.files]);
});
function releaseSound() {
  clipEnd = Infinity;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  if (audioUrl) URL.revokeObjectURL(audioUrl);
  audioUrl = null;
}
$('hwClose').onclick = () => {
  save();
  releaseSound();
  $('homework').hidden = true;
  $('setup').hidden = false;
  lesson = state = result = key = null;
  sheet.replaceChildren();
  $('hwTracks').replaceChildren();
  $('hwClips').replaceChildren();
  $('hwTitle').textContent = $('hwTrack').textContent = $('hwScore').textContent = '';
  $('hwNext').onclick = null;
  $('hwHint').hidden = true;
  $('hwPen').setAttribute('aria-pressed', 'false');
  sheet.classList.remove('pen');
  words = history = [];
  focusTop('assignmentFile');
};
function progress() {
  let count = 0;
  lesson.tracks.forEach((t, i) => {
    const n = t.questions.filter((_, j) => state.answers[i+'-'+j]?.trim()).length;
    $('hwTracks').children[i].lastChild.textContent = n + '/' + t.questions.length;
    count += n;
  });
  $('hwProgress').value = count;
  $('hwCount').textContent = (result ? 'Đã nộp · ' : 'Đã làm ') + count + '/' + lesson.total + ' câu';
  return count;
}
function renderSession() {
  result = state.submitted ? score(lesson, state.answers) : null;
  $('hwSubmit').hidden = !!result;
  $('hwDownload').hidden = $('hwRetry').hidden = !result;
  const panel = $('hwScore');
  panel.hidden = !result;
  panel.replaceChildren();
  if (result) {
    panel.append(create('h2', result.grade === null ? 'Đã hoàn thành bài làm' : 'Kết quả · ' + result.grade + '/10'));
    const lines = [];
    if (lesson.keyed) lines.push('Đúng ' + result.correct + '/' + lesson.keyed + ' câu có đáp án.');
    if (lesson.total > lesson.keyed) lines.push((lesson.total-lesson.keyed)+' câu cần giáo viên chấm.');
    if (result.filled < lesson.total) lines.push('Bỏ trống '+(lesson.total-result.filled)+' câu.');
    panel.append(create('p', lines.join(' ')), create('p','Bài làm lưu trên máy. Chọn “Tải bài làm” để gửi kết quả cho giáo viên.'));
  }
  loadTrack(state.track, false);
  focusTop(result ? 'hwScore' : 'hwTitle');
  if (result) panel.scrollIntoView({block:'nearest'});
}
function loadTrack(i, scroll = true) {
  releaseSound();
  current = state.track = i;
  const t = lesson.tracks[i];
  [...$('hwTracks').children].forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
  $('hwTrack').textContent = t.title;
  $('hwPrevious').hidden = i === 0;
  const last = i === lesson.tracks.length - 1;
  $('hwNext').textContent = !last ? 'Phần sau →' : result ? 'Tải bài làm' : 'Nộp bài';
  $('hwNext').onclick = !last ? () => loadTrack(i+1) : result ? download : confirmAction;
  $('hwAudioError').textContent = '';
  const chunks = [];
  for (let pos = 0; pos < t.sound.length; pos += 65536) {
    const chunk = atob(t.sound.slice(pos,pos+65536));
    chunks.push(Uint8Array.from(chunk, char => char.charCodeAt(0)));
  }
  audioUrl = URL.createObjectURL(new Blob(chunks, {type:t.mime}));
  audio.src = audioUrl;
  audio.defaultPlaybackRate = audio.playbackRate = Number($('hwSpeed').value);
  const clips = $('hwClips');
  clips.replaceChildren();
  if (t.parts.length) {
    clips.append(button('Nghe cả bài', () => play(0,Infinity)));
    t.parts.forEach(([start,end],j) => clips.append(button('Câu '+t.questions[j].num, () => play(start,end))));
  }
  renderSheet(t);
  progress();
  save();
  if (scroll) {
    $('hwTrack').focus({preventScroll:true});
    $('hwTrack').closest('.hw-player').scrollIntoView({block:'start'});
  }
}
function play(start, end) {
  clipEnd = end;
  audio.currentTime = start;
  audio.play().catch(error => { if (error.name !== 'AbortError') $('hwAudioError').textContent = 'Không phát được đoạn nghe. Hãy thử lại bằng nút phát.'; });
}
audio.ontimeupdate = () => {
  if (audio.currentTime >= clipEnd) { audio.pause(); clipEnd = Infinity; }
};
audio.onerror = () => {
  if (audioUrl) $('hwAudioError').textContent = 'Không phát được audio. Hãy thử trình duyệt khác hoặc nhờ giáo viên xuất lại bằng MP3.';
};
$('hwSpeed').onchange = e => { audio.playbackRate = Number(e.target.value); };
$('hwPrevious').onclick = () => loadTrack(current - 1);

function withWords(el, text) {
  for (const piece of text.match(/\S+|\s+/gu) || []) {
    if (!piece.trim()) { el.append(piece); continue; }
    const part = create('span', piece, 'token');
    part.dataset.index = words.length;
    words.push(part);
    el.append(part);
  }
  return el;
}
function renderSheet(t) {
  words = []; history = []; drag = null;
  sheet.replaceChildren();
  if (t.intro) sheet.append(withWords(create('p','','hw-intro'),t.intro));
  t.questions.forEach((q,j) => {
    const id = current+'-'+j;
    const group = create('section','','hw-question panel');
    const title = create('h3');
    title.append(create('span', String(q.num), 'hw-num'), withWords(create('span'),q.q));
    group.append(title);
    const grade = result?.rows[current][j];
    if (q.o.length) {
      q.o.forEach((option,n) => {
        const value = letter(n);
        const choice = button('', () => {
          if (result) return;
          state.answers[id] = state.answers[id] === value ? '' : value;
          for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === state.answers[id]));
          progress(); save();
        });
        choice.className = 'option hw-option';
        choice.value = value;
        choice.disabled = !!result;
        choice.setAttribute('aria-pressed',String(value === state.answers[id]));
        choice.append(create('span', value,'key'),withWords(create('span'),option));
        if (result && value === q.a) choice.classList.add('hw-right');
        group.append(choice);
      });
    } else {
      const input = create('input');
      input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false;
      input.placeholder = 'Nhập câu trả lời';
      input.setAttribute('aria-label','Câu '+q.num);
      input.value = state.answers[id] || '';
      input.readOnly = !!result;
      input.oninput = () => { state.answers[id] = input.value; progress(); save(); };
      group.append(input);
    }
    if (grade) {
      const label = grade.right === null ? 'Giáo viên chấm' : grade.right ? 'Đúng' : grade.response ? 'Sai' : 'Bỏ trống';
      group.append(create('p', label + (q.a ? ' · Đáp án đúng là ' + q.a : ''), grade.right === null ? 'note' : grade.right ? 'correct' : 'wrong'));
    }
    sheet.append(group);
  });
  if (t.tip) sheet.append(create('p', (t.tipTitle ? t.tipTitle+' · ' : '') + t.tip, 'hw-intro'));
  paint();
}

function paint() {
  const marks = new Set(state.marks[current]);
  words.forEach((w,i) => w.classList.toggle('marked', marks.has(i)));
  $('hwUndo').disabled = !history.length;
  $('hwClear').disabled = !marks.size;
}
function setMarks(next) {
  history.push(state.marks[current] || []);
  if (history.length > 30) history.shift();
  state.marks[current] = [...next];
  paint(); save();
}
$('hwUndo').onclick = () => { state.marks[current] = history.pop(); paint(); save(); };
$('hwClear').onclick = () => setMarks([]);
$('hwPen').onclick = () => {
  const on = sheet.classList.toggle('pen');
  $('hwPen').setAttribute('aria-pressed',String(on));
  $('hwHint').hidden = !on;
};
sheet.addEventListener('click', e => {
  if (sheet.classList.contains('pen') && e.target.closest('.token')) e.stopPropagation();
}, true);
sheet.onpointerdown = e => {
  if (!sheet.classList.contains('pen') || !e.isPrimary || e.button !== 0 || !e.target.matches('.token')) return;
  const start = Number(e.target.dataset.index);
  drag = {id:e.pointerId,start,last:start,erase:state.marks[current]?.includes(start)};
  sheet.setPointerCapture(e.pointerId);
};
sheet.onpointermove = e => {
  if (drag?.id !== e.pointerId) return;
  const token = document.elementFromPoint(e.clientX,e.clientY)?.closest('.token');
  if (!token || !sheet.contains(token)) return;
  drag.last = Number(token.dataset.index);
  paint();
  for (let i=Math.min(drag.start,drag.last);i<=Math.max(drag.start,drag.last);i++) words[i].classList.toggle('marked',!drag.erase);
};
sheet.onpointerup = e => {
  if (drag?.id !== e.pointerId) return;
  const {start,last,erase} = drag;
  drag = null;
  const next = new Set(state.marks[current]);
  for (let i=Math.min(start,last);i<=Math.max(start,last);i++) erase ? next.delete(i) : next.add(i);
  setMarks(next);
};
sheet.onlostpointercapture = sheet.onpointercancel = () => { if (drag) { drag = null; paint(); } };

function confirmAction() {
  audio.pause();
  $('hwConfirmTitle').textContent = result ? 'Làm lại bài nghe?' : 'Nộp bài nghe?';
  const empty = lesson.total - progress();
  $('hwWarning').textContent = result ? 'Bài làm và phần gạch chân trên máy sẽ được thay thế.' :
    (empty ? 'Bạn còn '+empty+' câu bỏ trống. ' : 'Bạn đã trả lời đủ các câu. ') +
    (lesson.keyed ? 'Sau khi nộp, bạn có thể xem đáp án.' : 'Bài này cần giáo viên chấm.');
  $('hwConfirm').textContent = result ? 'Làm lại' : 'Nộp bài';
  $('hwDialog').showModal();
}
$('hwSubmit').onclick = $('hwRetry').onclick = confirmAction;
$('hwCancel').onclick = () => $('hwDialog').close();
$('hwConfirm').onclick = () => {
  $('hwDialog').close();
  if (result) state = fresh();
  else { state.submitted = true; state.track = 0; }
  renderSession();
};
function download() {
  if (!result) return;
  const lines = [lesson.title, profile || 'Khách', 'Đã làm '+result.filled+'/'+lesson.total+' câu'];
  if (lesson.keyed) lines.push('Đúng '+result.correct+'/'+lesson.keyed+' câu có đáp án · '+result.grade+'/10');
  lesson.tracks.forEach((t,i) => {
    lines.push('',(i+1)+'. '+t.title);
    t.questions.forEach((q,j) => {
      const {right,response} = result.rows[i][j];
      lines.push(q.num+'. '+q.q, '  '+(response || 'Bỏ trống')+' · '+(right === null ? 'Giáo viên chấm' : right ? 'Đúng' : 'Đáp án đúng là '+q.a));
    });
  });
  const link = create('a');
  link.download = ('Bài làm - '+lesson.title).replace(/[\\/:*?"<>|]/g,' ').slice(0,120)+'.txt';
  link.href = URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
$('hwDownload').onclick = download;
