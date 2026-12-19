import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)('jsdom');
const read = path => readFile(new URL('../apps/vocabulary-test/' + path, import.meta.url), 'utf8');
const html = await read('../companion/index.html');
const studentHtml = await read('index.html');
const common = await read('js/test-tools.js');
const script = await read('js/exam.js');
const appearance = await read('../../js/features/appearance.js');
const bank = JSON.parse(await read('assets/internet-tmdt.json'));
const vocab = JSON.parse(await read('assets/vocabulary_test_bank.json'));
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

async function open(t, {student=false,saved, profile='test', fail=false, seed=1234}={}) {
  const dom = new JSDOM(student ? studentHtml : html, {url:'https://example.test/Lexical_Space/apps/vocabulary-test/', runScripts:'outside-only'});
  const w = dom.window, d = w.document, el = id => d.getElementById(id);
  t.after(() => w.close());
  w.scrollTo = () => {};
  w.SpaceSuite = {profile:() => profile, ready() {}};
  w.HTMLDialogElement.prototype.showModal = function(){ this.open=true; };
  w.HTMLDialogElement.prototype.close = function(){ this.open=false; };
  w.localStorage.setItem('lexical_theme','plum');
  w.eval(appearance);
  if (saved) w.sessionStorage.setItem(saved.key, saved.data);
  w.fetch = async path => ({ok:!fail, json:async () => path.includes('internet-tmdt') ? bank : vocab});
  w.Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  w.eval(common);
  w.eval(script);
  await settle();
  const snapshot = () => {
    const key = w.sessionStorage.key(0);
    return {key,data:w.sessionStorage.getItem(key)};
  };
  const key = value => d.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:value,bubbles:true}));
  return {w, d, el, key, snapshot};
}

test('714 sequential PDF records have four choices, one source key and valid page and chapter', () => {
  assert.equal(bank.questions.length,714);
  for (const [i,q] of bank.questions.entries()) {
    assert.equal(q.sourceId,i+1);
    assert.ok(q.question.trim() && q.chapter>=1 && q.chapter<=7 && q.page>=1 && q.page<=207);
    assert.deepEqual(q.options.map(o=>o.key),['A','B','C','D']);
    assert.ok(q.options.every(o => o.text.trim()));
    assert.match(q.correctAnswer,/^[A-D]$/);
  }
  assert.deepEqual(bank.questions.filter(q=>q.excluded).map(q=>q.sourceId),[312,626]);
  assert.equal(bank.questions[0].correctAnswer,'D');
  assert.equal(bank.questions.at(-1).correctAnswer,'B');
  assert.equal(bank.questions[413].options[1].text,'2001:0f68:0000:0000:0000:0000:1986:69af');
  assert.equal(new Set(bank.questions.filter(q=>!q.excluded).map(q=>normalize(q.question))).size,412);
});

for (const size of [10,20,30,40,50]) {
  test(size+' random questions have distinct prompts, time limit, clean retry and original answer order',async t => {
    const {w,el,snapshot} = await open(t);
    assert.equal(w.sessionStorage.length,0);
    assert.equal(el('exam').hidden,true);
    const choices = [...el('sizeChoices').children];
    assert.deepEqual(choices.map(b=>Number(b.value)),[10,20,30,40,50]);
    choices.find(b=>Number(b.value)===size).click();
    assert.equal(el('timeValue').textContent,'Mặc định · '+size+' phút');
    el('btnStart').click();
    assert.equal(el('timerDigits').textContent,size+':00');
    assert.equal(el('paletteGrid').children.length,size);
    const {ids} = JSON.parse(snapshot().data);
    const questions = ids.map(id=>bank.questions[id-1]);
    assert.equal(questions.length,size);
    assert.equal(new Set(questions.map(q=>normalize(q.question))).size,size);
    assert.ok(questions.every(q=>!q.excluded));
    assert.equal(el('qPromptText').textContent,questions[0].question);
    assert.deepEqual([...el('optionsGrid').children].map(b=>b.lastChild.textContent),questions[0].options.map(o=>o.text));
    el('paletteGrid').lastChild.click();
    el('optionsGrid').firstChild.click();
    el('btnFlagQuestion').click();
    el('btnNextQ').click();
    assert.ok(el('submitModal').open);
    assert.match(el('submitWarningMsg').textContent,new RegExp((size-1)+' câu chưa'));
    el('btnConfirmFinalSubmit').click();
    assert.equal(w.sessionStorage.length,0);
    assert.equal(el('reviewListContainer').children.length,size);
    el('btnRestartExam').click();
    assert.notDeepEqual(JSON.parse(snapshot().data).ids,ids);
    assert.equal(el('answeredRatioText').textContent,'0/'+size);
    assert.equal(el('paletteGrid').querySelector('.flagged'),null);
  });
}

function chooseTime({el,w}, value) {
  el('durationSelect').value = value;
  el('durationSelect').dispatchEvent(new w.Event('change'));
}

const chapter = (ui, id) => ui.el('chapterChoices').querySelector('button[value="' + id + '"]');
const size = (ui, count) => ui.el('sizeChoices').querySelector('button[value="' + count + '"]');
function verifyDraw(ui, chapters, count) {
  const saved = JSON.parse(ui.snapshot().data);
  assert.deepEqual(saved.chapters, chapters);
  const qs = saved.ids.map(id => bank.questions[id - 1]);
  assert.equal(qs.length, count);
  assert.equal(new Set(qs.map(q => normalize(q.question))).size, count);
  assert.ok(qs.every(q => !q.excluded && chapters.includes(q.chapter)));
  if (chapters.length < 7) assert.deepEqual(new Set(qs.map(q => q.chapter)), new Set(chapters));
  return saved.ids;
}
function finish(ui) {
  ui.el('btnOpenSubmitModal').click();
  ui.el('btnConfirmFinalSubmit').click();
}

test('default is all chapters, each individual chapter uses only its eligible prompts', async t => {
  const ui = await open(t);
  assert.equal(ui.el('chapters').hidden, false);
  assert.equal(ui.el('chapterChoices').children.length, 8);
  assert.equal(chapter(ui, 'all').getAttribute('aria-pressed'), 'true');
  assert.match(ui.el('chapterInfo').textContent, /412/);
  for (let id = 1; id <= 7; id++) {
    chapter(ui, 'all').click();
    chapter(ui, id).click();
    const available = new Set(bank.questions.filter(q => !q.excluded && q.chapter === id).map(q => normalize(q.question))).size;
    assert.ok(ui.el('chapterInfo').textContent.startsWith(String(available)));
    for (const n of [10,20,30,40,50]) assert.equal(size(ui, n).disabled, n > available);
    const n = Math.min(50, Math.floor(available / 10) * 10);
    size(ui, n).click();
    ui.el('btnStart').click();
    verifyDraw(ui, [id], n);
    assert.equal(ui.el('qTopicTag').textContent, 'Chương ' + id);
    finish(ui);
    ui.el('btnSetup').click();
  }
});

test('multiple chapters filter before deduplication and survive reload, retry and changing size', async t => {
  const ui = await open(t);
  for (const id of [7, 1, 4, 5, 5]) chapter(ui, id).click();
  const selected = [1,4,7];
  size(ui, 50).click();
  chooseTime(ui, '45');
  ui.el('btnStart').click();
  const ids = verifyDraw(ui, selected, 50);
  // A new tab gets its own random stream. Restore must still use the saved IDs.
  const restored = await open(t, {saved:ui.snapshot(), seed:5678});
  assert.deepEqual(verifyDraw(restored, selected, 50), ids);
  assert.match(restored.el('subject').textContent, /Chương 1, 4, 7/);
  finish(restored);
  restored.el('btnRestartExam').click();
  assert.equal(restored.el('timerDigits').textContent,'45:00');
  assert.notDeepEqual(verifyDraw(restored, selected, 50), ids);
  finish(restored);
  restored.el('btnSetup').click();
  size(restored, 10).click();
  restored.el('btnStart').click();
  verifyDraw(restored, selected, 10);
});

test('undersized pools and empty selections prevent start without changing size or adding chapters', async t => {
  const ui = await open(t);
  size(ui, 50).click();
  chapter(ui, 7).click();
  assert.match(ui.el('chapterInfo').textContent, /32.*thêm chương/);
  assert.ok(ui.el('btnStart').disabled);
  ui.el('btnStart').click();
  assert.equal(ui.w.sessionStorage.length, 0);
  chapter(ui, 7).click();
  assert.match(ui.el('chapterInfo').textContent, /ít nhất một chương/);
  assert.ok(ui.el('btnStart').disabled);
  chapter(ui, 4).click();
  assert.ok(size(ui, 50).disabled);
  assert.equal(size(ui, 40).disabled, false);
  chapter(ui, 7).click();
  assert.equal(ui.el('btnStart').disabled, false);
  ui.el('btnStart').click();
  verifyDraw(ui, [4,7], 50);
  finish(ui);
  ui.el('btnSetup').click();
  chapter(ui, 'all').click();
  ui.el('btnStart').click();
  verifyDraw(ui, [1,2,3,4,5,6,7], 50);
});

test('a saved selection cannot resume with questions from a different chapter', async t => {
  const ui = await open(t);
  chapter(ui, 2).click();
  ui.el('btnStart').click();
  const saved = ui.snapshot();
  const data = JSON.stringify({...JSON.parse(saved.data), chapters:[3]});
  const b = await open(t, {saved:{...saved,data}});
  assert.equal(b.el('exam').hidden,true);
  assert.equal(chapter(b, 'all').getAttribute('aria-pressed'),'true');
});

test('a fixed limit survives question count changes and retries, automatic time follows count', async t => {
  const ui = await open(t);
  const {el, snapshot} = ui;
  chooseTime(ui, '45');
  el('sizeChoices').children[1].click();
  assert.equal(el('durationSelect').value, '45');
  assert.equal(el('exam').hidden, true);
  el('btnStart').click();
  assert.equal(el('timerDigits').textContent,'45:00');
  assert.equal(el('paletteGrid').children.length,20);
  const b = await open(t, {saved:snapshot()});
  assert.equal(b.el('durationSelect').value,'45');
  assert.equal(b.el('exam').hidden,false);
  b.el('btnOpenSubmitModal').click();
  b.el('btnConfirmFinalSubmit').click();
  b.el('btnRestartExam').click();
  assert.equal(b.el('timerDigits').textContent,'45:00');
  b.el('btnOpenSubmitModal').click();
  b.el('btnConfirmFinalSubmit').click();
  b.el('btnSetup').click();
  chooseTime(b, 'auto');
  b.el('btnStart').click();
  assert.equal(b.el('timerDigits').textContent,'20:00');
});

test('custom time accepts whole minutes 1–180 and blocks empty or invalid values', async t => {
  const ui=await open(t);
  const {el,w}=ui;
  chooseTime(ui, 'custom');
  assert.equal(el('customTime').hidden,false);
  const field=el('customMinutes');
  for (const value of ['', '0', '-1', '1.5', '181']) {
    field.value=value;
    field.dispatchEvent(new w.Event('input'));
    el('btnStart').click();
    assert.equal(el('exam').hidden,true);
    assert.equal(w.sessionStorage.length,0);
  }
  for (const value of ['1','180']) {
    field.value=value;
    field.dispatchEvent(new w.Event('input'));
    el('btnStart').click();
    assert.equal(el('timerDigits').textContent,value.padStart(2,'0')+':00');
    el('btnOpenSubmitModal').click();
    el('btnConfirmFinalSubmit').click();
    el('btnSetup').click();
  }
});

test('a custom duration survives reload, uses its original deadline and records the elapsed time', async t => {
  const ui=await open(t);
  chooseTime(ui, 'custom');
  ui.el('customMinutes').value='27';
  ui.el('btnStart').click();
  const saved=ui.snapshot();
  const {deadline, minutes}=JSON.parse(saved.data);
  assert.equal(minutes,27);
  const b=await open(t,{saved});
  assert.equal(b.el('customMinutes').value,'27');
  assert.equal(b.snapshot().data,saved.data);
  b.w.Date.now=()=>deadline-15000;
  b.d.dispatchEvent(new b.w.Event('visibilitychange'));
  assert.equal(b.el('timerDigits').textContent,'00:15');
  b.w.Date.now=()=>deadline;
  b.d.dispatchEvent(new b.w.Event('visibilitychange'));
  assert.match(b.el('resultFeedbackText').textContent,/Hết giờ/);
  assert.equal(b.el('resTimeVal').textContent,'27:00');
});

test('legacy attempts resume with the size-based duration and corrupted minutes are rejected',async t=>{
  const a=await open(t);
  a.el('btnStart').click();
  const saved=a.snapshot();
  const old=JSON.parse(saved.data);
  delete old.minutes;
  delete old.chapters;
  const b=await open(t,{saved:{...saved,data:JSON.stringify(old)}});
  assert.equal(b.el('exam').hidden,false);
  assert.equal(b.el('durationSelect').value,'auto');
  assert.equal(chapter(b, 'all').getAttribute('aria-pressed'),'true');
  const c=await open(t,{saved:{...saved,data:JSON.stringify({...old,minutes:181})}});
  assert.equal(c.el('exam').hidden,true);
});

test('keyboard, flags, review, score, misses, chapter and PDF references', async t => {
  const {w,d,el,key,snapshot}=await open(t);
  assert.equal(d.documentElement.dataset.lexicalTheme,'plum');
  w.localStorage.setItem('lexical_theme','mist');
  w.dispatchEvent(new w.StorageEvent('storage',{key:'lexical_theme',newValue:'mist'}));
  assert.equal(d.documentElement.dataset.lexicalTheme,'mist');
  el('btnStart').click();
  const qs=JSON.parse(snapshot().data).ids.map(id=>bank.questions[id-1]);
  key('2');
  assert.equal(el('optionsGrid').children[1].getAttribute('aria-pressed'),'true');
  key(qs[0].correctAnswer);
  el('btnFlagQuestion').click();
  assert.ok(el('paletteGrid').firstChild.classList.contains('flagged'));
  key('ArrowRight');
  key(qs[1].correctAnswer==='A'?'B':'A');
  el('btnOpenSubmitModal').click();
  key('ArrowRight');
  assert.match(el('qNumberTag').textContent,/2\/10/);
  el('btnCancelSubmit').click();
  el('btnOpenSubmitModal').click();
  el('btnConfirmFinalSubmit').click();
  assert.equal(el('grade').textContent,'1');
  assert.equal(el('resScoreVal').textContent,'1');
  assert.equal(el('resWrongVal').textContent,'1');
  assert.equal(el('resUnansweredVal').textContent,'8');
  const first=el('reviewListContainer').firstChild;
  assert.ok(first.textContent.includes('Câu gốc '+qs[0].sourceId+' · Trang '+qs[0].page));
  assert.ok(first.querySelector('.correct').textContent.includes('Bạn chọn'));
  el('missedOnly').click();
  assert.ok(first.hidden);
  el('btnSetup').click();
  assert.equal(el('setup').hidden,false);
});

test('tab resume is profile-specific, uses original deadline and submits once on timeout',async t=>{
  const a=await open(t);
  a.el('btnStart').click();
  a.key('A');a.key('ArrowRight');a.el('btnFlagQuestion').click();
  const saved=a.snapshot();
  const other=await open(t,{saved, profile:'different'});
  assert.equal(other.el('exam').hidden,true);
  const b=await open(t,{saved});
  assert.equal(b.snapshot().data,saved.data);
  assert.equal(b.el('qPromptText').textContent,a.el('qPromptText').textContent);
  assert.equal(b.el('answeredRatioText').textContent,'1/10');
  assert.equal(b.el('btnFlagQuestion').getAttribute('aria-pressed'),'true');
  b.el('btnOpenSubmitModal').click();
  b.w.Date.now=()=>JSON.parse(saved.data).deadline+1;
  b.d.dispatchEvent(new b.w.Event('visibilitychange'));
  assert.equal(b.el('submitModal').open,false);
  assert.match(b.el('resultFeedbackText').textContent,/Hết giờ/);
  assert.equal(b.el('resTimeVal').textContent,'10:00');
  assert.equal(b.el('resUnansweredVal').textContent,'9');
  assert.equal(b.w.sessionStorage.length,0);
});

test('old vocabulary sets and custom JSON remain available with safe rendering',async t=>{
  const {el,d,w}=await open(t);
  assert.equal(vocab.sets.length,5);
  for (const [i,set] of vocab.sets.entries()) {
    el('bankSelect').value=String(i);
    el('bankSelect').dispatchEvent(new w.Event('change'));
    await settle();
    assert.equal(el('sizes').hidden,true);
    assert.equal(el('chapters').hidden,true);
    assert.equal(set.questions.length,10);
    assert.ok(set.questions.every(q=>q.explanation.trim()));
    el('btnStart').click();
    assert.equal(el('timerDigits').textContent,'15:00');
    assert.equal(el('qPromptText').textContent,set.questions[0].question);
    el('btnOpenSubmitModal').click();el('btnConfirmFinalSubmit').click();el('btnSetup').click();
  }
});
test('Test accepts teacher JSON without loading the subject picker',async t=>{
  const {el,d,w}=await open(t,{student:true});
  assert.equal(el('bankSelect'), null);
  async function upload(data) {
    d.dispatchEvent(new w.CustomEvent('test:quiz-file',{detail:{quiz:data,name:'test.json'}}));
    await settle();
  }
  await upload({questions:[]});
  assert.match(el('status').textContent,/ít nhất/);
  await upload({questions:[{...vocab.questions[0], question:'<img src=x onerror=alert(1)>',explanation:'Custom explanation'}]});
  assert.equal(el('chapters'),null);
  el('btnStart').click();
  assert.equal(el('paletteGrid').children.length,1);
  el('btnOpenSubmitModal').click();el('btnConfirmFinalSubmit').click();
  assert.match(el('reviewListContainer').textContent,/Custom explanation/);
  assert.equal(d.querySelector('img'),null);
});

test('unavailable bank disables start and shows retry',async t=>{
  const {el}=await open(t,{fail:true});
  assert.equal(el('btnStart').disabled,true);
  assert.equal(el('retry').hidden,false);
});

function tapWord(d, sheet, selector) {
  const target = d.querySelector(selector);
  const event = {isPrimary:true,button:0,target,pointerId:1};
  d.elementFromPoint = () => target;
  sheet.setPointerCapture = () => {};
  sheet.onpointerdown(event);
  sheet.onpointerup(event);
}

test('Companion keeps a learner underline when changing questions and resuming', async t=>{
  const {el,d,snapshot}=await open(t);
  el('btnStart').click();
  el('qPen').click();
  tapWord(d,el('questionCard'),'#qPromptText .token');
  el('qPen').click();
  el('btnNextQ').click();
  assert.equal(d.querySelectorAll('#qPromptText .marked').length,0);
  el('btnPrevQ').click();
  assert.equal(d.querySelectorAll('#qPromptText .marked').length,1);
  const restored=await open(t,{saved:snapshot()});
  assert.equal(restored.d.querySelectorAll('#qPromptText .marked').length,1);
});

test('Test clears the last quiz when a new assignment is selected and retains the time choice',async t=>{
  const {el,d,w}=await open(t,{student:true});
  el('durationSelect').value='custom';
  el('durationSelect').onchange();
  el('customMinutes').value='30';
  d.dispatchEvent(new w.CustomEvent('test:quiz-file',{detail:{quiz:{questions:[vocab.questions[0]]},name:'quiz.json'}}));
  await settle();
  assert.equal(el('btnStart').hidden,false);
  d.dispatchEvent(new w.Event('test:reset'));
  assert.equal(el('btnStart').hidden,true);
  assert.equal(el('customMinutes').value,'30');
  assert.equal(el('timeValue').textContent,'Không giới hạn');
});

test('Listening shows ten questions per Part, supports jumping across 40 answers and marking words',async t=>{
  const {el,d,w}=await open(t,{student:true});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLMediaElement.prototype.pause=()=>{};
  w.HTMLMediaElement.prototype.load=()=>{};
  w.URL.createObjectURL=()=>'blob:test';
  w.URL.revokeObjectURL=()=>{};
  w.TextDecoder=TextDecoder;
  w.format=await import('../apps/vocabulary-test/js/listening-format.js');
  w.eval((await read('js/homework.js')).replace(/^import (.*) from .*;/,'const $1 = window.format;'));
  const tracks=Array.from({length:4},(_,i)=>({title:'Part '+(i+1),sound:'YQ==',questions:
    Array.from({length:10},(_,j)=>({num:j+1,q:'Room number ______',a:'123',o:[]}))}));
  const bytes=Buffer.from(JSON.stringify({title:'Listening',tracks}));
  el('assignmentFile').onchange({target:{files:[{name:'demo.listening.json',size:bytes.length,arrayBuffer:async()=>bytes}]}});
  await settle();
  assert.equal(d.querySelectorAll('.hw-question input').length,10,el('assignmentMessage').textContent);
  assert.equal(el('hwPalette').children.length,40);
  el('hwPen').click();
  tapWord(d,el('hwSheet'),'.hw-question .token');
  el('hwPen').click();
  el('hwPalette').children[22].click();
  assert.equal(d.querySelectorAll('.hw-question input').length,10);
  assert.equal(d.querySelector('.hw-num').textContent,'21');
  el('hwPalette').children[0].click();
  assert.equal(d.querySelectorAll('.hw-question .marked').length,1);
});
