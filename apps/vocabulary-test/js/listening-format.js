// Only the JSON payload is portable. Never load the sender's document as a page.
export const fileLimit = 96 * 1024 * 1024;
const media = new Set(['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav']);
const isText = v => typeof v === 'string' && v.trim().length > 0;
const fail = message => { throw new Error(message); };
const text = v => typeof v === 'string' ? v.trim() : '';
export const letter = index => String.fromCharCode(65 + index);
const normal = s => s.normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

export function readPackage(raw, openQuiz) {
  let payload = raw.trim();
  if (payload.startsWith('<')) {
    const start = /\bconst\s+lesson\s*=\s*(?=\{)/.exec(payload);
    if (!start) fail('Hãy chọn bài học viên đã xuất. Tệp soạn bài và các trang HTML khác không phải là đề.');
    payload = payload.slice(start.index + start[0].length);
    const end = /;\s*const\s+tracks\s*=\s*lesson\.tracks\s*;/.exec(payload);
    if (!end) fail('Tệp bài nghe bị thiếu dữ liệu. Hãy tải lại tệp gốc.');
    payload = payload.slice(0, end.index);
  }
  let data;
  try { data = JSON.parse(payload); }
  catch { fail('Dữ liệu bài tập không hợp lệ. Hãy kiểm tra tệp đã tải.'); }
  if (openQuiz && Array.isArray(data?.questions) && !data.tracks) {
    openQuiz(data);
    return null;
  }
  if (!isText(data?.title) || !Array.isArray(data.tracks) || !data.tracks.length || data.tracks.length > 80)
    fail('Cần một tệp bài nghe HTML hoặc JSON do giáo viên xuất. Với đề trắc nghiệm, dùng “Nạp đề JSON” bên dưới.');
  let total = 0, keyed = 0, chars = 0;
  const tracks = data.tracks.map((t, i) => {
    const prefix = 'Phần ' + (i + 1) + ' · ';
    const mime = t?.mime ?? 'audio/mpeg';
    if (!media.has(mime) || !isText(t?.sound) || t.sound.length % 4 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(t.sound))
      fail(prefix + 'Thiếu audio hoặc dữ liệu âm thanh bị lỗi.');
    if (!Array.isArray(t.questions) || !t.questions.length || (total += t.questions.length) > 500)
      fail(prefix + 'Cần có câu hỏi. Mỗi tệp hỗ trợ tối đa 500 câu.');
    const parts = t.parts ?? [];
    if (!Array.isArray(parts) || parts.length > t.questions.length || parts.some(p => !Array.isArray(p) ||
        p.length !== 2 || !p.every(Number.isFinite) || p[0] < 0 || p[1] <= p[0]))
      fail(prefix + 'Mốc thời gian phát lại không hợp lệ.');
    const numbers = new Set();
    const questions = t.questions.map((item, j) => {
      const num = item?.num ?? j + 1, label = prefix + 'Câu ' + (j + 1);
      if (!Number.isSafeInteger(num) || num < 1 || numbers.has(num) || !isText(item?.q) ||
          !Array.isArray(item.o) || item.o.length === 1 || item.o.length > 26 || !item.o.every(isText))
        fail(label + ' thiếu nội dung, sai số thứ tự hoặc thiếu lựa chọn.');
      numbers.add(num);
      let a = text(item.a);
      if (item.a != null && typeof item.a !== 'string') fail(label + ' có đáp án sai định dạng.');
      if (/^[-–—]$/.test(a)) a = '';
      if (a) {
        if (item.o.length) a = a.toUpperCase();
        if (item.o.length ? !item.o.some((_, n) => letter(n) === a) : !a.split('/').every(isText))
          fail(label + ' có đáp án không khớp.');
        keyed++;
      }
      chars += item.q.length + item.o.join('').length + a.length;
      return {num, q:item.q.trim(), o:item.o.map(text), a};
    });
    const title = text(t.title) || text(t.name) || 'Phần ' + (i + 1);
    const intro = text(t.intro), tip = text(t.tip), tipTitle = text(t.tipTitle);
    chars += title.length + intro.length + tip.length + tipTitle.length;
    if (chars > 250000 || title.length > 500 || data.title.length > 500) fail('Nội dung đề quá dài. Hãy chia nhỏ bài.');
    const name = text(t.name) || title;
    const slide = Number.isInteger(t.slide) ? t.slide : null;
    return {title, name, slide, intro, tip, tipTitle, questions, parts, mime, sound:t.sound};
  });
  return {title:data.title.trim(), tracks, total, keyed};
}

export function mark(q, response) {
  if (!q.a) return null;
  const value = normal(response || '');
  return !!value && q.a.split('/').some(accepted => normal(accepted) === value);
}

export function score(lesson, answers) {
  let filled = 0, correct = 0;
  const rows = lesson.tracks.map((track, i) => track.questions.map((q, j) => {
    const response = text(answers[i + '-' + j]);
    if (response) filled++;
    const right = mark(q, response);
    if (right) correct++;
    return {response, right};
  }));
  return {rows, filled, correct, grade:lesson.keyed ? Math.round(correct * 100 / lesson.keyed) / 10 : null};
}
