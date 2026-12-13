(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const sizes = [10, 20, 30, 40, 50];
  const letters = 'ABCD';
  const storageKey = 'spacesuite:internet-exam:v1:' + (window.SpaceSuite?.profile() || '');
  const sizeButtons = [];
  let bank, groups, attempt, clock, revision = 0, count = 10;
  let internet = true;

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
  function prepareGroups(data) {
    const byPrompt = new Map();
    for (const q of data.questions) {
      if (q.excluded) continue;
      const key = promptKey(q);
      if (!byPrompt.has(key)) byPrompt.set(key, []);
      byPrompt.get(key).push(q);
    }
    if (byPrompt.size < sizes.at(-1)) throw Error('Ngân hàng chưa đủ 50 câu khác nhau.');
    return [...byPrompt.values()];
  }

  function draw() {
    if (!internet) return bank.questions;
    const pool = groups.slice(), questions = [];
    for (let i = 0; i < count; i++) {
      const j = i + Math.floor(Math.random() * (pool.length - i));
      [pool[i], pool[j]] = [pool[j], pool[i]];
      const variants = pool[i];
      questions.push(variants[Math.floor(Math.random() * variants.length)]);
    }
    return questions;
  }

  const timeChoice = $('durationSelect');
  const customMinutes = $('customMinutes');
  function defaultSeconds() {
    return internet ? count * 60 : Math.max(1, Math.round((bank.durationMinutes ?? 15) * 60));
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
    const seconds = defaultSeconds();
    $('timeValue').textContent = 'Mặc định · ' + (seconds % 60 ? format(seconds) : (seconds / 60) + ' phút');
  }
  for (const n of sizes) {
    const b = element('button', n);
    b.type = 'button';
    b.value = String(n);
    b.setAttribute('aria-label', n + ' câu');
    b.onclick = () => chooseSize(n);
    $('sizeChoices').append(b);
    sizeButtons.push(b);
  }
  chooseSize(count);

  let currentSource = 'internet', custom;
  function configure(data, source) {
    validate(data);
    const variants = source === 'internet' ? prepareGroups(data) : null;
    currentSource = source;
    internet = source === 'internet';
    bank = data;
    groups = variants;
    $('bankSelect').value = source;
    $('examCodeDisplay').textContent = data.testTitle || data.testCode || 'Đề tự chọn';
    if (internet) {
      $('examCodeDisplay').replaceChildren('Internet & ', element('span', 'Thương mại'), ' ', element('span', 'điện tử'));
    }
    $('bankInfo').textContent = internet ? data.questions.length + ' câu hỏi  ·  ' +
      new Set(data.questions.map(q => q.chapter)).size + ' chương' : data.questions.length + ' câu hỏi';
    $('sizes').hidden = !internet;
    timeChoice.disabled = false;
    timeChoice.value = 'auto';
    customMinutes.value = '';
    showTimeInput();
    $('rules').textContent = (internet ? 'Đề được rút ngẫu nhiên, không lặp câu. ' : 'Chọn một đáp án cho mỗi câu. ') +
      'Bài tự nộp khi hết giờ. Câu bỏ trống không được điểm.';
    $('btnRestartExam').textContent = internet ? 'Tạo đề mới' : 'Làm lại';
    $('btnStart').disabled = false;
    $('status').textContent = '';
    $('retry').hidden = true;
    chooseSize(count);
  }
  async function load(source, resume = false, file = null) {
    const id = ++revision;
    $('btnStart').disabled = true;
    $('retry').hidden = true;
    $('status').textContent = 'Đang tải đề…';
    try {
      let data;
      if (file) {
        data = validate(JSON.parse(await file.text()));
        if (id !== revision) return;
        custom = data;
        if (!$('customOption')) {
          const option = element('option', 'Đề đã nạp');
          option.id = 'customOption';
          option.value = 'custom';
          $('bankSelect').append(option);
        }
        $('customOption').textContent = file.name;
      } else if (source === 'custom') {
        data = custom;
      } else {
        const response = await fetch(source === 'internet' ? './assets/internet-tmdt.json' : './assets/vocabulary_test_bank.json');
        if (!response.ok) throw Error('Không tải được ngân hàng câu hỏi.');
        const json = await response.json();
        data = source === 'internet' ? json : json.sets[Number(source)];
      }
      if (id !== revision) return;
      configure(data, source);
      if (resume) restore();
    } catch (err) {
      if (id !== revision) return;
      $('status').textContent = err instanceof SyntaxError ? 'Tệp JSON không hợp lệ.' : 'Không mở được đề. ' + err.message;
      $('bankSelect').value = currentSource;
      $('btnStart').disabled = !bank;
      $('retry').hidden = Boolean(bank);
      if (!bank) $('bankInfo').textContent = 'Chưa tải được ngân hàng câu hỏi';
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
      const {questions, answers, flags, index, deadline, minutes} = attempt;
      sessionStorage.setItem(storageKey, JSON.stringify({ids: questions.map(q => q.sourceId), answers, flags, index, deadline, minutes}));
    } catch { /* Practice also works with browser storage disabled. */ }
  }
  function restore() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch { return; }
    if (!saved) return;
    // Older attempts used one minute per question and saved only the deadline.
    const {ids, answers, flags, deadline, index, minutes = null} = saved;
    if (!Array.isArray(ids) || !sizes.includes(ids.length) ||
        !Number.isInteger(index) || index < 0 || index >= ids.length ||
        !Array.isArray(answers) || answers.length !== ids.length || answers.some(a => a !== null && ![...letters].includes(a)) ||
        !Array.isArray(flags) || flags.length !== ids.length || flags.some(v => typeof v !== 'boolean') ||
        (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)) ||
        !Number.isFinite(deadline) || deadline > Date.now() + (minutes ?? ids.length) * 60000) return;
    const questions = ids.map(id => bank.questions.find(q => q.sourceId === id && !q.excluded));
    if (!questions.every(Boolean) || new Set(questions.map(promptKey)).size !== questions.length) return;
    chooseSize(ids.length);
    if (minutes !== null) {
      timeChoice.value = String(minutes);
      if (!timeChoice.value) {
        timeChoice.value = 'custom';
        customMinutes.value = minutes;
        showTimeInput();
      }
    }
    start({questions, answers, flags, deadline, index});
  }
  function start(saved) {
    const questions = saved?.questions || draw();
    const minutes = timeChoice.value === 'auto' ? null :
      timeChoice.value === 'custom' ? customMinutes.valueAsNumber : Number(timeChoice.value);
    const seconds = minutes === null ? defaultSeconds() : minutes * 60;
    attempt = {
      questions, minutes, seconds, deadline: Date.now() + seconds * 1000, index: 0,
      answers: Array(questions.length).fill(null), flags: Array(questions.length).fill(false), ...saved
    };
    $('subject').textContent = $('examCodeDisplay').textContent;
    $('reviewListContainer').replaceChildren();
    render();
    show('exam', 'qPromptText');
    clearInterval(clock);
    clock = setInterval(tick, 500);
    tick();
  }
  const remaining = () => Math.max(0, Math.ceil((attempt.deadline - Date.now()) / 1000));
  const format = s => [Math.floor(s / 60), s % 60].map(v => String(v).padStart(2, '0')).join(':');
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
      b.onclick = () => select(key);
      return b;
    }));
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
    $('paletteGrid').replaceChildren(...questions.map((q, i) => {
      const b = element('button', i + 1);
      b.setAttribute('aria-label', 'Câu ' + (i + 1) + (answers[i] ? ', chọn ' + answers[i] : ', chưa chọn') + (flags[i] ? ', đã đánh dấu' : ''));
      if (i === index) b.setAttribute('aria-current', 'step');
      b.classList.toggle('answered', Boolean(answers[i]));
      b.classList.toggle('flagged', flags[i]);
      b.onclick = () => go(i);
      return b;
    }));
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

  $('bankSelect').onchange = e => load(e.target.value);
  $('jsonFileInput').onchange = e => {
    const file = e.target.files[0];
    if (file) load('custom', false, file);
    e.target.value = '';
  };
  $('retry').onclick = () => load('internet', true);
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
  load('internet', true).finally(() => window.SpaceSuite?.ready());
})();
