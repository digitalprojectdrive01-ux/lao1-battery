// LA-01 battery edition — 3D pack line (three.js r170, vendored). Captain Volty lives in the 2D guide, not in the 3D scene.
// The scene only *shows* state; all numbers come from sim.js.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { L } from './i18n.js';

const C = {
  floor: 0xe9eef2, grid: 0xd3dbe2, walk: 0xf2b200, navy: 0x1e3656, teal: 0x13a89e, tealLight: 0x2ec4b6,
  green: 0x1f8a5b, red: 0xd4442f, yellow: 0xf2b200, steel: 0x9aa7b4, dark: 0x2b3440, white: 0xffffff,
  carton: 0xc89b62, tray: 0x3b4a5c, pack: 0x22303f, cell: 0x2f80c8, glow: 0x7fe0d6,
};

// English station labels (Vietnamese labels already carry the English name as a subtitle)
const STATION_EN = { cell: ['Graded cell supply', 'same-bin trays'], assy: ['Welding & assembly', 'pack'], eol: ['EOL test', 'insulation · voltage · BMS'], pack: ['Packing', 'label · SOC · DG'] };

export const STATION_X = { cell: -7.5, assy: -2.5, eol: 2.5, pack: 7.5 };
const BUF_UP = { x: 0, z: 2.6 };    // finished & passed EOL, not yet handed over
const BUF_WIP = { x: 5.0, z: 2.6 }; // handed over, waiting for packing
const OUT = { x: 10.6, z: 0 };      // packed cartons (pallet)

// ---------------------------------------------------------------------------
function textSprite(lines, { w = 512, h = 160, bg = 'rgba(255,255,255,0.94)', fg = '#1E3656', sub = '#5b6b7c', border = '#1E3656', scale = 2.6 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const r = 26;
  g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 6;
  g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, r); g.fill(); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = '"Segoe UI", "Inter", "Noto Sans", Arial, sans-serif';
  if (lines.length === 1) { g.fillStyle = fg; g.font = `700 ${Math.round(h * 0.36)}px ${font}`; g.fillText(lines[0], w / 2, h / 2 + 2); }
  else {
    g.fillStyle = fg; g.font = `700 ${Math.round(h * 0.3)}px ${font}`; g.fillText(lines[0], w / 2, h * 0.38);
    g.fillStyle = sub; g.font = `500 ${Math.round(h * 0.2)}px ${font}`; g.fillText(lines[1], w / 2, h * 0.72);
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(scale, scale * h / w, 1);
  sp.userData.redraw = (newLines, opts = {}) => {
    const s2 = textSprite(newLines, { w, h, bg, fg, sub, border, scale, ...opts });
    sp.material.map.dispose(); sp.material.map = s2.material.map; sp.material.needsUpdate = true;
  };
  return sp;
}

const box = (w, h, d, color, opts = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...opts }));
  m.castShadow = true; m.receiveShadow = true; return m;
};
const cyl = (r, h, color, opts = {}, seg = 20) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.15, ...opts }));
  m.castShadow = true; return m;
};

// ---------------------------------------------------------------------------
function makeTray(n = 10, color = C.pack) {
  const g = new THREE.Group();
  const base = box(1.3, 0.08, 0.62, C.tray); base.position.y = 0.04; g.add(base);
  const pm = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
  for (let k = 0; k < n; k++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), pm);
    p.position.set(-0.5 + (k % 5) * 0.25, 0.16, k < 5 ? -0.14 : 0.14); p.castShadow = true; g.add(p);
  }
  return g;
}

function makeCarton() {
  const g = new THREE.Group();
  const b = box(0.9, 0.6, 0.7, C.carton, { roughness: 0.9 }); b.position.y = 0.3; g.add(b);
  const tape = box(0.92, 0.04, 0.12, 0xe9d7b5); tape.position.y = 0.61; g.add(tape);
  // generic hazard tag (not a replica of a regulated label)
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  tag.position.set(0.2, 0.32, 0.351); g.add(tag);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.1), new THREE.MeshBasicMaterial({ color: 0x222222 }));
  stripe.position.set(0.2, 0.41, 0.352); g.add(stripe);
  return g;
}

// ---------------------------------------------------------------------------
export function createScene(container, { reducedMotion = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f7f9);
  scene.fog = new THREE.Fog(0xf4f7f9, 30, 60);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(1.5, 14, 20.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.target.set(1.2, 0.4, 0.8);
  controls.minDistance = 6; controls.maxDistance = 32; controls.maxPolarAngle = Math.PI * 0.46;
  controls.enablePan = true; controls.screenSpacePanning = false;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c6d2, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-8, 16, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 });
  scene.add(sun);

  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshStandardMaterial({ color: C.floor, roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(40, 40, C.grid, C.grid); grid.position.y = 0.003; scene.add(grid);
  // walkway lines
  for (const z of [4.6, -2.6]) { const l = box(26, 0.01, 0.12, C.walk, { roughness: 1 }); l.position.set(1.5, 0.006, z); l.castShadow = false; scene.add(l); }
  // buffer zones (floor marking)
  const zoneMat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 });
  const zUp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), zoneMat(C.yellow)); zUp.rotation.x = -Math.PI / 2; zUp.position.set(BUF_UP.x, 0.008, BUF_UP.z); scene.add(zUp);
  const zWip = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), zoneMat(C.red)); zWip.rotation.x = -Math.PI / 2; zWip.position.set(BUF_WIP.x, 0.008, BUF_WIP.z); scene.add(zWip);
  const zoneBorder = (x, z, color) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 0.001, 2.2)), new THREE.LineBasicMaterial({ color })); e.position.set(x, 0.01, z); scene.add(e); };
  zoneBorder(BUF_UP.x, BUF_UP.z, C.yellow); zoneBorder(BUF_WIP.x, BUF_WIP.z, C.red);
  const lblUp = textSprite(L(['Chờ bàn giao', 'đã đạt EOL'], ['Awaiting hand-off', 'passed EOL']), { scale: 2.2, border: '#F2B200' }); lblUp.position.set(BUF_UP.x, 0.35, BUF_UP.z + 1.5); scene.add(lblUp);
  const lblWip = textSprite(L(['Chờ đóng gói', 'WIP trước đóng gói'], ['Waiting to pack', 'WIP before packing']), { scale: 2.2, border: '#D4442F' }); lblWip.position.set(BUF_WIP.x, 0.35, BUF_WIP.z + 1.5); scene.add(lblWip);

  // conveyor
  const conv = new THREE.Group();
  const belt = box(19, 0.12, 1.2, C.dark, { roughness: 0.8 }); belt.position.y = 0.86; conv.add(belt);
  for (const z of [-0.65, 0.65]) { const rail = box(19, 0.18, 0.08, C.steel, { metalness: 0.5 }); rail.position.set(0, 0.9, z); conv.add(rail); }
  for (let x = -9; x <= 9; x += 2.25) for (const z of [-0.55, 0.55]) { const leg = box(0.1, 0.8, 0.1, C.steel, { metalness: 0.5 }); leg.position.set(x, 0.4, z); conv.add(leg); }
  conv.position.x = 0; scene.add(conv);
  // product-flow chevrons
  const chevrons = new THREE.Group();
  const chevShape = new THREE.Shape(); chevShape.moveTo(-0.15, 0.25); chevShape.lineTo(0.15, 0); chevShape.lineTo(-0.15, -0.25); chevShape.lineTo(-0.05, -0.25); chevShape.lineTo(0.25, 0); chevShape.lineTo(-0.05, 0.25); chevShape.closePath();
  const chevMat = new THREE.MeshBasicMaterial({ color: C.green, transparent: true, opacity: 0.9 });
  for (let k = 0; k < 14; k++) { const ch = new THREE.Mesh(new THREE.ShapeGeometry(chevShape), chevMat); ch.rotation.x = -Math.PI / 2; ch.position.set(-9 + k * 1.35, 0.93, 0); chevrons.add(ch); }
  scene.add(chevrons);

  // stations
  const stations = {};
  let socLbl = null;
  const stationLabels = {};
  function addStation(id, build, title, sub) {
    const g = new THREE.Group(); g.position.x = STATION_X[id]; build(g); scene.add(g);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.95, 48), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.015; g.add(ring);
    g.userData.ring = ring;
    const lines = () => L([title, sub], STATION_EN[id]);
    const lbl = textSprite(lines(), { scale: 3.1 }); lbl.position.set(0, 3.5, -0.6); g.add(lbl);
    lbl.userData.lines = lines;
    stations[id] = g; stationLabels[id] = lbl;
  }
  addStation('cell', (g) => {
    const rack = box(2.2, 1.6, 1.0, C.steel, { metalness: 0.4 }); rack.position.set(0, 0.8, -1.4); g.add(rack);
    const cm = new THREE.MeshStandardMaterial({ color: C.cell, roughness: 0.35 });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 12), cm);
      c.position.set(-0.85 + k * 0.24, 0.55 + r * 0.45, -0.9); g.add(c);
    }
    const tag = textSprite(['BIN B2', L('Lô C-2611', 'Lot C-2611')], { scale: 1.3, border: '#13A89E' }); tag.position.set(0, 2.05, -0.85); g.add(tag);
    g.userData.tag = tag;
    const tbl = box(1.6, 0.8, 1.0, C.steel, { metalness: 0.4 }); tbl.position.set(0, 0.4, 1.4); g.add(tbl);
  }, 'Cấp cell đã grading', 'Graded cell supply');
  addStation('assy', (g) => {
    const frame = new THREE.Group();
    for (const x of [-1.2, 1.2]) for (const z of [-0.9, 0.9]) { const p = box(0.1, 2.4, 0.1, C.steel, { metalness: 0.5 }); p.position.set(x, 1.2, z); frame.add(p); }
    const top = box(2.5, 0.1, 1.9, C.steel, { metalness: 0.5 }); top.position.y = 2.4; frame.add(top);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 1.8), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.12 }));
    glass.position.y = 1.65; frame.add(glass);
    g.add(frame);
    const head = box(0.3, 0.5, 0.3, C.navy); head.position.set(0, 1.9, 0); g.add(head);
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0x66ffcc, transparent: true, opacity: 0 }));
    laser.position.set(0, 1.35, 0); g.add(laser); g.userData.head = head; g.userData.laser = laser;
  }, 'Hàn/lắp ráp pack', 'Welding & assembly');
  addStation('eol', (g) => {
    const cab = box(1.6, 2.2, 1.0, 0xdfe6ec); cab.position.set(0, 1.1, -1.4); g.add(cab);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ color: 0x0d2233 })); scr.position.set(0, 1.6, -0.89); g.add(scr);
    const wave = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.08), new THREE.MeshBasicMaterial({ color: 0x40e0a0 })); wave.position.set(0, 1.6, -0.885); g.add(wave);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshStandardMaterial({ color: C.green, emissive: C.green, emissiveIntensity: 0.6 }));
    lamp.position.set(0, 2.4, -1.4); g.add(lamp); g.userData.lamp = lamp; g.userData.wave = wave;
    const probe = box(0.8, 0.3, 0.5, C.navy); probe.position.set(0, 1.5, 0); g.add(probe);
  }, 'EOL test', 'End-of-line test');
  addStation('pack', (g) => {
    const tbl = box(2.2, 0.8, 1.2, C.steel, { metalness: 0.4 }); tbl.position.set(0, 0.4, -1.5); g.add(tbl);
    const c = makeCarton(); c.position.set(-0.4, 0.8, -1.5); g.add(c);
    const printer = box(0.5, 0.4, 0.4, 0xdfe6ec); printer.position.set(0.7, 1.0, -1.5); g.add(printer);
    const soc = textSprite(['SOC ✓', L('nhãn ✓', 'label ✓')], { scale: 1.1, border: '#1F8A5B' }); soc.position.set(0.7, 1.7, -1.3); g.add(soc); socLbl = soc;
  }, 'Đóng gói', 'Packing · DG');
  // pallet for packed cartons
  const pallet = box(2.0, 0.15, 1.6, 0xa77b4f, { roughness: 1 }); pallet.position.set(OUT.x, 0.075, OUT.z); scene.add(pallet);
  const lblOut = textSprite([L('Sẵn sàng giao', 'Ready to ship'), L('0 / 50 pack', '0 / 50 packs')], { scale: 2.4, border: '#1F8A5B', fg: '#1F8A5B' }); lblOut.position.set(OUT.x, 3.1, OUT.z); scene.add(lblOut);

  // quarantine bin (hidden until needed)
  const qbin = new THREE.Group();
  const qb = box(0.9, 0.7, 0.7, C.red, { roughness: 0.6 }); qb.position.y = 0.35; qbin.add(qb);
  const qlbl = textSprite(L(['CÁCH LY', 'Quarantine'], ['QUARANTINE', 'do not use']), { scale: 1.5, border: '#D4442F', fg: '#D4442F' }); qlbl.position.y = 1.25; qbin.add(qlbl);
  qbin.position.set(STATION_X.cell - 1.9, 0, 2.3); qbin.visible = false; scene.add(qbin);
  const dropCellMesh = cyl(0.09, 0.33, C.cell); dropCellMesh.visible = false; scene.add(dropCellMesh);
  const warnRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 32), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0 }));
  warnRing.rotation.x = -Math.PI / 2; warnRing.position.set(STATION_X.cell + 0.9, 0.02, 2.0); scene.add(warnRing);

  // info flow (kanban arc from packing back to assembly)
  const arcCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(STATION_X.pack, 2.6, 0.9), new THREE.Vector3(2.5, 5.2, 1.6), new THREE.Vector3(STATION_X.assy, 2.6, 0.9));
  const arcGeo = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(60));
  const arc = new THREE.Line(arcGeo, new THREE.LineDashedMaterial({ color: C.yellow, dashSize: 0.3, gapSize: 0.2, linewidth: 2 }));
  arc.computeLineDistances(); arc.visible = false; scene.add(arc);
  const kanban = new THREE.Group();
  const kcard = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.04), new THREE.MeshStandardMaterial({ color: C.yellow, emissive: C.yellow, emissiveIntensity: 0.25 }));
  kanban.add(kcard);
  const klbl = textSprite(['Kanban', L('1 khay · 10 pack', '1 tray · 10 packs')], { scale: 1.4, border: '#F2B200' }); klbl.position.y = 0.6; kanban.add(klbl);
  kanban.visible = false; scene.add(kanban);
  const lblInfo = textSprite(L(['Dòng thông tin', 'Đóng gói → Lắp ráp'], ['Information flow', 'Packing → Assembly']), { scale: 2.2, border: '#F2B200' }); lblInfo.position.set(2.5, 5.6, 1.6); lblInfo.visible = false; scene.add(lblInfo);
  const lblProd = textSprite(L(['Dòng sản phẩm', 'Cấp cell → Đóng gói'], ['Product flow', 'Cell supply → Packing']), { scale: 2.2, border: '#1F8A5B', fg: '#1F8A5B' }); lblProd.position.set(-5, 1.6, 1.6); lblProd.visible = false; scene.add(lblProd);

  // clock
  const clock = textSprite(['09:00'], { w: 320, h: 130, scale: 1.8, border: '#1E3656' }); clock.position.set(STATION_X.pack, 4.9, -0.6); scene.add(clock);


  // pack zoom model (Bài 1)
  const bigPack = new THREE.Group();
  {
    const shell = box(1.6, 0.9, 1.0, C.pack, { roughness: 0.4 }); shell.position.y = 0.45; bigPack.add(shell);
    const latch = box(0.5, 0.18, 0.2, C.red); latch.position.set(0, 0.6, 0.55); bigPack.add(latch);
    const rail = box(1.4, 0.12, 0.7, 0x111820); rail.position.y = 0.96; bigPack.add(rail);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff })); lbl.position.set(-0.2, 0.42, 0.505); bigPack.add(lbl);
    const pins = [
      [-0.55, 1.05, 0.0], [0.0, 0.2, 0.52], [0.5, 1.05, 0.0], [-0.2, 0.42, 0.53], [0.7, 0.45, 0.52], [0.0, 1.35, 0.0],
    ];
    bigPack.userData.pins = pins.map((p, i) => {
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: C.teal, emissive: C.teal, emissiveIntensity: 0.4 }));
      pin.position.set(...p); pin.userData.cond = i; bigPack.add(pin); return pin;
    });
  }
  bigPack.position.set(STATION_X.pack, 1.0, 2.6); bigPack.scale.setScalar(1.6); bigPack.visible = false; scene.add(bigPack);

  // dynamic groups
  const upStack = new THREE.Group(); upStack.position.set(BUF_UP.x, 0, BUF_UP.z); scene.add(upStack);
  const wipStack = new THREE.Group(); wipStack.position.set(BUF_WIP.x, 0, BUF_WIP.z); scene.add(wipStack);
  const outStack = new THREE.Group(); outStack.position.set(OUT.x, 0.15, OUT.z); scene.add(outStack);
  const movers = new THREE.Group(); scene.add(movers);

  function fillTrays(group, packs, color) {
    while (group.children.length) group.remove(group.children[0]);
    const trays = Math.ceil(packs / 10);
    for (let t = 0; t < trays; t++) {
      const n = Math.min(10, packs - t * 10);
      const tr = makeTray(n, color);
      const col = t % 3, layer = Math.floor(t / 3);
      tr.position.set(-1.0 + col * 1.0 * 1.0, layer * 0.3, 0);
      tr.position.x = -0.95 + col * 0.95; tr.position.z = (col % 2) * 0.05;
      tr.scale.setScalar(0.7);
      group.add(tr);
    }
  }
  function fillCartons(packs) {
    while (outStack.children.length) outStack.remove(outStack.children[0]);
    const cartons = Math.ceil(packs / 10);
    for (let k = 0; k < cartons; k++) {
      const c = makeCarton(); c.scale.setScalar(0.95);
      c.position.set(-0.45 + (k % 2) * 0.9, Math.floor(k / 2) * 0.58, (Math.floor(k / 2) % 2) * 0.05);
      outStack.add(c);
    }
  }

  // ---------------- tween engine ----------------
  const tweens = [];
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function tween(dur, fn, done) {
    if (reducedMotion) { fn(1); done?.(); return; }
    tweens.push({ t0: performance.now(), dur, fn, done });
  }
  function moveTray(fromX, fromZ, toX, toZ, n = 10, color = C.pack, done) {
    const tr = makeTray(n, color); tr.scale.setScalar(0.7); movers.add(tr);
    tween(900, (k) => { const e = ease(k); tr.position.set(fromX + (toX - fromX) * e, 0.95 + Math.sin(e * Math.PI) * 0.8, fromZ + (toZ - fromZ) * e); },
      () => { movers.remove(tr); done?.(); });
  }

  // ---------------- camera presets ----------------
  const PRESETS = {
    overview: { pos: [1.5, 14, 20.5], target: [1.2, 0.4, 0.8] },
    packZoom: { pos: [STATION_X.pack + 2.2, 6.4, 12.5], target: [STATION_X.pack - 0.4, 1.3, 2.6] },
    stream: { pos: [0.5, 13, 19.5], target: [0.8, 0.8, 0.8] },
    sim: { pos: [2.2, 13.5, 19.5], target: [1.8, 0.4, 1.4] },
    cellDrop: { pos: [STATION_X.cell + 2.5, 5, 9], target: [STATION_X.cell, 0.6, 2] },
  };
  let camAnim = null;
  const PRESET_OF = { tags: 'overview', principles: 'overview', jidoka: 'cellDrop', deadline: 'overview', packZoom: 'packZoom', stream: 'stream', simV1: 'sim', simV2: 'sim', compare: 'overview', eval: 'overview', celebrate: 'overview' };
  function flyTo(name) {
    const p = PRESETS[name] || PRESETS.overview;
    const fromPos = camera.position.clone(), fromT = controls.target.clone();
    const toT = new THREE.Vector3(...p.target);
    const toPos = new THREE.Vector3(...p.pos);
    if (camera.aspect < 1.2) toPos.sub(toT).multiplyScalar(camera.aspect < 0.9 ? 1.45 : 1.2).add(toT); // portrait / narrow: pull back
    if (reducedMotion) { camera.position.copy(toPos); controls.target.copy(toT); return; }
    camAnim = { t0: performance.now(), dur: 1200, fromPos, fromT, toPos, toT };
  }

  // ---------------- picking ----------------
  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let pickCb = null;
  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (!pickCb || !bigPack.visible) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(bigPack.userData.pins, false)[0];
    if (hit) pickCb(hit.object.userData.cond);
  });

  // ---------------- state ----------------
  const st = { mode: 'overview', showProduct: true, showInfo: false, highlight: null, eventOn: false, laserUntil: 0 };

  function setState({ upstream = 0, wip = 0, done = 0, demand = 50, clockLabel, signal } = {}) {
    fillTrays(upStack, upstream, C.pack);
    fillTrays(wipStack, wip, 0x3a2a24);
    fillCartons(done);
    last = { upstream, wip, done, demand, clockLabel, signal };
    lblOut.userData.redraw([L('Sẵn sàng giao', 'Ready to ship'), L(`${done} / ${demand} pack`, `${done} / ${demand} packs`)]);
    lblUp.userData.redraw([L('Chờ bàn giao', 'Awaiting hand-off'), L(`${upstream} pack đã đạt EOL`, `${upstream} packs passed EOL`)]);
    lblWip.userData.redraw([L('Chờ đóng gói', 'Waiting to pack'), L(`${wip} pack`, `${wip} packs`)]);
    if (clockLabel) clock.userData.redraw([clockLabel]);
    if (signal !== undefined) klbl.userData.redraw(['Kanban', signal ? L(`1 khay · ${signal} pack`, `1 tray · ${signal} packs`) : L('không có tín hiệu', 'no signal')]);
  }

  // re-label every text sprite after a language switch
  let last = null;
  function setLang() {
    for (const lbl of Object.values(stationLabels)) lbl.userData.redraw(lbl.userData.lines());
    stations.cell.userData.tag.userData.redraw(['BIN B2', L('Lô C-2611', 'Lot C-2611')]);
    qlbl.userData.redraw(L(['CÁCH LY', 'Quarantine'], ['QUARANTINE', 'do not use']));
    lblInfo.userData.redraw(L(['Dòng thông tin', 'Đóng gói → Lắp ráp'], ['Information flow', 'Packing → Assembly']));
    lblProd.userData.redraw(L(['Dòng sản phẩm', 'Cấp cell → Đóng gói'], ['Product flow', 'Cell supply → Packing']));
    socLbl?.userData.redraw(['SOC ✓', L('nhãn ✓', 'label ✓')]);
    if (last) setState(last);
    else { lblUp.userData.redraw(L(['Chờ bàn giao', 'đã đạt EOL'], ['Awaiting hand-off', 'passed EOL'])); lblWip.userData.redraw(L(['Chờ đóng gói', 'WIP trước đóng gói'], ['Waiting to pack', 'WIP before packing'])); }
  }

  function highlight(id) {
    for (const [k, g] of Object.entries(stations)) g.userData.ring.material.opacity = (k === id ? 0.85 : 0);
    st.highlight = id;
  }

  function setMode(mode) {
    st.mode = mode;
    bigPack.visible = mode === 'packZoom';
    arc.visible = lblInfo.visible = st.showInfo;
    lblProd.visible = mode === 'stream';
    flyTo(PRESET_OF[mode] || 'overview');
  }

  function showFlows({ product = true, info = false } = {}) {
    st.showProduct = product; st.showInfo = info;
    chevrons.visible = product; arc.visible = info; lblInfo.visible = info;
  }

  function sendKanban(done) {
    kanban.visible = true; arc.visible = true;
    tween(1300, (k) => { const p = arcCurve.getPoint(ease(k)); kanban.position.copy(p); kanban.rotation.y = k * Math.PI * 2; },
      () => { kanban.visible = false; arc.visible = st.showInfo; done?.(); });
  }

  /** Animate one interval: assembled trays to the upstream buffer, handed trays into WIP, packed into cartons. */
  function playInterval({ assembled = 0, handed = 0, packed = 0, kanban: k = false }, done) {
    const jobs = [];
    st.laserUntil = performance.now() + 1500;
    stations.eol.userData.lamp.material.emissiveIntensity = 1.2;
    const trays = (n) => Math.max(0, Math.ceil(n / 10));
    const run = () => {
      let pending = 0; const fin = () => { if (--pending <= 0) done?.(); };
      for (let t = 0; t < Math.min(3, trays(assembled)); t++) { pending++; setTimeout(() => moveTray(STATION_X.assy, 0, BUF_UP.x, BUF_UP.z, 10, C.pack, fin), t * 180); }
      for (let t = 0; t < Math.min(3, trays(handed)); t++) { pending++; setTimeout(() => moveTray(BUF_UP.x, BUF_UP.z, BUF_WIP.x, BUF_WIP.z, 10, 0x3a2a24, fin), 450 + t * 180); }
      if (packed > 0) { pending++; setTimeout(() => moveTray(BUF_WIP.x, BUF_WIP.z, OUT.x, OUT.z, Math.min(10, packed), C.carton, fin), 1100); }
      if (pending === 0) { pending = 1; setTimeout(fin, 500); }
    };
    if (k) sendKanban(run); else run();
    void jobs;
  }

  function dropCell() {
    st.eventOn = true; dropCellMesh.visible = true;
    const x0 = STATION_X.cell + 0.3, z0 = 1.4;
    flyTo('cellDrop');
    tween(800, (k) => { dropCellMesh.position.set(x0 + 0.6 * k, 1.0 - 0.9 * k * k, z0 + 0.6 * k); dropCellMesh.rotation.z = k * 2.4; },
      () => { warnRing.material.opacity = 0.9; });
  }
  function quarantineCell(done) {
    qbin.visible = true;
    const from = dropCellMesh.position.clone(), to = new THREE.Vector3(qbin.position.x, 0.8, qbin.position.z);
    tween(900, (k) => { dropCellMesh.position.lerpVectors(from, to, ease(k)); dropCellMesh.position.y += Math.sin(k * Math.PI) * 0.6; },
      () => { dropCellMesh.visible = false; warnRing.material.opacity = 0; st.eventOn = false; flyTo('sim'); done?.(); });
  }
  function resetEvent() { st.eventOn = false; dropCellMesh.visible = false; warnRing.material.opacity = 0; qbin.visible = false; }

  // VA / NNVA / NVA tags above stations (theory part)
  const tagGroup = new THREE.Group(); scene.add(tagGroup);
  const TAG_STYLE = { va: { border: '#1F8A5B', fg: '#1F8A5B' }, nnva: { border: '#F2B200', fg: '#7a5a00' }, nva: { border: '#D4442F', fg: '#D4442F' } };
  function setTags(tags) {
    while (tagGroup.children.length) { const c = tagGroup.children[0]; c.material?.map?.dispose(); tagGroup.remove(c); }
    clock.visible = !tags;
    if (!tags) return;
    for (const [id, t] of Object.entries(tags)) {
      const sty = TAG_STYLE[t.kind] || TAG_STYLE.va;
      const sp = textSprite([t.text], { w: 512, h: 120, scale: 2.4, ...sty, bg: 'rgba(255,255,255,0.97)' });
      if (id === 'wip') sp.position.set(BUF_WIP.x, 1.6, BUF_WIP.z);
      else sp.position.set(STATION_X[id], 4.5, -0.6);
      tagGroup.add(sp);
    }
  }

  function cheer() { st.cheerUntil = performance.now() + 2500; }

  // ---------------- loop ----------------
  let raf = 0, running = true, active = true;
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const wasPortrait = camera.aspect < 1.2; camera.fov = w / h < 1 ? 50 : 38; camera.updateProjectionMatrix();
    if (wasPortrait !== (w / h < 1.2)) flyTo(PRESET_OF[st.mode] || 'overview');
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!running || !active) return;
    for (let k = tweens.length - 1; k >= 0; k--) {
      const tw = tweens[k]; const p = Math.min(1, (t - tw.t0) / tw.dur); tw.fn(p);
      if (p >= 1) { tweens.splice(k, 1); tw.done?.(); }
    }
    if (camAnim) {
      const p = Math.min(1, (t - camAnim.t0) / camAnim.dur), e = ease(p);
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e); controls.target.lerpVectors(camAnim.fromT, camAnim.toT, e);
      if (p >= 1) camAnim = null;
    }
    const s = t / 1000;
    if (!reducedMotion) {
      if (st.showProduct) chevrons.children.forEach((c, i) => { c.material.opacity = 0.35 + 0.6 * Math.max(0, Math.sin(s * 4 - i * 0.6)); });
      arc.material.dashOffset = -s * 0.8;
      bigPack.rotation.y = bigPack.visible ? Math.sin(s * 0.5) * 0.35 : 0;
      for (const pin of bigPack.userData.pins) pin.scale.setScalar(1 + 0.15 * Math.sin(s * 4 + pin.userData.cond));
      for (const g of Object.values(stations)) if (g.userData.ring.material.opacity > 0) g.userData.ring.rotation.z = s * 0.5;
      const lasing = t < st.laserUntil;
      stations.assy.userData.laser.material.opacity = lasing ? 0.6 + 0.4 * Math.sin(s * 40) : 0;
      stations.assy.userData.head.position.x = lasing ? Math.sin(s * 6) * 0.4 : 0;
      stations.eol.userData.wave.scale.x = 0.6 + 0.4 * Math.abs(Math.sin(s * 3));
      if (!lasing) stations.eol.userData.lamp.material.emissiveIntensity = 0.5;
      if (st.eventOn) warnRing.scale.setScalar(1 + 0.25 * Math.sin(s * 8));
    }
    controls.update();
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);
  const vis = () => { running = !document.hidden; };
  document.addEventListener('visibilitychange', vis);

  return {
    setMode, setState, highlight, setTags, setLang, showFlows, playInterval, sendKanban, dropCell, quarantineCell, resetEvent, cheer, flyTo,
    onPick(cb) { pickCb = cb; },
    setActive(v) { active = v; if (v) resize(); },
    setReducedMotion(v) { reducedMotion = v; },
    resetView() { setMode(st.mode); },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', vis); renderer.dispose(); renderer.domElement.remove(); },
  };
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}
