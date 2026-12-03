import { L } from './i18n.js';
// LA-01 · Part 1 illustrations — animated SVG (CSS keyframes + SMIL), no 3D, no external assets.
// Each visual is a pure function returning SVG markup. Animations loop; under reduced motion every
// animated element falls back to its resting pose (CSS var --rest) and SMIL elements are removed.

const C = { navy: '#1E3656', teal: '#13A89E', teal2: '#2EC4B6', green: '#1F8A5B', red: '#D4442F', yellow: '#F2B200',
  ink: '#17273a', muted: '#5b6b7c', line: '#d8e0e7', bg: '#f4f7f9', pack: '#22303f', cell: '#2f80c8', carton: '#c89b62' };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (x, y, s, { size = 16, w = 600, fill = C.ink, anchor = 'middle', cls = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
const anim = (cls, rest, delay = 0, extra = '') => `class="v-anim ${cls}" style="--rest:${rest};animation-delay:${delay}s;${extra}"`;

// ---- small icons -----------------------------------------------------------
const packIcon = (x, y, s = 1, col = C.pack) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-22" y="-16" width="44" height="32" rx="6" fill="${col}"/><rect x="-14" y="-8" width="16" height="8" rx="2" fill="#fff" opacity=".9"/><rect x="6" y="-20" width="10" height="6" rx="2" fill="${C.red}"/><rect x="-22" y="10" width="44" height="4" fill="${C.teal2}"/></g>`;
const cellIcon = (x, y, s = 1, col = C.cell) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-20" width="18" height="40" rx="6" fill="${col}"/><rect x="-4" y="-24" width="8" height="5" rx="1.5" fill="#cfd6dc"/><rect x="-9" y="8" width="18" height="5" fill="#fff" opacity=".7"/></g>`;
const trayIcon = (x, y, s = 1, col = C.pack) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-34" y="4" width="68" height="8" rx="2" fill="#3b4a5c"/>${[0,1,2,3].map(i => `<rect x="${-30 + i * 16}" y="-12" width="12" height="16" rx="2" fill="${col}"/>`).join('')}</g>`;
const clockIcon = (x, y, r = 16, col = C.red, spin = true) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${col}" stroke-width="3"/><line x1="0" y1="0" x2="0" y2="${-r * 0.6}" stroke="${col}" stroke-width="3" stroke-linecap="round" ${spin ? `class="v-spin" style="transform-origin:0 0"` : ''}/><line x1="0" y1="0" x2="${r * 0.45}" y2="0" stroke="${col}" stroke-width="3" stroke-linecap="round"/></g>`;
const boxesIcon = (x, y, col = C.red) => `<g transform="translate(${x} ${y})"><rect x="-18" y="-4" width="16" height="14" fill="${col}"/><rect x="2" y="-4" width="16" height="14" fill="${col}" opacity=".8"/><rect x="-8" y="-20" width="16" height="14" fill="${col}" opacity=".9"/></g>`;
const stepsIcon = (x, y, col = C.red) => `<g transform="translate(${x} ${y})" fill="${col}"><ellipse cx="-8" cy="4" rx="5" ry="9"/><ellipse cx="8" cy="-6" rx="5" ry="9"/></g>`;
const cartonIcon = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-20" width="52" height="40" rx="3" fill="${C.carton}"/><rect x="-26" y="-20" width="52" height="7" fill="#e9d7b5"/><rect x="4" y="-4" width="16" height="16" fill="#fff"/><rect x="4" y="-4" width="16" height="5" fill="#222"/></g>`;
const personIcon = (x, y, col = C.navy, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-26" r="11" fill="${col}"/><path d="M-18 14 Q-18 -10 0 -10 Q18 -10 18 14 Z" fill="${col}"/></g>`;
const volty = (x, y, s = 1, pose = 'wave') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="v-bob"><image href="./assets/volty/${pose}.webp" x="-40" y="-62" width="80" height="100" preserveAspectRatio="xMidYMax meet"/></g></g>`;
const svg = (body, label, extraDefs = '') => `<svg viewBox="0 0 800 460" role="img" aria-label="${esc(label)}" class="v-svg"><defs>
  <pattern id="vStripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="${C.red}"/><rect x="6" width="6" height="12" fill="#e8705f"/></pattern>
  <marker id="vArrG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.green}"/></marker>
  <marker id="vArrY" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.yellow}"/></marker>
  <marker id="vArrN" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.navy}"/></marker>
  ${extraDefs}</defs><rect width="800" height="460" rx="18" fill="#fff"/>${body}</svg>`;
const station = (x, y, w, h, title, sub, col = C.navy) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff" stroke="${col}" stroke-width="2.5"/>${T(x + w / 2, y + h / 2 - 2, title, { size: 15, w: 700, fill: col })}${sub ? T(x + w / 2, y + h / 2 + 17, sub, { size: 11, w: 500, fill: C.muted }) : ''}</g>`;

// ---- 1. Lean filter ----------------------------------------------------------
function leanFilter() {
  const items = [
    { k: 'v', ic: packIcon(0, 0, 1.1) }, { k: 'w', ic: clockIcon(0, 0, 17), lab: L('Chờ', 'Waiting') }, { k: 'v', ic: packIcon(0, 0, 1.1) },
    { k: 'w', ic: boxesIcon(0, 6), lab: L('Tồn', 'Stock') }, { k: 'v', ic: packIcon(0, 0, 1.1) }, { k: 'w', ic: stepsIcon(0, 0), lab: L('Đi lại', 'Walking') },
  ];
  const dur = 9, per = dur / items.length;
  const moving = items.map((it, i) => {
    const restX = it.k === 'v' ? 540 + (i % 3) * 8 : 340 + i * 6;
    const rest = it.k === 'v' ? `translate(${restX}px,0px)` : `translate(${245 + i * 9}px,112px)`;
    return `<g transform="translate(70 238)"><g ${anim(it.k === 'v' ? 'v-pass' : 'v-dropout', rest, (i * per).toFixed(2), `animation-duration:${dur}s`)}>${it.ic}${it.lab ? T(0, 38, it.lab, { size: 12, fill: C.red }) : ''}</g></g>`;
  }).join('');
  return svg(`
    ${T(400, 46, L('Lean: giữ cái khách cần · bỏ cái khách không cần', 'Lean: keep what the customer needs · drop the rest'), { size: 20, w: 800, fill: C.navy })}
    <rect x="40" y="258" width="560" height="14" rx="7" fill="#3b4a5c"/>
    ${[...Array(10)].map((_, i) => `<circle cx="${70 + i * 55}" cy="265" r="4" fill="#9aa7b4"/>`).join('')}
    <g><rect x="300" y="150" width="80" height="128" rx="10" fill="${C.yellow}" opacity=".18" stroke="${C.yellow}" stroke-width="3" stroke-dasharray="8 6"/>${T(340, 140, L('Bộ lọc Lean', 'Lean filter'), { size: 14, w: 800, fill: '#7a5a00' })}</g>
    <g><rect x="280" y="340" width="140" height="70" rx="10" fill="${C.red}" opacity=".12" stroke="${C.red}" stroke-width="2.5"/>${T(350, 432, L('Lãng phí · bỏ bớt', 'Waste · reduce'), { size: 14, w: 700, fill: C.red })}</g>
    ${moving}
    <g transform="translate(690 230)">${personIcon(0, 0, C.green, 1.4)}<circle cx="-6" cy="-40" r="2" fill="#fff"/><circle cx="6" cy="-40" r="2" fill="#fff"/><path d="M-6 -32 Q0 -27 6 -32" stroke="#fff" stroke-width="2" fill="none"/>${T(0, 50, L('Khách hàng', 'Customer'), { size: 15, w: 700, fill: C.green })}${T(0, 70, L('nhận đúng pack, đúng hạn', 'gets the right packs, on time'), { size: 12, w: 500, fill: C.muted })}</g>
    ${volty(90, 120, 1)}
    <g transform="translate(130 92)"><rect width="150" height="40" rx="10" fill="${C.bg}"/>${T(75, 25, L('An toàn: giữ nguyên!', 'Safety: always kept!'), { size: 13, w: 700, fill: C.navy })}</g>
  `, L('Các pack đi qua bộ lọc Lean tới khách hàng, còn chờ đợi, tồn kho, đi lại rơi vào thùng lãng phí', 'Packs pass through the Lean filter to the customer, while waiting, stock and walking fall into the waste bin'));
}

// ---- 2. Battery cost -------------------------------------------------------------
function batteryCost() {
  const packs = [...Array(10)].map((_, i) => {
    const bad = i >= 7;
    return `<g transform="translate(${470 + (i % 5) * 62} ${150 + Math.floor(i / 5) * 62})">${packIcon(0, 0, 1, C.pack)}${bad ? `<g ${anim('v-turnbad', 'scale(1)', (1.2 + (i - 7) * 0.4).toFixed(1))}><rect x="-24" y="-18" width="48" height="36" rx="7" fill="${C.red}" opacity=".85"/>${T(0, 6, '✕', { size: 20, w: 800, fill: '#fff' })}</g>` : ''}</g>`;
  }).join('');
  return svg(`
    ${T(400, 46, L('Cell là thứ đắt nhất trên chuyền', 'Cells are the most expensive thing on the line'), { size: 20, w: 800, fill: C.navy })}
    <g transform="translate(120 90)">
      <rect x="0" y="16" width="150" height="300" rx="40" fill="${C.bg}" stroke="${C.navy}" stroke-width="3"/>
      <rect x="50" y="2" width="50" height="18" rx="5" fill="#cfd6dc"/>
      <clipPath id="vCellClip"><rect x="3" y="19" width="144" height="294" rx="37"/></clipPath>
      <g clip-path="url(#vCellClip)"><rect x="0" y="91" width="150" height="225" fill="${C.cell}" ${anim('v-growup', 'scaleY(1)', 0.2, 'transform-box:fill-box;transform-origin:50% 100%')}/></g>
      ${T(75, 200, '~75%', { size: 34, w: 800, fill: '#fff' })}${T(75, 226, L('vật liệu', 'materials'), { size: 15, w: 700, fill: '#fff' })}
      ${T(75, 60, L('sản xuất,', 'manufacturing,'), { size: 12, w: 600, fill: C.muted })}${T(75, 76, L('khác', 'other'), { size: 12, w: 600, fill: C.muted })}
      ${T(75, 350, L('Giá 1 cell', 'Price of 1 cell'), { size: 15, w: 700, fill: C.navy })}
    </g>
    ${packs}
    ${T(624, 300, L('15–30% hỏng trong những năm đầu', '15–30% scrap in the first years'), { size: 15, w: 700, fill: C.red })}
    ${T(624, 322, L('ở nhà máy cell mới (Fraunhofer FFB)', 'at new cell plants (Fraunhofer FFB)'), { size: 12, w: 500, fill: C.muted })}
    <g transform="translate(500 360)"><rect width="250" height="60" rx="12" fill="${C.yellow}" opacity=".18"/>${boxesIcon(34, 36, C.yellow)}${T(150, 28, L('Để pin nằm chờ nhiều', 'Lots of batteries waiting'), { size: 13, w: 700, fill: '#7a5a00' })}${T(150, 47, L('= tốn chỗ + rủi ro cháy', '= wasted space + fire risk'), { size: 13, w: 700, fill: '#7a5a00' })}</g>
  `, L('Vật liệu chiếm khoảng 75% giá một cell; nhà máy mới hỏng 15 đến 30% sản phẩm; tồn pin nhiều làm tăng rủi ro', 'Materials are about 75% of a cell\'s price; new plants scrap 15 to 30% of output; lots of battery stock raises risk'));
}

// ---- 3. Roadmap ---------------------------------------------------------------
function roadmap() {
  const d = 'M80 320 C 140 320, 150 220, 210 220 S 290 320, 350 320 S 430 220, 490 220 S 560 320, 610 320 S 680 220, 710 220';
  const stops = [[80, 320, '1', L('Lean là gì', 'What is Lean'), 1], [210, 220, '2', L('Giá trị', 'Value'), 0], [350, 320, '3', L('5 nguyên lý', '5 principles'), 1], [490, 220, '4', L('Dòng giá trị', 'Value stream'), 0], [610, 320, '5', L('Đẩy & kéo', 'Push & pull'), 1], [710, 220, '6', L('Dừng khi bất thường', 'Stop on abnormality'), 0]];
  return svg(`
    ${T(400, 46, L('Lộ trình 15 phút', 'Your 15-minute route'), { size: 20, w: 800, fill: C.navy })}
    <path d="${d}" fill="none" stroke="${C.line}" stroke-width="18" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="${C.teal2}" stroke-width="6" stroke-linecap="round" stroke-dasharray="14 12" class="v-dash"/>
    ${stops.map(([x, y, n, l, below], i) => `<g ${anim('v-pop', 'scale(1)', (0.3 + i * 0.35).toFixed(2), 'transform-box:fill-box;transform-origin:center')}><circle cx="${x}" cy="${y}" r="20" fill="${C.navy}"/>${T(x, y + 6, n, { size: 16, w: 800, fill: '#fff' })}${T(x, below ? y + 46 : y - 32, l, { size: 13, w: 700, fill: C.navy })}</g>`).join('')}
    <g transform="translate(710 220)"><line x1="40" y1="20" x2="40" y2="-50" stroke="${C.navy}" stroke-width="3"/><path d="M40 -50 L76 -39 L40 -28 Z" fill="${C.yellow}"/></g>
    <g transform="translate(400 412)"><rect x="-150" y="-26" width="300" height="44" rx="12" fill="${C.teal}" opacity=".12"/>${T(0, 2, L('Kiểm tra 10 câu → đạt ≥ 8 → mở Phần 2', '10-question test → pass ≥ 8 → Part 2 opens'), { size: 14, w: 700, fill: C.teal })}</g>
    <g>${volty(0, 0, 0.75, 'captain')}<animateMotion class="v-smil" dur="9s" repeatCount="indefinite" path="${d}" rotate="0"/></g>
  `, L('Lộ trình 6 mục của Phần 1, kết thúc bằng bài kiểm tra 10 câu', 'The 6 topics of Part 1, ending with a 10-question test'));
}

// ---- 4. Three bins -------------------------------------------------------------
function threeBins() {
  const bins = [[150, 'va', C.green, L('VA · Tạo giá trị', 'VA · Value-adding'), L('làm tốt', 'do it well')], [400, 'nnva', C.yellow, L('NNVA · Cần thiết', 'NNVA · Necessary'), L('giữ, chống sai', 'keep, mistake-proof')], [650, 'nva', C.red, L('NVA · Lãng phí', 'NVA · Waste'), L('giảm dần', 'reduce')]];
  const cards = [[L('Hàn pack', 'Weld pack'), 0, 0], ['EOL test', 1, 0], [L('Pack nằm chờ', 'Pack waiting'), 2, 0], [L('Lắp BMS', 'Fit BMS'), 0, 1], [L('Nhãn + SOC', 'Label + SOC'), 1, 1], [L('Đi tìm khay', 'Search for tray'), 2, 1]];
  const dur = 12;
  return svg(`
    ${T(400, 46, L('Mọi việc rơi vào 1 trong 3 rổ', 'Every task falls into 1 of 3 bins'), { size: 20, w: 800, fill: C.navy })}
    <g transform="translate(400 96)"><rect x="-150" y="-22" width="300" height="40" rx="20" fill="${C.bg}"/>${T(0, 4, L('Việc này có làm pack tốt hơn không?', 'Does this task make the pack better?'), { size: 13, w: 700, fill: C.navy })}</g>
    ${bins.map(([x, , col, name, sub]) => `<g><path d="M${x - 105} 290 L${x + 105} 290 L${x + 88} 420 L${x - 88} 420 Z" fill="${col}" opacity=".14" stroke="${col}" stroke-width="3"/>${T(x, 444, name, { size: 15, w: 800, fill: col === C.yellow ? '#7a5a00' : col })}${T(x, 312, sub, { size: 12, w: 700, fill: col === C.yellow ? '#7a5a00' : col })}</g>`).join('')}
    ${cards.map(([label, b, row], i) => {
      const [x, , col] = bins[b];
      const ty = 230 + 120 - row * 46 - 10;
      return `<g transform="translate(${x} 0)"><g ${anim('v-fallin', `translate(0px,${ty}px)`, (i * (dur / 6)).toFixed(2), `animation-duration:${dur}s;--ty:${ty}px`)}><rect x="-70" y="-20" width="140" height="38" rx="9" fill="#fff" stroke="${col}" stroke-width="2.5"/>${T(0, 5, label, { size: 14, w: 700, fill: C.ink })}</g></g>`;
    }).join('')}
  `, L('Sáu việc rơi vào ba rổ: VA tạo giá trị, NNVA cần thiết, NVA lãng phí', 'Six tasks drop into three bins: VA value-adding, NNVA necessary, NVA waste'));
}

// ---- 5. NNVA gate --------------------------------------------------------------
function nnvaGate() {
  const checks = [['EOL', 0.9], ['SOC', 1.5], [L('Nhãn', 'Label'), 2.1]];
  return svg(`
    ${T(400, 46, L('Cổng an toàn: đi qua, không đi vòng', 'Safety gate: go through, never around'), { size: 20, w: 800, fill: C.navy })}
    <rect x="40" y="300" width="720" height="14" rx="7" fill="#3b4a5c"/>
    <g><rect x="330" y="150" width="140" height="156" rx="14" fill="none" stroke="${C.yellow}" stroke-width="8"/>${T(400, 138, L('Cổng NNVA', 'NNVA gate'), { size: 14, w: 800, fill: '#7a5a00' })}
      ${checks.map(([l, dl], i) => `<g transform="translate(${360 + i * 40} 182)"><circle r="14" fill="${C.line}"/><circle r="14" fill="${C.green}" ${anim('v-lighton', 'scale(1)', dl, 'transform-box:fill-box;transform-origin:center;animation-duration:6s')}/>${T(0, 5, '✓', { size: 14, w: 800, fill: '#fff' })}${T(0, 34, l, { size: 11, w: 700, fill: C.navy })}</g>`).join('')}
      <rect x="342" y="236" width="116" height="4" fill="${C.red}" class="v-scan"/>
    </g>
    <g transform="translate(0 0)"><g ${anim('v-gatepass', 'translate(560px,0px)', 0, 'animation-duration:6s')}>${packIcon(80, 285, 1.2)}</g></g>
    ${cartonIcon(700, 278, 1.3)}${T(700, 340, L('Đóng thùng', 'Carton'), { size: 13, w: 700, fill: C.green })}
    <path d="M150 250 C 200 70, 600 70, 650 250" fill="none" stroke="${C.red}" stroke-width="4" stroke-dasharray="10 8"/>
    <g transform="translate(400 96)"><circle r="26" fill="${C.red}"/><path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
    ${T(400, 76, L('Không đi tắt', 'No shortcuts'), { size: 13, w: 800, fill: C.red })}
    <g transform="translate(400 400)"><rect x="-230" y="-26" width="460" height="44" rx="12" fill="${C.bg}"/>${T(0, 2, L('Lean làm cổng nhanh hơn, khó sai hơn: quét nhãn, cổng đo OCV/SOC', 'Lean makes the gate faster and harder to get wrong: label scan, OCV/SOC gate'), { size: 13, w: 700, fill: C.navy })}</g>
  `, L('Pack đi qua cổng kiểm EOL, SOC, nhãn rồi mới đóng thùng; đường tắt vòng qua cổng bị cấm', 'Packs go through the EOL, SOC and label gate before cartoning; the shortcut around the gate is forbidden'));
}

// ---- 6. Principles loop (interactive) ------------------------------------------
const PR = () => [['value', 'Value', L('Giá trị', '')], ['stream', 'Value Stream', L('Dòng giá trị', '')], ['flow', 'Flow', L('Dòng chảy', '')], ['pull', 'Pull', L('Kéo', '')], ['perfection', 'Perfection', L('Hoàn thiện', '')]];
function principlesLoop() {
  const cx = 400, cy = 240, r = 165;
  const pos = PR().map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const ring = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`;
  return svg(`
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.line}" stroke-width="14"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.teal2}" stroke-width="4" stroke-dasharray="12 14" class="v-dash"/>
    <g><circle r="9" fill="${C.yellow}"/><animateMotion class="v-smil" dur="10s" repeatCount="indefinite" path="${ring}"/></g>
    ${PR().map(([id, en, vi], i) => { const [x, y] = pos[i]; return `<g class="pl-node" data-node="${id}"><circle cx="${x}" cy="${y}" r="44" fill="#fff" stroke="${C.navy}" stroke-width="3"/><circle cx="${x}" cy="${y - 52}" r="14" fill="${C.navy}"/>${T(x, y - 47, String(i + 1), { size: 13, w: 800, fill: '#fff' })}${T(x, y + 2, en, { size: en.length > 8 ? 12 : 14, w: 800, fill: C.navy })}${T(x, y + 20, vi, { size: 11, w: 600, fill: C.muted })}</g>`; }).join('')}
    <g transform="translate(${cx} ${cy - 30})">${volty(0, 0, 0.85, 'think')}</g>
    <g transform="translate(${cx} ${cy + 40})"><rect x="-112" y="-18" width="224" height="30" rx="15" fill="${C.teal}" opacity=".12"/><text id="pl-q" x="0" y="2" font-size="12.5" font-weight="700" fill="${C.teal}" text-anchor="middle">${esc(L('Bấm từng ô bên phải', 'Click each tile on the right'))}</text></g>
  `, L('Vòng 5 nguyên lý Lean: Value, Value Stream, Flow, Pull, Perfection', 'The loop of 5 Lean principles: Value, Value Stream, Flow, Pull, Perfection'));
}

// ---- 7. Cell journey -----------------------------------------------------------
function cellJourney() {
  const segs = L(
    [['Trộn', 'Mixing', 40], ['Tráng phủ', 'Coating', 40], ['Cán', 'Calender', 30], ['Xẻ', 'Slitting', 30], ['Quấn', 'Winding', 36], ['Bơm, hàn', 'Filling', 40], ['Formation', 'hóa thành', 160, 1], ['Aging', 'ủ ổn định', 230, 1], ['Grading', 'OCV/IR', 44]],
    [['Mixing', '', 40], ['Coating', '', 40], ['Calendering', '', 30], ['Slitting', '', 30], ['Winding', '', 36], ['Filling', '', 40], ['Formation', 'first charge', 160, 1], ['Aging', 'rest & re-test', 230, 1], ['Grading', 'OCV/IR', 44]]);
  let x = 40; const y = 210;
  const blocks = segs.map(([vi, en, w, long], i) => { const b = { x, w, vi, en, long, i }; x += w + 4; return b; });
  const end = x;
  const path = `M 40 ${y - 34} L ${end - 26} ${y - 34}`;
  // keyPoints: fast across short steps (~30% of time), slow across the long ones
  return svg(`
    ${T(400, 46, L('Hành trình của một cell', 'The journey of a cell'), { size: 20, w: 800, fill: C.navy })}
    ${T(400, 72, L('Các bước làm điện cực rất nhanh · phần lớn thời gian là chờ', 'Electrode steps are very fast · most of the time is waiting'), { size: 13, w: 600, fill: C.muted })}
    ${blocks.map(b => `<g><rect x="${b.x}" y="${y}" width="${b.w}" height="34" rx="6" fill="${b.long ? 'url(#vStripe)' : C.teal2}"/>${b.long ? `${T(b.x + b.w / 2, y + 60, b.vi, { size: 15, w: 800, fill: C.red })}${T(b.x + b.w / 2, y + 78, b.en, { size: 12, w: 600, fill: C.muted })}` : `<text x="${b.x + b.w / 2}" y="${y + 50}" font-size="11" font-weight="700" fill="${C.navy}" text-anchor="end" transform="rotate(-50 ${b.x + b.w / 2} ${y + 50})">${esc(b.vi)}</text>`}</g>`).join('')}
    ${clockIcon(blocks[6].x + 80, y + 17, 13, '#fff')}${clockIcon(blocks[7].x + 115, y + 17, 13, '#fff')}
    <g transform="translate(${(blocks[6].x + blocks[7].x + blocks[7].w) / 2} ${y + 110})"><rect x="-130" y="-20" width="260" height="36" rx="10" fill="${C.red}" opacity=".1"/>${T(0, 4, L('⏱ vài ngày → khoảng 3 tuần', '⏱ a few days → about 3 weeks'), { size: 14, w: 800, fill: C.red })}</g>
    <g>${cellIcon(0, 0, 1)}<animateMotion class="v-smil" dur="10s" repeatCount="indefinite" path="${path}" keyPoints="0;0.36;0.62;1;1" keyTimes="0;0.15;0.5;0.86;1" calcMode="linear"/></g>
    <g transform="translate(${end - 22} 360)">${['B1', 'B2', 'B3'].map((b, i) => `<g transform="translate(${(i - 1) * 64} 0)"><path d="M-26 -22 L26 -22 L20 22 L-20 22 Z" fill="${i === 1 ? C.teal : C.bg}" stroke="${C.navy}" stroke-width="2"/>${T(0, 6, b, { size: 13, w: 800, fill: i === 1 ? '#fff' : C.navy })}</g>`).join('')}${T(-90, 52, L('Xếp bin → pack dùng cell cùng bin', 'Binning → a pack uses same-bin cells'), { size: 13, w: 700, fill: C.navy })}</g>
    <path d="M ${end - 22} ${y + 40} L ${end - 22} 330" stroke="${C.navy}" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#vArrN)"/>
  `, L('Cell đi nhanh qua các bước làm điện cực, rồi chờ rất lâu ở formation và aging, sau đó được xếp bin', 'The cell moves quickly through electrode steps, then waits a long time in formation and aging, then is binned'));
}

// ---- 8. Pack line flows --------------------------------------------------------
function packLineFlows() {
  const st = [[L('Cấp cell', 'Cell supply'), L('đã grading', 'graded')], [L('Hàn/lắp ráp', 'Weld/assembly'), 'pack'], ['EOL test', ''], [L('Đóng gói', 'Packing'), L('nhãn · SOC', 'label · SOC')]];
  const xs = [40, 230, 420, 610], w = 150;
  return svg(`
    ${T(400, 46, L('Hàng đi tới · thông tin đi lùi', 'Goods go forward · information goes back'), { size: 20, w: 800, fill: C.navy })}
    ${st.map(([a, b], i) => station(xs[i], 190, w, 80, a, b)).join('')}
    <line x1="60" y1="330" x2="740" y2="330" stroke="${C.green}" stroke-width="5" marker-end="url(#vArrG)"/>${T(400, 400, L('Dòng sản phẩm', 'Product flow'), { size: 14, w: 800, fill: C.green })}
    ${[0, 1, 2].map(i => `<g transform="translate(70 312)"><g ${anim('v-trayflow', `translate(${170 + i * 190}px,0px)`, (i * 2).toFixed(1), 'animation-duration:6s')}>${trayIcon(0, 0, 0.9)}</g></g>`).join('')}
    <g transform="translate(70 300)"><g class="v-anim v-trayflow" style="--rest:translate(150px,0px);animation-duration:6s;animation-delay:0s"><rect x="-56" y="-48" width="112" height="22" rx="6" fill="${C.bg}" stroke="${C.line}"/>${T(0, -33, L('Lô C-2611 · Bin B2', 'Lot C-2611 · Bin B2'), { size: 10, w: 700, fill: C.navy })}</g></g>
    <line x1="${xs[3] + 20}" y1="150" x2="${xs[1] + w - 20}" y2="150" stroke="${C.yellow}" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#vArrY)"/>${T(500, 120, L('Dòng thông tin (kanban)', 'Information flow (kanban)'), { size: 14, w: 800, fill: '#7a5a00' })}
    <g transform="translate(${xs[3] + 40} 150)"><g ${anim('v-kanban', 'translate(-200px,0px)', 0.5, 'animation-duration:6s')}><rect x="-30" y="-18" width="60" height="36" rx="5" fill="${C.yellow}"/>${T(0, -2, L('Cần', 'Need'), { size: 10, w: 800, fill: C.navy })}${T(0, 11, '1 khay', { size: 10, w: 800, fill: C.navy })}</g></g>
  `, L('Khay hàng đi từ cấp cell tới đóng gói; thẻ kanban đi ngược từ đóng gói về lắp ráp', 'Trays move from cell supply to packing; the kanban card moves back from packing to assembly'));
}

// ---- 9. Push vs Pull -----------------------------------------------------------
function pushVsPull() {
  const lane = (y, title, col) => `<g><rect x="30" y="${y - 70}" width="740" height="170" rx="14" fill="${col}" opacity=".06"/>${T(50, y - 44, title, { size: 15, w: 800, fill: col, anchor: 'start' })}${station(60, y - 20, 140, 70, L('Lắp ráp', 'Assembly'), '')}${station(590, y - 20, 140, 70, L('Đóng gói', 'Packing'), '')}<rect x="250" y="${y - 30}" width="290" height="96" rx="10" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="6 6"/>${T(395, y + 58, L('khu chờ', 'waiting area'), { size: 11, w: 700, fill: C.muted })}</g>`;
  const pile = [0, 1, 2, 3, 4, 5].map(i => `<g transform="translate(${300 + (i % 3) * 80} ${150 - Math.floor(i / 3) * 26})"><g ${anim('v-pilein', 'translate(0px,0px)', ((i < 3 ? 0.6 : 3.6) + (i % 3) * 0.25).toFixed(2), 'animation-duration:8s')}>${trayIcon(0, 0, 0.9, '#3a2a24')}</g></g>`).join('');
  return svg(`
    ${lane(140, L('ĐẨY theo lô', 'PUSH in batches'), C.red)}
    ${pile}
    <g transform="translate(660 76)"><g class="v-anim v-idle" style="--rest:none;animation-duration:8s">${clockIcon(0, 0, 13)}${T(30, 5, L('ngồi chờ', 'idle'), { size: 12, w: 700, fill: C.red, anchor: 'start' })}</g></g>
    ${T(395, 52, L('Tồn chờ dồn lên thành đống', 'Waiting stock piles up'), { size: 13, w: 700, fill: C.red })}
    ${lane(360, L('KÉO theo tín hiệu', 'PULL on signal'), C.green)}
    <g transform="translate(560 330)"><g ${anim('v-kback', 'translate(-330px,0px)', 0, 'animation-duration:4s')}><rect x="-26" y="-15" width="52" height="30" rx="5" fill="${C.yellow}"/>${T(0, 5, '1 khay', { size: 11, w: 800, fill: C.navy })}</g></g>
    <g transform="translate(230 376)"><g ${anim('v-onego', 'translate(330px,0px)', 0, 'animation-duration:4s')}>${trayIcon(0, 0, 0.9)}</g></g>
    ${T(395, 448, L('Mỗi lần một khay · chảy đều · ít tồn', 'One tray at a time · even flow · little stock'), { size: 13, w: 700, fill: C.green })}
  `, L('Hàng trên: đẩy theo lô làm khay dồn thành đống, đóng gói lúc chờ; hàng dưới: kéo theo thẻ kanban, mỗi lần một khay', 'Top lane: pushing in batches piles trays up and packing waits; bottom lane: pull by kanban card, one tray at a time'));
}

// ---- 10. FIFO shelf ------------------------------------------------------------
function fifoShelf() {
  const trays = [0, 1, 2, 3].map(i => `<g ${anim(i === 2 ? 'v-fifo-x' : 'v-fifo', `translate(${360 - i * 100}px,0px)`, (-i * 2).toFixed(1), 'animation-duration:8s')}>${trayIcon(0, 0, 1)}<rect x="-30" y="-36" width="60" height="18" rx="4" fill="${i === 2 ? C.red : '#fff'}" stroke="${i === 2 ? C.red : C.line}"/>${T(0, -23, i === 2 ? L('quá hạn', 'expired') : L('còn hạn', 'in date'), { size: 10, w: 800, fill: i === 2 ? '#fff' : C.green })}</g>`).join('');
  return svg(`
    ${T(400, 46, L('FIFO: vào trước, ra trước, và còn hạn', 'FIFO: first in, first out, and still in date'), { size: 20, w: 800, fill: C.navy })}
    <g transform="translate(0 0)">
      <line x1="60" y1="250" x2="560" y2="282" stroke="#9aa7b4" stroke-width="10" stroke-linecap="round"/>
      ${[...Array(9)].map((_, i) => `<circle cx="${80 + i * 56}" cy="${251 + i * 3.6}" r="5" fill="#cfd6dc"/>`).join('')}
      <line x1="80" y1="250" x2="80" y2="390" stroke="#9aa7b4" stroke-width="6"/><line x1="540" y1="282" x2="540" y2="390" stroke="#9aa7b4" stroke-width="6"/>
      ${T(90, 200, L('Vào sau', 'In last'), { size: 12, w: 700, fill: C.muted })}${T(540, 200, L('Ra trước', 'Out first'), { size: 12, w: 700, fill: C.navy })}
    </g>
    <g transform="translate(100 236)">${trays}</g>
    ${station(620, 180, 150, 70, L('Cấp vào chuyền', 'Supply to line'), L('khay cũ nhất, còn hạn', 'oldest tray, still in date'), C.green)}
    <g transform="translate(540 320)"><rect x="0" y="0" width="230" height="90" rx="12" fill="${C.red}" opacity=".1" stroke="${C.red}" stroke-width="2"/>${T(165, 34, L('Tách riêng', 'Set aside'), { size: 14, w: 800, fill: C.red })}${T(165, 54, L('báo Line Leader', 'report to Line Leader'), { size: 12, w: 600, fill: C.red })}${T(165, 72, L('đo lại OCV', 're-check OCV'), { size: 12, w: 600, fill: C.red })}</g>
    <g transform="translate(300 432)">${T(0, 0, L('Như tủ lạnh: sữa mua trước uống trước, quá hạn thì để riêng', 'Like your fridge: drink the oldest milk first, set expired cartons aside'), { size: 13, w: 600, fill: C.muted })}</g>
  `, L('Khay cell trượt trên giá FIFO, khay cũ nhất còn hạn được cấp vào chuyền, khay quá hạn bị tách riêng để đo lại OCV', 'Cell trays slide down a FIFO rack; the oldest in-date tray goes to the line, an expired tray is set aside for an OCV re-check'));
}

// ---- 11. Jidoka steps ----------------------------------------------------------
function jidokaSteps() {
  const steps = [['1', 'DỪNG', 1.6], ['2', 'CÁCH LY', 3.0], ['3', 'BÁO', 4.4]];
  return svg(`
    ${T(400, 46, L('Có bất thường: Dừng – Cách ly – Báo', 'Abnormality: Stop – Quarantine – Report'), { size: 20, w: 800, fill: C.navy })}
    <rect x="70" y="300" width="300" height="16" rx="6" fill="#3b4a5c"/>
    ${[0, 1, 2, 3, 4, 5].map(i => cellIcon(110 + i * 34, 278, 0.9)).join('')}
    <g transform="translate(330 278)"><g ${anim('v-cellfall', 'translate(240px,0px)', 0, 'animation-duration:7s')}>${cellIcon(0, 0, 0.9, C.cell)}</g></g>
    <g transform="translate(330 400)"><ellipse rx="40" ry="8" fill="${C.red}" class="v-anim v-warnring" style="--rest:none;opacity:0;animation-duration:7s"/></g>
    <g transform="translate(150 150)"><rect x="-16" y="-10" width="32" height="70" rx="6" fill="#3b4a5c"/><circle r="22" fill="${C.line}"/><circle r="22" fill="${C.red}" class="v-anim v-alarm" style="--rest:none;animation-duration:7s"/>${T(0, 95, 'andon', { size: 12, w: 700, fill: C.muted })}</g>
    <g transform="translate(570 330)"><path d="M-50 -30 L50 -30 L42 50 L-42 50 Z" fill="${C.red}" opacity=".9"/>${T(0, 16, 'CÁCH LY', { size: 14, w: 800, fill: '#fff' })}</g>
    <g transform="translate(700 210)">${personIcon(0, 0, C.navy, 1.3)}${T(0, 52, 'Line Leader', { size: 13, w: 700, fill: C.navy })}<g class="v-anim v-bubble" style="--rest:none;opacity:0;animation-duration:7s"><rect x="-70" y="-110" width="80" height="40" rx="10" fill="${C.yellow}"/>${T(-30, -84, '!', { size: 22, w: 800, fill: C.navy })}</g></g>
    ${steps.map(([n, t, d], i) => `<g transform="translate(${250 + i * 150} 110)"><g ${anim('v-stepin', 'scale(1)', d, 'transform-box:fill-box;transform-origin:center;animation-duration:7s')}><rect x="-62" y="-26" width="124" height="52" rx="14" fill="${i === 0 ? C.red : i === 1 ? C.navy : C.yellow}"/>${T(-34, 7, n, { size: 20, w: 800, fill: i === 2 ? C.navy : '#fff' })}${T(10, 7, t, { size: 15, w: 800, fill: i === 2 ? C.navy : '#fff' })}</g></g>`).join('')}
    ${T(400, 440, L('Không cấp tiếp · không bỏ vào thùng phế phẩm thường', 'Do not supply · not in the normal scrap bin'), { size: 13, w: 700, fill: C.red })}
  `, L('Một cell rơi khỏi khay; đèn andon đỏ sáng; cell được đưa vào thùng cách ly; Line Leader được báo', 'A cell falls from the tray; the red andon light comes on; the cell goes into the quarantine bin; the Line Leader is told'));
}

// ---- 12. Improve & measure -----------------------------------------------------
function improveMeasure() {
  const bar = (y, label, val, col, d) => `<g>${T(150, y + 22, label, { size: 14, w: 700, fill: C.navy, anchor: 'end' })}<rect x="170" y="${y}" width="420" height="34" rx="8" fill="${C.bg}"/><rect x="170" y="${y}" width="${420 * val / 50}" height="34" rx="8" fill="${col}" ${anim('v-growx', 'scaleX(1)', d, 'transform-box:fill-box;transform-origin:0 50%')}/>${T(170 + 420 * val / 50 - 12, y + 23, `${val}/50`, { size: 15, w: 800, fill: '#fff', anchor: 'end' })}</g>`;
  return svg(`
    ${T(400, 46, L('Thử một thay đổi nhỏ · đo bằng số', 'Try a small change · measure with numbers'), { size: 20, w: 800, fill: C.navy })}
    ${T(380, 96, L('Pack sẵn sàng giao đúng hạn (chỉ số chính)', 'Packs ready to ship on time (primary measure)'), { size: 14, w: 700, fill: C.muted })}
    ${bar(120, L('Trước · gom lô', 'Before · batching'), 40, C.red, 0.3)}
    ${bar(180, L('Sau · theo tín hiệu', 'After · on signal'), 50, C.green, 1.2)}
    <g transform="translate(380 270)"><rect x="-210" y="-22" width="420" height="40" rx="10" fill="${C.yellow}" opacity=".18"/>${T(0, 4, L('Chỉ đổi 1 điều: quy tắc bàn giao · giữ nguyên EOL, nhãn, SOC', 'Change 1 thing only: the hand-off rule · keep EOL, label, SOC'), { size: 13, w: 700, fill: '#7a5a00' })}</g>
    <g transform="translate(690 190)"><g class="v-rot"><circle r="70" fill="none" stroke="${C.line}" stroke-width="16"/>${['P', 'D', 'C', 'A'].map((l, i) => { const a = -Math.PI / 2 + i * Math.PI / 2; return `<g transform="translate(${70 * Math.cos(a)} ${70 * Math.sin(a)})"><circle r="20" fill="${[C.navy, C.teal, C.green, C.yellow][i]}"/>${T(0, 6, l, { size: 15, w: 800, fill: '#fff' })}</g>`; }).join('')}</g>${T(0, 6, 'PDCA', { size: 16, w: 800, fill: C.navy })}</g>
    <g transform="translate(400 350)">${T(0, 0, L('Lập kế hoạch → Làm → Kiểm tra → Điều chỉnh → lặp lại', 'Plan → Do → Check → Act → repeat'), { size: 13, w: 600, fill: C.muted })}${T(0, 26, L('Số liệu lấy từ Phần 2 · Mô phỏng (V1 và V2)', 'Figures from Part 2 · Simulation (V1 and V2)'), { size: 12, w: 500, fill: C.muted })}</g>
  `, L('Biểu đồ trước và sau: 40 trên 50 pack đúng hạn khi gom lô, 50 trên 50 khi cấp theo tín hiệu; vòng PDCA', 'Before and after chart: 40 of 50 packs on time with batching, 50 of 50 with supply on signal; PDCA loop'));
}

// ---- 13. Recap tiles -----------------------------------------------------------
function recapTiles() {
  const tiles = [['🎯', L('Khách hàng', 'Customer'), L('quyết định giá trị', 'defines value'), C.navy], ['🟢🟡🔴', L('3 rổ', '3 bins'), 'VA · NNVA · NVA', C.teal], ['🔁', L('5 nguyên lý', '5 principles'), 'Value → … → Perfection', C.navy], ['🟨', L('Kéo theo tín hiệu', 'Pull on signal'), L('FIFO còn hạn', 'FIFO, in date'), C.green], ['✋', L('Bất thường', 'Abnormality'), L('Dừng – Cách ly – Báo', 'Stop – Quarantine – Report'), C.red]];
  return svg(`
    ${T(400, 50, L('5 điều mang xuống chuyền', '5 things to take to the line'), { size: 20, w: 800, fill: C.navy })}
    ${tiles.map(([ic, t, d, col], i) => { const x = 40 + (i % 3) * 245 + (i >= 3 ? 122 : 0), y = 90 + Math.floor(i / 3) * 170; return `<g ${anim('v-pop', 'scale(1)', (0.2 + i * 0.3).toFixed(1), 'transform-box:fill-box;transform-origin:center')}><rect x="${x}" y="${y}" width="230" height="150" rx="16" fill="#fff" stroke="${col}" stroke-width="3"/><text x="${x + 115}" y="${y + 52}" font-size="30" text-anchor="middle">${ic}</text>${T(x + 115, y + 92, t, { size: 17, w: 800, fill: col })}${T(x + 115, y + 118, d, { size: 13, w: 600, fill: C.muted })}</g>`; }).join('')}
  `, L('Năm ô tổng kết: khách hàng quyết định giá trị, 3 rổ, 5 nguyên lý, kéo theo tín hiệu, bất thường thì dừng cách ly báo', 'Five recap tiles: the customer defines value, 3 bins, 5 principles, pull on signal, stop–quarantine–report on abnormality'));
}

export const VISUALS = {
  'lean-filter': leanFilter, 'battery-cost': batteryCost, 'roadmap': roadmap, 'three-bins': threeBins, 'nnva-gate': nnvaGate,
  'principles-loop': principlesLoop, 'cell-journey': cellJourney, 'pack-line-flows': packLineFlows, 'push-vs-pull': pushVsPull,
  'fifo-shelf': fifoShelf, 'jidoka-steps': jidokaSteps, 'improve-measure': improveMeasure, 'recap-tiles': recapTiles,
};

/** Mount a visual into host. Returns { replay(), setPrinciple(id, question) }. */
export function mountVisual(host, id, { reduced = false } = {}) {
  const make = VISUALS[id];
  const draw = () => {
    host.innerHTML = make ? make() : '';
    const el = host.querySelector('svg');
    if (!el) return;
    if (reduced) { el.classList.add('v-reduced'); el.querySelectorAll('.v-smil').forEach(a => a.remove()); }
  };
  draw();
  return {
    replay: draw,
    setPrinciple(pid, q) {
      host.querySelectorAll('.pl-node').forEach(n => n.classList.toggle('on', n.dataset.node === pid));
      const t = host.querySelector('#pl-q'); if (t) t.textContent = q || '';
    },
  };
}
