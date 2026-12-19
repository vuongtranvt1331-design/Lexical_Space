(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const student = document.documentElement.dataset.suiteModule === 'vocabulary-test';
  const tools = window.TestTools;
  const renderMarks = tools.underline($('questionCard'), $('qMarks'), marks => {
    if (!attempt) return;
    attempt.marks[attempt.index] = marks;
    persist();
  });
  const sizes = [10, 20, 30, 40, 50];
  const letters = 'ABCD';
  const storageKey = 'spacesuite:internet-exam:v1:' + (window.SpaceSuite?.profile() || '');
  const sizeButtons = [];
  let bank, groups, attempt, clock, revision = 0, count = 10;
  let internet = true;
  let chapterIds = [], selectedChapters = [];

  function element(tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function validate(data) {
    if (!Array.isArray(data?.questions) || !data.questions.length) throw Error('Cần có danh sách questions chứa ít nhất một câu.');
    const minutes = data.durationMinutes;
    if (minutes !== undefined && (!Number.isFinite(minutes) || minutes <= 0 || minutes > 180)) {
      throw Error('Thời lượng phải lớn hơn 0 và không vượt quá 180 phút.');
    }
    for (const [i, q] of data.questions.entries()) {
      if (!q || typeof q.question !== 'string' || !q.question.trim() ||
          !Array.isArray(q.options) || q.options.length !== 4 ||
          ![...letters].every(k => q.options.some(o => o?.key === k && typeof o.text === 'string' && o.text.trim())) ||
          ![...letters].includes(q.correctAnswer)) {
        throw Error('Câu ' + (i + 1) + ' cần có nội dung, 4 lựa chọn A–D và một đáp án hợp lệ.');
      }
    }
    return data;
  }

  // Draw one variant per prompt. Preserve A–D order for options that refer to other letters.
  const promptKey = q => q.question.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  function prepareGroups(data, chapters) {
    const byPrompt = new Map();
    for (const q of data.questions) {
      // Filter before grouping, since the same prompt can occur in different chapters.
      if (q.excluded || !chapters.includes(q.chapter)) continue;
      const key = promptKey(q);
      if (!byPrompt.has(key)) byPrompt.set(key, []);
      byPrompt.get(key).push(q);
    }
    return [...byPrompt.values()];
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const sample = items => items[Math.floor(Math.random() * items.length)];
  function draw() {
    if (!internet) return bank.questions;
    const pool = shuffle(groups.slice()), questions = [];
    // Represent each explicitly selected chapter, then fill from the combined pool.
    if (selectedChapters.length > 1 && selectedChapters.length < chapterIds.length) {
      for (const chapter of selectedChapters) {
        const index = pool.findIndex(variants => variants.some(q => q.chapter === chapter));
        if (index === -1 || questions.length === count) break;
        const [variants] = pool.splice(index, 1);
        questions.push(sample(variants.filter(q => q.chapter === chapter)));
      }
    }
    while (questions.length < count) questions.push(sample(pool.pop()));
    return shuffle(questions);
  }

  function updateAvailability() {
    const insufficient = internet && groups.length < count;
    $('btnStart').disabled = insufficient;
    if (!internet) return;
    for (const button of sizeButtons) button.disabled = Number(button.value) > groups.length;
    const info = $('chapterInfo');
    info.classList.toggle('warning', insufficient);
    info.textContent = selectedChapters.length ? groups.length + ' câu không trùng' +
      (insufficient ? '. Chọn ít câu hơn hoặc thêm chương.' : '') : 'Hãy chọn ít nhất một chương.';
  }

  function chooseChapters(chapters) {
    selectedChapters = chapterIds.filter(id => chapters.includes(id));
    const all = selectedChapters.length === chapterIds.length;
    for (const button of $('chapterChoices').children) {
      const pressed = button.value === 'all' ? all : !all && selectedChapters.includes(Number(button.value));
      button.setAttribute('aria-pressed', String(pressed));
    }
    groups = prepareGroups(bank, selectedChapters);
    updateAvailability();
  }

  function setupChapters() {
    const all = element('button', 'Tất cả');
    all.type = 'button';
    all.value = 'all';
    all.onclick = () => chooseChapters(chapterIds);
    $('chapterChoices').replaceChildren(all, ...chapterIds.map(id => {
      const b = element('button', id);
      b.type = 'button';
      b.value = String(id);
      b.setAttribute('aria-label', 'Chương ' + id);
      b.onclick = () => {
        if (selectedChapters.length === chapterIds.length) chooseChapters([id]);
        else if (selectedChapters.includes(id)) chooseChapters(selectedChapters.filter(n => n !== id));
        else chooseChapters([...selectedChapters, id]);
      };
      return b;
    }));
    chooseChapters(chapterIds);
  }

  const timeChoice = $('durationSelect');
  const customMinutes = $('customMinutes');
  function defaultSeconds() {
    return internet ? count * 60 : Math.max(1, Math.round((bank?.durationMinutes ?? 15) * 60));
  }
  function showTimeInput() {
    const manual = timeChoice.value === 'custom';
    $('customTime').hidden = !manual;
    customMinutes.disabled = !manual;
    customMinutes.setCustomValidity('');
  }
  timeChoice.onchange = () => {
    showTimeInput();
    if (!customMinutes.disabled) {
      if (!customMinutes.value) customMinutes.value = Math.ceil(defaultSeconds() / 60);
      customMinutes.focus();
      customMinutes.select();
    }
  };
  customMinutes.oninput = () => customMinutes.setCustomValidity('');
  customMinutes.oninvalid = () => customMinutes.setCustomValidity('Nhập số phút nguyên từ 1 đến 180.');
  function chooseSize(size) {
    count = size;
    sizeButtons.forEach(b => b.setAttribute('aria-pressed', String(Number(b.value) === count)));
    if (!bank) return;
    updateAvailability();
    const seconds = defaultSeconds();
    $('timeValue').textContent = 'Mặc định · ' + (seconds % 60 ? format(seconds) : (seconds / 60) + ' phút');
  }
  if (!student) for (const n of sizes) {
    const b = element('button', n);
    b.type = 'button';
    b.value = String(n);
    b.setAttribute('aria-label', n + ' câu');
    b.onclick = () => chooseSize(n);
    $('sizeChoices').append(b);
    sizeButtons.push(b);
  }
  chooseSize(count);

  let currentSource = 'internet';
  function configure(data, source) {
    validate(data);
    const ids = source === 'internet' ? [...new Set(data.questions.filter(q => !q.excluded).map(q => q.chapter))].sort((a,b) => a-b) : [];
    if (source === 'internet' && (!ids.length || ids.some(id => !Number.isInteger(id) || id < 1))) {
      throw Error('Ngân hàng thiếu thông tin chương.');
    }
    currentSource = source;
    internet = source === 'internet';
    bank = data;
    chapterIds = ids;
    if (!student) $('bankSelect').value = source;
    $('examCodeDisplay').textContent = data.testTitle || data.testCode || 'Đề tự chọn';
    if (internet) {
      setupChapters();
      $('examCodeDisplay').replaceChildren('Internet & ', element('span', 'Thương mại'), ' ', element('span', 'điện tử'));
    }
    $('bankInfo').textContent = internet ? data.questions.length + ' câu hỏi  ·  ' +
      chapterIds.length + ' chương' : data.questions.length + ' câu hỏi';
    if (student) {
      $('btnStart').hidden = false;
      $('setupTitle').textContent = 'Thiết lập bài kiểm tra';
    } else {
      $('chapters').hidden = !internet;
      $('sizes').hidden = !internet;
    }
    timeChoice.disabled = false;
    if (!student) {
      timeChoice.value = 'auto';
      customMinutes.value = '';
    }
    showTimeInput();
    $('rules').textContent = (internet ? 'Đề được rút ngẫu nhiên, không lặp câu. ' : 'Chọn một đáp án cho mỗi câu. ') +
      'Bài tự nộp khi hết giờ. Câu bỏ trống không được điểm.';
    $('btnRestartExam').textContent = internet ? 'Tạo đề mới' : 'Làm lại';
    $('status').textContent = '';
    if (!student) $('retry').hidden = true;
    chooseSize(count);
  }
  async function load(source, resume = false, file = null) {
    const id = ++revision;
    $('btnStart').disabled = true;
    if (!student) $('chapters').disabled = $('sizes').disabled = true;
    if (!student) $('retry').hidden = true;
    $('status').textContent = 'Đang tải đề…';
    try {
      let data;
      if (file) {
        data = validate(file.quiz || JSON.parse(await file.text()));
        if (id !== revision) return;
        $('assignmentMessage').textContent = file.name;
      } else {
        const response = await fetch(source === 'internet' ? '../vocabulary-test/assets/internet-tmdt.json' : '../vocabulary-test/assets/vocabulary_test_bank.json');
        if (!response.ok) throw Error('Không tải được ngân hàng câu hỏi.');
        const json = await response.json();
        data = source === 'internet' ? json : json.sets[Number(source)];
      }
      if (id !== revision) return;
      configure(data, source);
      if (resume && !$('setup').hidden) restore();
    } catch (err) {
      if (id !== revision) return;
      $('status').textContent = err instanceof SyntaxError ? 'Tệp JSON không hợp lệ.' : 'Không mở được đề. ' + err.message;
      if (!student) $('bankSelect').value = currentSource;
      if (bank) updateAvailability();
      if (!student) $('retry').hidden = Boolean(bank);
      if (!student && !bank) $('bankInfo').textContent = 'Chưa tải được ngân hàng câu hỏi';
    } finally {
      if (!student && id === revision) $('chapters').disabled = $('sizes').disabled = false;
    }
  }

  function show(id, focus) {
    for (const section of ['setup', 'exam', 'results']) $(section).hidden = section !== id;
    $('examActions').hidden = id !== 'exam';
    $(focus).focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function persist() {
    if (!internet) return;
    try {
      const {questions, answers, flags, index, deadline, minutes, chapters, marks} = attempt;
      sessionStorage.setItem(storageKey, JSON.stringify({ids: questions.map(q => q.sourceId), answers, flags, index, deadline, minutes, chapters, marks}));
    } catch { /* Practice also works with browser storage disabled. */ }
  }
  function restore() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch { return; }
    if (!saved) return;
    // Older attempts used one minute per question and saved only the deadline.
    const {ids, answers, flags, deadline, index, minutes = null, chapters = chapterIds} = saved;
    if (!Array.isArray(ids) || !sizes.includes(ids.length) ||
        !Array.isArray(chapters) || !chapters.length || chapters.length > chapterIds.length ||
        new Set(chapters).size !== chapters.length || chapters.some(id => !chapterIds.includes(id)) ||
        !Number.isInteger(index) || index < 0 || index >= ids.length ||
        !Array.isArray(answers) || answers.length !== ids.length || answers.some(a => a !== null && ![...letters].includes(a)) ||
        !Array.isArray(flags) || flags.length !== ids.length || flags.some(v => typeof v !== 'boolean') ||
        (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)) ||
        !Number.isFinite(deadline) || deadline > Date.now() + (minutes ?? ids.length) * 60000) return;
    const questions = ids.map(id => bank.questions.find(q => q.sourceId === id && !q.excluded));
    if (!questions.every(q => q && chapters.includes(q.chapter)) || new Set(questions.map(promptKey)).size !== questions.length) return;
    chooseChapters(chapters);
    chooseSize(ids.length);
    if (minutes !== null) {
      timeChoice.value = String(minutes);
      if (!timeChoice.value) {
        timeChoice.value = 'custom';
        customMinutes.value = minutes;
        showTimeInput();
      }
    }
    start({questions, answers, flags, deadline, index, marks: Array.isArray(saved.marks) ? saved.marks : []});
  }
  function start(saved) {
    if (internet && groups.length < count) return;
    const questions = saved?.questions || draw();
    const minutes = timeChoice.value === 'auto' ? null :
      timeChoice.value === 'custom' ? customMinutes.valueAsNumber : Number(timeChoice.value);
    const seconds = minutes === null ? defaultSeconds() : minutes * 60;
    attempt = {
      questions, minutes, seconds, marks: [], chapters: selectedChapters, deadline: Date.now() + seconds * 1000, index: 0,
      answers: Array(questions.length).fill(null), flags: Array(questions.length).fill(false), ...saved
    };
    $('subject').textContent = $('examCodeDisplay').textContent +
      (internet && selectedChapters.length < chapterIds.length ? ' · Chương ' + selectedChapters.join(', ') : '');
    $('reviewListContainer').replaceChildren();
    render();
    show('exam', 'qPromptText');
    clearInterval(clock);
    clock = setInterval(tick, 500);
    tick();
  }
  const remaining = () => Math.max(0, Math.ceil((attempt.deadline - Date.now()) / 1000));
  const format = tools.time;
  function tick() {
    if (!attempt) return;
    const left = remaining();
    $('timerDigits').textContent = format(left);
    $('timerBox').classList.toggle('warning', left <= 60);
    if (!left) submit();
    return left;
  }

  function render() {
    const {index, questions} = attempt;
    const q = questions[index];
    $('qNumberTag').textContent = 'Câu ' + (index + 1) + '/' + questions.length;
    $('qTopicTag').textContent = internet ? 'Chương ' + q.chapter : [q.cefr, q.topic].filter(Boolean).join(' · ');
    $('qPromptText').textContent = q.question;
    $('qContextBox').hidden = !q.context;
    $('qContextBox').textContent = q.context || '';
    $('optionsGrid').replaceChildren(...[...letters].map(key => {
      const b = element('button', '', 'option');
      b.value = key;
      b.append(element('span', key, 'key'), element('span', q.options.find(o => o.key === key).text));
      b.lastChild.setAttribute('data-markable','');
      b.onclick = () => select(key);
      return b;
    }));
    renderMarks(attempt.marks[index]);
    $('btnPrevQ').disabled = index === 0;
    $('nextText').textContent = index + 1 === questions.length ? 'Nộp bài' : 'Câu tiếp';
    updateSheet();
  }

  function updateSheet() {
    const {questions, answers, index, flags} = attempt;
    const done = answers.filter(Boolean).length;
    $('answeredRatioText').textContent = done + '/' + questions.length;
    $('progress').max = questions.length;
    $('progress').value = done;
    $('btnFlagQuestion').setAttribute('aria-pressed', String(flags[index]));
    for (const b of $('optionsGrid').children) b.setAttribute('aria-pressed', String(answers[index] === b.value));
    tools.palette($('paletteGrid'),questions.map((_,i)=>({answer:answers[i],flag:flags[i],current:i===index})),go);
    persist();
  }
  function select(key) {
    if (!tick()) return;
    attempt.answers[attempt.index] = key;
    updateSheet();
  }
  function go(i) {
    if (!tick() || i < 0 || i >= attempt.questions.length) return;
    attempt.index = i;
    render();
    $('qPromptText').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function confirmSubmit() {
    if (!tick()) return;
    const left = attempt.answers.filter(a => !a).length;
    const flagged = attempt.flags.filter(Boolean).length;
    $('submitWarningMsg').textContent = (left ? 'Bạn còn ' + left + ' câu chưa trả lời. Mỗi câu bỏ trống được 0 điểm.' : 'Bạn đã trả lời tất cả các câu.') +
      (flagged ? ' Có ' + flagged + ' câu được đánh dấu.' : '');
    $('submitModal').showModal();
  }

  function review(q, i, choice) {
    const right = choice === q.correctAnswer;
    const row = element('details', '', right ? 'right' : 'missed');
    const summary = element('summary', '');
    summary.append(element('span', right ? 'Đúng' : choice ? 'Sai' : 'Bỏ trống'), document.createTextNode(' ' + (i + 1) + '. ' + q.question));
    row.append(summary);
    if (q.context) row.append(element('p', q.context));
    for (const {key, text} of q.options) {
      const correct = key === q.correctAnswer, picked = key === choice;
      const info = [correct && 'Đáp án đúng', picked && 'Bạn chọn'].filter(Boolean).join(' · ');
      const line = element('p', key + '. ' + text, correct ? 'correct' : picked ? 'wrong' : '');
      if (info) line.append(element('strong', info));
      row.append(line);
    }
    if (q.explanation) row.append(element('p', q.explanation, 'note'));
    if (internet) row.append(element('p', 'Câu gốc ' + q.sourceId + ' · Trang ' + q.page + ' · Chương ' + q.chapter, 'note'));
    return row;
  }

  function submit() {
    if (!attempt) return;
    clearInterval(clock);
    if ($('submitModal').open) $('submitModal').close();
    if (internet) {
      try { sessionStorage.removeItem(storageKey); } catch {}
    }
    const {questions, answers, seconds} = attempt;
    const left = remaining();
    const total = questions.length;
    const skipped = answers.filter(a => !a).length;
    const correct = questions.filter((q, i) => q.correctAnswer === answers[i]).length;
    $('grade').textContent = (10 * correct / total).toLocaleString('vi-VN', {maximumFractionDigits:2});
    $('resultSubject').textContent = $('subject').textContent;
    $('resultFeedbackText').textContent = (left ? '' : 'Hết giờ. Bài đã tự nộp. ') + 'Bạn trả lời đúng ' + correct + '/' + total + ' câu.';
    $('resScoreVal').textContent = correct;
    $('resWrongVal').textContent = total - correct - skipped;
    $('resUnansweredVal').textContent = skipped;
    $('resTimeVal').textContent = format(seconds - left);
    $('missedOnly').checked = false;
    $('allCorrect').hidden = true;
    $('reviewListContainer').replaceChildren(...questions.map((q, i) => review(q, i, answers[i])));
    attempt = null;
    show('results', 'resultTitle');
  }

  if (student) {
    const defaults = ['setupTitle','examCodeDisplay','bankInfo','timeValue','rules','status']
      .map(id => [$(id), $(id).textContent]);
    document.addEventListener('test:reset', () => {
      revision++;
      bank = null;
      $('btnStart').disabled = $('btnStart').hidden = true;
      for (const [node, text] of defaults) node.textContent = text;
    });
    document.addEventListener('test:quiz-file', e => load('custom',false,e.detail));
  } else {
    $('bankSelect').onchange = e => load(e.target.value);
    $('retry').onclick = () => load('internet', true);
  }
  $('examSettings').onsubmit = e => {
    e.preventDefault();
    if (!$('btnStart').disabled) start();
  };
  $('btnRestartExam').onclick = () => start();
  $('btnSetup').onclick = () => show('setup', 'setupTitle');
  $('btnPrevQ').onclick = () => go(attempt.index - 1);
  $('btnNextQ').onclick = () => attempt.index + 1 === attempt.questions.length ? confirmSubmit() : go(attempt.index + 1);
  $('btnFlagQuestion').onclick = () => {
    if (!tick()) return;
    attempt.flags[attempt.index] = !attempt.flags[attempt.index];
    updateSheet();
  };
  $('btnOpenSubmitModal').onclick = confirmSubmit;
  $('btnCancelSubmit').onclick = () => $('submitModal').close();
  $('btnConfirmFinalSubmit').onclick = submit;
  $('missedOnly').onchange = e => {
    const list = $('reviewListContainer');
    for (const row of list.querySelectorAll('.right')) row.hidden = e.target.checked;
    $('allCorrect').hidden = !e.target.checked || Boolean(list.querySelector('.missed'));
  };
  window.addEventListener('keydown', e => {
    if (!attempt || $('submitModal').open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const key = e.key.toUpperCase();
    if (/^[ABCD]$/.test(key)) select(key);
    else if (/^[1-4]$/.test(key)) select(letters[Number(key)-1]);
    else if (e.key === 'ArrowLeft') go(attempt.index - 1);
    else if (e.key === 'ArrowRight') go(attempt.index + 1);
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
  if (student) window.SpaceSuite?.ready();
  else load('internet', true).finally(() => window.SpaceSuite?.ready());
})();
