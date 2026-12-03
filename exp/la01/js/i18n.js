// Language for LA-01: Vietnamese (source) and English.
// Order of precedence: ?lang= launch param (from Lean Academy) > learner's last choice (localStorage) > Vietnamese.
// UI strings live next to their use as L('tiếng Việt', 'English'); static HTML uses data-i18n keys below.

export const LANGS = ['vi', 'en'];
const KEY = 'la01-battery:lang';
const norm = (l) => { const x = String(l || '').toLowerCase().slice(0, 2); return LANGS.includes(x) ? x : null; };
const saved = () => { try { return norm(localStorage.getItem(KEY)); } catch { return null; } };

let cur = 'vi';
const listeners = new Set();

export function initLang(params) {
  cur = norm(params?.get?.('lang')) || saved() || 'vi';
  document.documentElement.lang = cur;
  applyStatic();
  syncSwitches();
  return cur;
}
export const lang = () => cur;
/** Pick the string (or any value) for the current language. */
export const L = (vi, en) => (cur === 'en' ? en : vi);
/** Locale for dates and numbers. */
export const locale = () => (cur === 'en' ? 'en-GB' : 'vi-VN');
/** Decimal number with the right separator (1.5 → "1,5" in Vietnamese). */
export const num = (n) => (cur === 'en' ? String(n) : String(n).replace('.', ','));

export function setLang(l) {
  const n = norm(l);
  if (!n || n === cur) return;
  cur = n;
  try { localStorage.setItem(KEY, n); } catch { /* private mode */ }
  document.documentElement.lang = n;
  applyStatic();
  syncSwitches();
  listeners.forEach((f) => { try { f(n); } catch (e) { console.error(e); } });
}
export function onLangChange(f) { listeners.add(f); return () => listeners.delete(f); }

/** Wire every .lang-switch on the page (gate + top bar). */
export function wireSwitches(root = document) {
  root.querySelectorAll('.lang-switch [data-lang]').forEach((b) => {
    if (b.dataset.wired) return;
    b.dataset.wired = '1';
    b.addEventListener('click', () => setLang(b.dataset.lang));
  });
  syncSwitches();
}
function syncSwitches() {
  document.querySelectorAll('.lang-switch [data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === cur)));
}

// ---------------------------------------------------------------- static HTML strings
// data-i18n="key" → textContent; data-i18n-html="key" → innerHTML (trusted, our own strings);
// data-i18n-attr="title:key; aria-label:key2; placeholder:key3"
const DICT = {
  'doc.title': ['LA-01 · Lean Awareness — Chuyền pack pin 3D cùng Captain Volty', 'LA-01 · Lean Awareness — 3D battery pack line with Captain Volty'],
  skip: ['Bỏ qua khung 3D, tới bài học', 'Skip the 3D view, go to the lesson'],
  'gate.lead': ['Chuyền pack pin 3D cùng <strong>Captain Volty</strong>. Theo dõi đơn 50 pack qua bốn trạm, thử hai cách bàn giao và quyết định bằng dữ liệu, không bỏ bước an toàn nào.',
    'A 3D battery pack line with <strong>Captain Volty</strong>. Follow an order of 50 packs through four stations, try two hand-off rules and decide with data, without skipping a single safety step.'],
  'gate.meta': ['45 phút · 15 lý thuyết + 30 mô phỏng · Awareness', '45 min · 15 theory + 30 simulation · Awareness'],
  'gate.modes': ['Chế độ học', 'Learning mode'],
  'mode.self': ['Tự học', 'Self-study'],
  'mode.join': ['Vào lớp', 'Join a class'],
  'mode.captain': ['Captain (trainer)', 'Captain (trainer)'],
  'f.member.hint': ['2–16 ký tự chữ hoặc số. Tự chọn, không dùng mã nhân viên.', '2–16 letters or digits. Your own choice, not your employee ID.'],
  'f.member.ph': ['VD: VOLTY07', 'e.g. VOLTY07'],
  'f.name': ['Tên hiển thị', 'Display name'],
  'f.room': ['Mã lớp', 'Class code'],
  'f.room.ph': ['VD: LAK-42', 'e.g. LAK-42'],
  'lang.label': ['Ngôn ngữ', 'Language'],
  'nav.progress': ['Tiến độ khóa học', 'Course progress'],
  'btn.view': ['Chuyển 3D / 2D (V)', 'Switch 3D / 2D (V)'],
  'btn.motion': ['Giảm chuyển động', 'Reduce motion'],
  'btn.captain': ['Bảng điều khiển Captain (C)', 'Captain panel (C)'],
  'stage': ['Chuyền pack pin', 'Battery pack line'],
  'resetView': ['Về góc nhìn của bài', 'Back to the lesson view'],
  'resetView.lbl': ['Góc nhìn bài', 'Lesson view'],
  'flat': ['Sơ đồ bốn trạm dạng chữ', 'Four stations as text'],
  'illus': ['Hình minh họa bài lý thuyết', 'Theory illustration'],
  replay: ['Xem lại hình động', 'Replay the animation'],
  'replay.lbl': ['↻ Xem lại', '↻ Replay'],
  'illus.zoom': ['Chạm để phóng to / thu nhỏ', 'Tap to zoom in / out'],
  'zoom.hint': ['Chạm vào hình để phóng to, vuốt ngang để xem', 'Tap the picture to zoom, swipe sideways to look around'],
  prev: ['← Quay lại', '← Back'],
  next: ['Tiếp tục →', 'Continue →'],
  follow: ['Đang theo Captain', 'Following the Captain'],
  'cap.aria': ['Bảng điều khiển Captain', 'Captain panel'],
  'cap.code': ['Mã lớp', 'Class code'],
  'cap.sync': ['Đưa cả lớp tới bài này', 'Bring the whole class here'],
  'cap.sim': ['Chạy mô phỏng cho cả lớp', 'Run the simulation for everyone'],
  'cap.learners': ['Học viên', 'Learners'],
  'cap.answers': ['Câu trả lời', 'Answers'],
  noscript: ['Khóa học cần bật JavaScript.', 'This course needs JavaScript.'],
};
export const t = (key) => (DICT[key] ? DICT[key][cur === 'en' ? 1 : 0] : key);

export function applyStatic(root = document) {
  document.title = t('doc.title');
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').map((s) => s.trim()).filter(Boolean).forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      el.setAttribute(attr, t(key));
    });
  });
}
