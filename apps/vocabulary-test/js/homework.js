import { readPackage, fileLimit, letter, score } from './listening-format.js';

const $ = id => document.getElementById(id);
const audio = $('hwAudio'), sheet = $('hwSheet'), zone = $('assignmentDrop'), message = $('assignmentMessage');
const profile = window.SpaceSuite?.profile() || '';
let lesson, key, state, result, current = 0, audioUrl, clipEnd = Infinity, serial = 0;
let clock, entries = [], active = 0;
const tools = window.TestTools;
const renderMarks = tools.underline(sheet, $('hwMarks'), list => {
  state.marks[current] = list;
  save();
});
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
let limit = 0;
const fresh = () => ({answers:{}, marks:{}, flags:{}, track:0, active:0, submitted:false,
  started:Date.now(), limit, finished:0});
function tick() {
  if (!state || result) return;
  const elapsed = Math.max(0,Math.floor((Date.now()-state.started)/1000));
  const remaining = state.limit ? Math.max(0,state.limit-elapsed) : elapsed;
  $('listenTime').textContent = tools.time(remaining);
  $('listenTimer').classList.toggle('warning',!!state.limit && remaining<=60);
  if (state.limit && !remaining) finish();
}
function finish() {
  if (result || !state) return;
  $('hwDialog').close();
  state.finished = Date.now();
  state.submitted = true;
  state.track = state.active = 0;
  renderSession();
}
function resume() {
  const draft = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return draft;
    if (Number.isInteger(saved.track) && lesson.tracks[saved.track]) draft.track = saved.track;
    draft.submitted = saved.submitted === true;
    if (Number.isFinite(saved.started) && saved.started>0 && saved.started<=Date.now()) {
      draft.started = saved.started;
      draft.limit = Number.isInteger(saved.limit) && saved.limit>=0 && saved.limit<=10800 ? saved.limit : 0;
      draft.finished = Number.isFinite(saved.finished) ? saved.finished : 0;
    }
    if (Number.isInteger(saved.active) && entries[saved.active]?.part === draft.track) draft.active = saved.active;
    else draft.active = entries.findIndex(e=>e.part===draft.track);
    entries.forEach(({id})=>{ if (saved.flags?.[id]) draft.flags[id]=true; });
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
  document.dispatchEvent(new Event('test:reset'));
  const ticket = ++serial;
  const file = files[0];
  message.className = '';
  try {
    if (files.length !== 1 || !/\.(html?|json)$/i.test(file.name))
      throw Error('Chọn một tệp bài nghe HTML hoặc JSON đã đóng gói, gồm đề và audio. Nếu nhận ZIP, hãy giải nén trước.');
    if (!file.size || file.size > fileLimit) throw Error('Tệp trống hoặc vượt quá 96 MB. Hãy kiểm tra lại tệp.');
    message.textContent = 'Đang đọc bài nghe trên thiết bị…';
    const duration = $('durationSelect').value;
    if (duration === 'custom' && !$('customMinutes').reportValidity()) { message.textContent = ''; return; }
    limit = duration === 'auto' ? 0 : 60*Number(duration === 'custom' ? $('customMinutes').value : duration);
    const bytes = await file.arrayBuffer();
    if (ticket !== serial || $('setup').hidden) return;
    const data = readPackage(new TextDecoder().decode(bytes), quiz => {
      message.textContent = '';
      document.dispatchEvent(new CustomEvent('test:quiz-file', {detail:{quiz,name:file.name}}));
      $('btnStart').scrollIntoView({block:'nearest'});
    });
    if (!data) return;
    const digest = window.crypto?.subtle && await window.crypto.subtle.digest('SHA-256', bytes);
    if (ticket !== serial || $('setup').hidden) return;
    key = digest ? 'spacesuite:listening:v1:' + JSON.stringify([profile, [...new Uint8Array(digest)].join('.')]) : '';
    lesson = data;
    entries = lesson.tracks.flatMap((t,part) => t.questions.map((q,j)=>({part,j,id:part+'-'+j})));
    $('hwPalette').replaceChildren();
    state = resume();
    $('hwTitle').textContent = lesson.title;
    $('hwInfo').textContent = lesson.tracks.length + ' phần · ' + lesson.total + ' câu · ' +
      (lesson.keyed === lesson.total ? 'Tự chấm' : lesson.keyed ? lesson.keyed+' câu tự chấm' : 'Giáo viên chấm');
    $('hwProgress').max = lesson.total;
    $('hwTracks').replaceChildren(...lesson.tracks.map((t, i) => {
      const item = button('', () => loadTrack(i));
      item.title = t.title;
      item.append(create('span','Part '+(i+1)),create('small'));
      return item;
    }));
    message.textContent = '';
    $('setup').hidden = true;
    $('homework').hidden = $('listenActions').hidden = false;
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
  clearInterval(clock);
  $('homework').hidden = $('listenActions').hidden = true;
  $('setup').hidden = false;
  lesson = state = result = key = null;
  sheet.replaceChildren();
  $('hwTracks').replaceChildren();
  $('hwClips').replaceChildren();
  $('hwTitle').textContent = $('hwTrack').textContent = $('hwScore').textContent = '';
  $('hwNext').onclick = null;
  entries = [];
  $('hwPalette').replaceChildren();
  $('assignmentMessage').textContent = '';
  if (sheet.classList.contains('pen')) $('hwPen').click();
  renderMarks();
  focusTop('assignmentFile');
};
function refreshMap() {
  tools.palette($('hwPalette'),entries.map(({id,part,j},i)=>({
    answer: state.answers[id]?.trim(), flag: state.flags[id], current:i===active
  })),jump);
  if (result) entries.forEach(({part,j},i)=>{
    $('hwPalette').children[i].classList.toggle('wrong',result.rows[part][j].right===false);
  });
}
function setActive(i) {
  active = state.active = i;
  for (const el of sheet.querySelectorAll('.hw-question')) el.classList.toggle('active',Number(el.dataset.order)===i);
  refreshMap();
}
function jump(i) {
  const {part} = entries[i];
  if (part!==current) loadTrack(part,false);
  setActive(i);
  const target=sheet.querySelector('[data-order="'+i+'"]');
  const player=$('hwTrack').closest('.hw-player');
  const offset = document.querySelector('.top').offsetHeight + (getComputedStyle(player).position==='sticky' ? player.offsetHeight : 0) + 22;
  sheet.style.setProperty('--question-offset',offset+'px');
  target.scrollIntoView({block:'start'});
  (target.querySelector('input') || target).focus({preventScroll:true});
  save();
}
function progress() {
  let count = 0;
  lesson.tracks.forEach((t, i) => {
    const n = t.questions.filter((_, j) => state.answers[i+'-'+j]?.trim()).length;
    $('hwTracks').children[i].lastChild.textContent = n + '/' + t.questions.length;
    count += n;
  });
  $('hwProgress').value = count;
  $('hwCount').textContent = count + '/' + lesson.total;
  refreshMap();
  return count;
}
function renderSession() {
  clearInterval(clock);
  $('listenTimer').hidden = state.submitted;
  $('listenTimer').setAttribute('aria-label',state.limit ? 'Thời gian còn lại' : 'Thời gian đã làm');
  result = state.submitted ? score(lesson, state.answers) : null;
  $('hwSubmit').hidden = !!result;
  $('hwDownload').hidden = $('hwRetry').hidden = !result;
  const panel = $('hwScore');
  panel.hidden = !result;
  panel.replaceChildren();
  if (result) {
    panel.append(create('h2', result.grade === null ? 'Đã hoàn thành bài làm' : 'Kết quả · ' + result.grade + '/10'));
    const lines = [];
    const used = Math.max(0,Math.floor((state.finished-state.started)/1000));
    if (state.finished) lines.push(state.limit && used >= state.limit ? 'Hết giờ. Bài đã tự nộp.' : 'Thời gian làm bài '+tools.time(used)+'.');
    if (lesson.keyed) lines.push('Đúng ' + result.correct + '/' + lesson.keyed + ' câu có đáp án.');
    if (lesson.total > lesson.keyed) lines.push((lesson.total-lesson.keyed)+' câu cần giáo viên chấm.');
    if (result.filled < lesson.total) lines.push('Bỏ trống '+(lesson.total-result.filled)+' câu.');
    panel.append(create('p', lines.join(' ')), create('p','Bài làm lưu trên máy. Chọn “Tải bài làm” để gửi kết quả cho giáo viên.'));
  }
  loadTrack(state.track, false);
  if (!result) {
    clock = setInterval(tick, 500);
    tick();
  }
  focusTop(result ? 'hwScore' : 'hwTitle');
  if (result) panel.scrollIntoView({block:'nearest'});
}
function loadTrack(i, scroll = true) {
  releaseSound();
  current = state.track = i;
  active = state.active = !scroll && entries[state.active]?.part===i ? state.active : entries.findIndex(e=>e.part===i);
  const t = lesson.tracks[i];
  [...$('hwTracks').children].forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
  $('hwTrack').textContent = /^Part\s+\d+/i.test(t.title) ? t.title : 'Part '+(i+1)+' · '+t.title;
  const tab = $('hwTracks').children[i];
  $('hwTracks').scrollLeft = tab.offsetLeft-$('hwTracks').children[0].offsetLeft;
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
    const firstNumber = entries.findIndex(entry => entry.part === i) + 1;
    t.parts.forEach(([start,end],j) => clips.append(button('Câu '+(firstNumber+j), () => play(start,end))));
  }
  renderSheet(t);
  setActive(active);
  progress();
  save();
  if (scroll) {
    $('hwTrack').focus({preventScroll:true});
    $('hwTracks').scrollIntoView({block:'start'});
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

function withWords(el,text) {
  el.textContent = text;
  el.setAttribute('data-markable','');
  return el;
}
function renderSheet(t) {
  sheet.replaceChildren();
  if (t.intro) sheet.append(withWords(create('p','','hw-intro'),t.intro));
  t.questions.forEach((q,j) => {
    const id = current+'-'+j;
    const group = create('section','','hw-question panel');
    const order = entries.findIndex(e=>e.id===id);
    group.tabIndex = -1;
    group.dataset.order = order;
    group.classList.toggle('short', !q.o.length);
    const activate = () => { if (active!==order) { setActive(order); save(); } };
    group.addEventListener('focusin', activate);
    group.addEventListener('pointerdown', activate);
    const title = create('h3');
    title.append(create('span', String(order+1), 'hw-num'), withWords(create('span'),q.q));
    if (!result) {
      const flag=button('',()=>{
        state.flags[id]=!state.flags[id];
        flag.setAttribute('aria-pressed',String(state.flags[id]));
        refreshMap(); save();
      });
      flag.className='hw-flag';
      flag.setAttribute('aria-label','Đánh dấu câu '+(order+1));
      flag.setAttribute('aria-pressed',String(!!state.flags[id]));
      const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
      icon.setAttribute('class','icon');
      const use=document.createElementNS(icon.namespaceURI,'use');
      use.setAttribute('href','#flag'); icon.append(use); flag.append(icon);
      title.append(flag);
    }
    group.append(title);
    const grade = result?.rows[current][j];
    if (q.o.length) {
      q.o.forEach((option,n) => {
        const value = letter(n);
        const choice = button('', () => {
          if (result) return;
          state.answers[id] = state.answers[id] === value ? '' : value;
          for (const b of group.querySelectorAll('.hw-option')) b.setAttribute('aria-pressed', String(b.value === state.answers[id]));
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
      input.setAttribute('aria-label','Câu '+(order+1));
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
  renderMarks(state.marks[current]);
}
document.addEventListener('visibilitychange', tick);
window.addEventListener('pageshow', tick);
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
  if (!result) return finish();
  state = fresh();
  renderSession();
};
function download() {
  if (!result) return;
  const lines = [lesson.title, profile || 'Khách', 'Đã làm '+result.filled+'/'+lesson.total+' câu'];
  if (lesson.keyed) lines.push('Đúng '+result.correct+'/'+lesson.keyed+' câu có đáp án · '+result.grade+'/10');
  let number=0;
  lesson.tracks.forEach((t,i) => {
    lines.push('',(i+1)+'. '+t.title);
    t.questions.forEach((q,j) => {
      const {right,response} = result.rows[i][j];
      lines.push((++number)+'. '+q.q, '  '+(response || 'Bỏ trống')+' · '+(right === null ? 'Giáo viên chấm' : right ? 'Đúng' : 'Đáp án đúng là '+q.a));
    });
  });
  const link = create('a');
  link.download = ('Bài làm - '+lesson.title).replace(/[\\/:*?"<>|]/g,' ').slice(0,120)+'.txt';
  link.href = URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
}
$('hwDownload').onclick = download;
