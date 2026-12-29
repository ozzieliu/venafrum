/* ======================================================================
   ART3D: low-poly three.js diorama of the farm (Venafrum v0.2+).
   Loaded by index.html as a classic script, so it also works from file://.
   three.js comes through the import map (dynamic import).

   Contract with the game (index.html):
     - reads the emoji grid #field that renderField() draws: one child per
       cell in row order (CONFIG.grid.w wide); classes used:
       river bridge grove yard scenic land hill sign tile wet shade rich
       mosaic sel hint ripe, and .pbar / .tick inside tiles
     - a tap clicks the matching #field cell (buildings: their scenery cell)
     - reads window.venafrum (state, CONFIG, ITEMS, ART, level) and parched()
   3D only: the river winds, buildings stand where they look best, a town
   grows across the river, and mist hides land you don't own yet. None of
   that changes a game rule.
   Debug: venafrum3d.setHour(h), venafrum3d.setMist(0..1).
   ====================================================================== */
(async () => {
'use strict';
const PREF_KEY = 'venafrum.gfx';
const V = window.venafrum;
const field = document.getElementById('field');
const wrap = document.getElementById('fieldWrap');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;

function wantSimple() { try { return localStorage.getItem(PREF_KEY) === 'simple'; } catch (e) { return false; } }
function setPref(v) { try { localStorage.setItem(PREF_KEY, v); } catch (e) {} }
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
if (!V || !field || !wrap || !webglOK()) { console.info('[art3d] 3D off: no WebGL or game not found; emoji grid stays.'); return; }

let THREE;
try { THREE = await import('three'); }
catch (e) { console.info('[art3d] three.js did not load; emoji grid stays.', e); return; }

/* ---------- styles ---------- */
const css = document.createElement('style');
css.textContent = `
#field3d{position:relative;width:100%;max-width:680px;margin:0 auto;aspect-ratio:1/1;border-radius:14px;overflow:hidden;box-shadow:inset 0 0 0 3px var(--olive-d,#4b5824);touch-action:manipulation}
#field3d canvas{display:block;width:100%;height:100%;cursor:pointer}
#field3d .f3-labs{position:absolute;inset:0;pointer-events:none}
.f3-lab{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;font:bold 9px/1 Georgia,serif;color:#fff8ec;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap}
.f3-lab .pbar{position:relative;width:100%;height:5px;background:rgba(0,0,0,.45);border-radius:3px}
.f3-lab .pbar s{top:-1px;bottom:-1px;width:1px}
.f3-lab.tilelab span{opacity:.9}
.f3-lab.yardname{font-size:9px;padding:1px 4px;border-radius:5px;background:rgba(58,44,32,.55);text-shadow:none}
.f3-lab.cost{font-size:12px}
body.gfx3d #field{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
body:not(.gfx3d) #field3d{display:none}
`;
document.head.appendChild(css);

/* ---------- toggle in the footer ---------- */
const footer = document.querySelector('footer');
const toggle = document.createElement('button');
toggle.type = 'button';
function labelToggle() { toggle.textContent = document.body.classList.contains('gfx3d') ? 'Simple graphics' : '3D graphics'; }
if (footer) { footer.appendChild(document.createTextNode(' · ')); footer.appendChild(toggle); }
toggle.addEventListener('click', () => {
  if (document.body.classList.contains('gfx3d')) { setPref('simple'); stop(); } else { setPref('3d'); start(); }
  labelToggle();
});

/* ======================================================================
   helpers: every model is merged into ONE mesh with vertex colours
   ====================================================================== */
const GEO = {};
const g = (k, f) => GEO[k] || (GEO[k] = f());
const box = () => g('box', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (seg = 6) => g('cyl' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg));
const cone = (seg = 6) => g('cone' + seg, () => new THREE.ConeGeometry(1, 1, seg));
const ico = (d = 0) => g('ico' + d, () => new THREE.IcosahedronGeometry(1, d));
const smoothGeo = ge => { ge.userData.smooth = true; return ge; };
/** smooth sphere; half = dome */
const sph = (w = 10, h = 7, half = false) => g('sph' + w + '_' + h + half, () => smoothGeo(new THREE.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI)));
const coneS = (seg = 10) => g('coneS' + seg, () => smoothGeo(new THREE.ConeGeometry(1, 1, seg)));
const cylS = (seg = 12) => g('cylS' + seg, () => smoothGeo(new THREE.CylinderGeometry(1, 1, 1, seg)));
const tcylS = (seg = 8) => g('tcylS' + seg, () => smoothGeo(new THREE.CylinderGeometry(.6, 1, 1, seg)));
const icoS = (d = 1) => g('icoS' + d, () => smoothGeo(new THREE.IcosahedronGeometry(1, d)));
const oct = () => g('oct', () => new THREE.OctahedronGeometry(1));
const dod = () => g('dod', () => new THREE.DodecahedronGeometry(1));
const tcyl = (seg = 6) => g('tcyl' + seg, () => new THREE.CylinderGeometry(.6, 1, 1, seg));
const dome = () => g('dome', () => new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2));
const prism = () => g('prism', () => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.lineTo(-.5, 0);
  const ge = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); ge.translate(0, 0, -.5); ge.rotateY(Math.PI / 2); return ge; });

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const WINDOW = '#ffcf7a'; // parts in this colour glow at night
/** Parts list: P(list, geo, colour, [x,y,z], scale, [rx,ry,rz]) */
function P(list, geo, color, pos, scl = [1, 1, 1], rot = [0, 0, 0]) {
  if (typeof scl === 'number') scl = [scl, scl, scl];
  _e.set(rot[0], rot[1], rot[2]); _q.setFromEuler(_e);
  _m.compose(_p.set(pos[0], pos[1], pos[2]), _q, _s.set(scl[0], scl[1], scl[2]));
  list.push({ geo, color, m: _m.clone() });
}
/** move a whole parts list (used to place buildings) */
function place(list, from, x, y, z, ry = 0, s = 1) {
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));
  for (const pt of from) list.push({ geo: pt.geo, color: pt.color, m: M.clone().multiply(pt.m) });
}
function merge(parts, weather) {
  let n = 0;
  // smooth parts keep their (transformed) vertex normals; the rest get crisp face normals
  const gs = parts.map(pt => {
    const ge = (pt.geo.index ? pt.geo.toNonIndexed() : pt.geo.clone()).applyMatrix4(pt.m);
    if (!pt.geo.userData.smooth) { ge.deleteAttribute('normal'); ge.computeVertexNormals(); }
    n += ge.attributes.position.count; return ge;
  });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  let o = 0;
  gs.forEach((ge, i) => {
    const a = ge.attributes.position.array; pos.set(a, o * 3); nor.set(ge.attributes.normal.array, o * 3);
    c.set(parts[i].color);
    const j = weather ? 1 + (hash2(i * 1.7, parts.length) - .5) * .2 : 1;
    for (let v = 0; v < a.length / 3; v++) {
      let k = j, gr = 0;
      if (weather) { const y = a[v * 3 + 1]; gr = y < .16 ? (1 - y / .16) * .22 : 0; }
      col[(o + v) * 3] = (c.r * k) * (1 - gr) + .32 * gr; col[(o + v) * 3 + 1] = (c.g * k) * (1 - gr) + .26 * gr; col[(o + v) * 3 + 2] = (c.b * k) * (1 - gr) + .18 * gr; }
    o += a.length / 3; ge.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
/** split window-coloured parts out, so they can glow at night */
function mergeSplit(parts, weather = true) {
  const glow = parts.filter(p => p.color === WINDOW), base = parts.filter(p => p.color !== WINDOW);
  return { base: base.length ? merge(base, weather) : null, glow: glow.length ? merge(glow) : null };
}
function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function bed(parts, n, span, seed, fn) {
  const r = rng(seed), st = span / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++)
    fn(-span / 2 + st * (i + .5) + (r() - .5) * st * .3, -span / 2 + st * (j + .5) + (r() - .5) * st * .3, r);
}
// smooth value noise for terrain heights and colours
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- palette ---------- */
const C = {
  grass: '#8f9a4e', grass2: '#8a964c', grass3: '#939e52', earth: '#cdb58a', path: '#bfa47a', sand: '#c9b48a', mud: '#7a6448',
  soilDry: '#9a7650', soilWet: '#5e4a3a', soilRich: '#3d2a18', soilParched: '#b48a52', parched: '#c4a45e', parched2: '#b9984f',
  strata: ['#6f5236', '#8a6a46', '#a88b62', '#8d877a'], stone: '#bdb3a0', stone2: '#9c917e', plaster: '#e9d8b6', plaster2: '#cdb894',
  terra: '#b4552d', terra2: '#963f1f', wood: '#7d5a3e', wood2: '#5f4630', wattle: '#9c7a4e', thatch: '#c8a063', cypress: '#2f4a2a', cypress2: '#3d5c34',
  pine: '#4f6b35', trunk: '#5b3d26', water: '#4f8ea6', hill: '#8a9758', hill2: '#a2aa6d', marble: '#f3ecdc',
};

/* ======================================================================
   models
   ====================================================================== */
const MODEL = {};
function model(key, build) { return MODEL[key] || (MODEL[key] = merge(build())); }

function cypress(L, x, y, z, h, r) {
  P(L, cyl(5), C.trunk, [x, y + .06, z], [.035, .12, .035]);
  P(L, coneS(9), C.cypress, [x, y + .08 + h * .45, z], [r, h * .9, r]);
  P(L, coneS(9), C.cypress2, [x, y + .1 + h * .62, z], [r * .78, h * .72, r * .78], [0, .5, 0]);
  P(L, coneS(9), '#47693c', [x + r * .1, y + .1 + h * .8, z + r * .1], [r * .45, h * .4, r * .45]);
}
function umbrellaPine(L, x, y, z, s) {
  P(L, tcyl(6), C.trunk, [x, y + .35 * s, z], [.045 * s, .7 * s, .045 * s], [0, 0, .1]);
  P(L, tcyl(5), C.trunk, [x + .1 * s, y + .62 * s, z], [.02 * s, .22 * s, .02 * s], [0, 0, -.9]);
  P(L, sph(9, 5), C.pine, [x + .03, y + .78 * s, z], [.36 * s, .11 * s, .32 * s]);
  P(L, sph(9, 5), '#5d7a3f', [x - .12 * s, y + .74 * s, z + .1 * s], [.22 * s, .08 * s, .2 * s]);
  P(L, sph(9, 5), '#6a8a48', [x + .16 * s, y + .8 * s, z - .06 * s], [.2 * s, .08 * s, .18 * s]);
}
function oak(L, x, y, z, s, r) {
  P(L, tcyl(6), C.trunk, [x, y + .2 * s, z], [.05 * s, .4 * s, .05 * s]);
  P(L, ico(1), r < .5 ? '#5f7a3a' : '#6d8740', [x, y + .5 * s, z], [.3 * s, .24 * s, .28 * s], [0, r * 3, 0]);
  P(L, ico(1), '#7a9446', [x + .14 * s, y + .58 * s, z - .05 * s], [.18 * s, .15 * s, .18 * s]);
  P(L, ico(1), '#58733a', [x - .13 * s, y + .46 * s, z + .08 * s], [.17 * s, .14 * s, .16 * s]);
}
function roofGable(L, x, y, z, w, d, h, color, ry = 0) { P(L, prism(), color, [x, y, z], [w, h, d], [0, ry, 0]); }
/** a Roman tiled roof (tegulae + imbrices) along x: eaves at z = +-d/2, ridge at height h */
function tiledRoof(L, x, y, z, w, d, h, color = C.terra, color2 = C.terra2) {
  const a = Math.atan2(h, d / 2), len = Math.hypot(h, d / 2) + .05, n = Math.max(4, Math.round(w / .07));
  const r = rng(Math.round(w * 997 + d * 131 + h * 71)), TILE = [color, '#c0623a', '#a64b28', '#cf7a4c', '#8e4426', '#b8603f', '#9c5236', '#c98a62'];
  for (const sd of [1, -1]) {
    const ny = Math.cos(a), nz = sd * Math.sin(a), cz = z + sd * d / 4, cy = y + h / 2;
    P(L, box(), color2, [x, cy, cz], [w + .06, .025, len], [sd * a, 0, 0]);
    for (let i = 0; i < n; i++) {
      const tx = x - w / 2 + (i + .5) * (w / n), k = r();
      // weathered rows: mixed fired colours, some lichen, a few tiles slipped or missing
      if (k < .04) continue;
      const col = TILE[Math.floor(r() * TILE.length)], sag = (r() - .5) * .012;
      P(L, cyl(5), col, [tx + (r() - .5) * .006, cy + ny * (.018 + sag), cz + nz * (.018 + sag)], [.018, len * (.94 + r() * .06), .018], [Math.PI / 2 + sd * a + (r() - .5) * .04, 0, (r() - .5) * .05]);
    }
    // lichen and moss in soft patches, mostly low on the roof where water runs
    for (let m = 0, nm = 2 + Math.floor(r() * 3); m < nm; m++) { const u = (r() - .5) * (w - .08), v = .1 + r() * .35;
      const py = y + h * (1 - v) + ny * .034, pz = z + sd * (d / 2) * v;
      P(L, icoS(1), r() < .5 ? '#8f8a58' : '#a39a68', [x + u, py, pz], [.035 + r() * .04, .006, .025 + r() * .02], [sd * a, r() * .3, 0]); }
  }
  P(L, cyl(6), color2, [x, y + h + .012, z], [.03, w + .08, .03], [0, 0, Math.PI / 2]); // ridge cap
  P(L, prism(), C.plaster2, [x - w / 2 + .01, y, z], [.02, h * .96, d * .96]); P(L, prism(), C.plaster2, [x + w / 2 - .01, y, z], [.02, h * .96, d * .96]); // gable ends
}
function doorway(L, x, y, z, w, h, sd = 1) { // door with frame and lintel on a wall facing +z (sd=1)
  P(L, box(), C.wood2, [x, y + h / 2, z], [w, h, .02]);
  for (let i = 0; i < 3; i++) P(L, box(), '#5a3a22', [x - w / 3 + i * w / 3, y + h / 2, z + sd * .008], [.006, h * .94, .01]);
  P(L, box(), C.stone, [x - w / 2 - .02, y + h / 2, z + sd * .006], [.03, h + .02, .03]);
  P(L, box(), C.stone, [x + w / 2 + .02, y + h / 2, z + sd * .006], [.03, h + .02, .03]);
  P(L, box(), C.wood, [x, y + h + .02, z + sd * .008], [w + .1, .035, .04]);
  P(L, box(), C.stone2, [x, y + .008, z + sd * .04], [w + .08, .016, .07]);
}
function windowAt(L, x, y, z, w, h, sd = 1) { // lit window with frame and shutters
  P(L, box(), WINDOW, [x, y, z], [w, h, .015]);
  P(L, box(), C.wood2, [x, y, z + sd * .006], [w + .03, .012, .02]); P(L, box(), C.wood2, [x, y - h / 2, z + sd * .008], [w + .05, .015, .03]);
  P(L, box(), '#6f7f5a', [x - w * .85, y, z + sd * .01], [w * .55, h + .01, .012], [0, sd * .5, 0]);
  P(L, box(), '#6f7f5a', [x + w * .85, y, z + sd * .01], [w * .55, h + .01, .012], [0, -sd * .5, 0]);
}
function amphora(L, x, y, z, s, col = C.terra2) {
  P(L, sph(8, 6), col, [x, y + .08 * s, z], [.05 * s, .08 * s, .05 * s]);
  P(L, cylS(8), col, [x, y + .17 * s, z], [.018 * s, .05 * s, .018 * s]);
  P(L, coneS(8), col, [x, y + .015 * s, z], [.02 * s, -.04 * s, .02 * s]);
}
function walls(L, w, h, d, col = C.plaster) { // old plaster walls on a rough stone plinth, with patches where the plaster has fallen away
  const r = rng(Math.round(w * 733 + h * 389 + d * 97)), STONE = [C.stone, C.stone2, '#a89c86', '#8f8574', '#b3a68c'];
  // rough plinth: one stone at a time
  for (const sz of [-1, 1]) for (let x0 = -w / 2 - .03; x0 < w / 2 + .03; ) { const sw = .07 + r() * .06, sw2 = Math.min(sw, w / 2 + .03 - x0);
    P(L, box(), STONE[Math.floor(r() * 5)], [x0 + sw2 / 2, .03 + (r() - .5) * .01, sz * (d / 2 + .015)], [sw2 - .006, .06 + r() * .02, .04 + r() * .01]); x0 += sw2; }
  for (const sx of [-1, 1]) for (let z0 = -d / 2; z0 < d / 2; ) { const sw = .07 + r() * .06, sw2 = Math.min(sw, d / 2 - z0);
    P(L, box(), STONE[Math.floor(r() * 5)], [sx * (w / 2 + .015), .03 + (r() - .5) * .01, z0 + sw2 / 2], [.04 + r() * .01, .06 + r() * .02, sw2 - .006]); z0 += sw2; }
  P(L, box(), col, [0, .06 + h / 2, 0], [w, h, d]);
  P(L, box(), '#cbb48e', [0, .06 + .04, 0], [w + .01, .08, d + .01]); // grimy lower band
  // fallen plaster: clusters of bare stone on the long walls
  for (const sz of [-1, 1]) { const np = 1 + Math.floor(r() * 2);
    for (let p = 0; p < np; p++) { const px = (r() - .5) * (w - .2), py = .14 + r() * (h - .16);
      P(L, box(), '#d0b993', [px, py, sz * (d / 2 + .002)], [.16, .1, .004]); // edge of the worn patch
      for (let k = 0; k < 6; k++) P(L, box(), STONE[Math.floor(r() * 5)], [px + (k % 3 - 1) * .045 + (r() - .5) * .01, py + ((k / 3 | 0) - .5) * .032, sz * (d / 2 + .005)], [.04, .026, .006]); } }
  // rain streaks under the eaves
  for (const sz of [-1, 1]) for (let k = 0; k < 2; k++) P(L, box(), '#cdbb98', [(r() - .5) * (w - .1), .06 + h - .08, sz * (d / 2 + .001)], [.03 + r() * .03, .12 + r() * .06, .003]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(L, box(), '#8a7660', [sx * w / 2, .06 + h / 2, sz * d / 2], [.04, h, .04], [0, (r() - .5) * .08, (r() - .5) * .03]);
  P(L, box(), C.wood, [0, .06 + h - .02, d / 2 + .005], [w + .02, .035, .02], [0, 0, (r() - .5) * .02]); P(L, box(), C.wood, [0, .06 + h - .02, -d / 2 - .005], [w + .02, .035, .02], [0, 0, (r() - .5) * .02]);
}

const BUILD = {
  /* v0.5: the olive road */
  press: () => { const L = []; // trapetum: a round basin, two half-round stones on an axle, and a beam press beside it
    P(L, cylS(16), C.stone2, [0, .07, 0], [.24, .14, .24]); P(L, cylS(16), C.stone, [0, .15, 0], [.26, .03, .26]); P(L, cylS(16), '#6b5f3a', [0, .162, 0], [.21, .012, .21]);
    P(L, cylS(8), C.stone, [0, .2, 0], [.05, .14, .05]);
    for (const sx of [-1, 1]) P(L, cylS(14), C.stone2, [sx * .125, .24, 0], [.095, .07, .095], [0, 0, Math.PI / 2]);
    P(L, cylS(6), C.wood2, [0, .25, 0], [.016, .74, .016], [0, 0, Math.PI / 2]);
    amphora(L, .32, 0, .2, 1.1); amphora(L, .4, 0, .1, .9, C.terra); amphora(L, .25, 0, .28, .85, C.terra);
    return L; },
  barge: (full) => { const L = []; // flat river barge, bow to the north
    P(L, box(), C.wood2, [0, .05, 0], [.36, .09, .86]); P(L, box(), C.wood, [0, .1, 0], [.3, .02, .8]);
    for (const x of [-.17, .17]) P(L, box(), C.wood, [x, .13, 0], [.03, .07, .88]);
    P(L, box(), C.wood, [0, .13, -.45], [.3, .09, .06], [-.5, 0, 0]); P(L, box(), C.wood, [0, .13, .45], [.3, .09, .06], [.5, 0, 0]);
    P(L, cylS(6), C.wood2, [0, .42, -.12], [.014, .62, .014]); P(L, cylS(6), C.wood, [0, .66, -.12], [.011, .42, .011], [0, 0, Math.PI / 2]);
    P(L, box(), '#efe0bd', [0, .6, -.12], [.38, .1, .05]); // furled sail
    P(L, cylS(5), C.wood2, [.1, .2, .46], [.012, .46, .012], [.9, 0, 0]); // steering oar
    const n = Math.round(full * 7), spots = [[-.08, .16], [.08, .2], [-.07, .3], [.08, .05], [-.08, .02], [.07, -.26], [-.07, -.28]];
    for (let i = 0; i < n; i++) { const [x, z] = spots[i]; if (i % 3 === 1) amphora(L, x, .11, z, .95); else P(L, box(), i % 2 ? C.wood : '#b98a52', [x, .165, z], [.11, .1, .11], [0, i * .3, 0]); }
    return L; },
  dock: () => { const L = []; for (let i = 0; i < 5; i++) P(L, box(), i % 2 ? C.wood : C.wood2, [-.02, .06, -.2 + i * .1], [.34, .03, .09]);
    for (const x of [-.16, .13]) for (const z of [-.22, .22]) P(L, cylS(6), C.wood2, [x, .04, z], [.022, .3, .022]); return L; },
  herm: () => { const L = []; P(L, box(), C.stone2, [0, .025, 0], [.15, .05, .15]); P(L, box(), C.marble, [0, .2, 0], [.075, .32, .065]); P(L, sph(10, 8), C.marble, [0, .4, 0], .048); P(L, sph(8, 6), C.stone, [0, .385, .03], [.03, .035, .03]); P(L, cylS(10), C.marble, [0, .432, 0], [.062, .014, .062]); return L; },
  sundial: () => { const L = []; P(L, cylS(10), C.stone2, [0, .03, 0], [.09, .06, .09]); P(L, cylS(10), C.marble, [0, .15, 0], [.035, .2, .035]); P(L, cylS(14), '#b07a34', [0, .265, 0], [.1, .025, .1], [.25, 0, 0]); P(L, box(), '#7d5420', [0, .31, 0], [.008, .09, .06], [.5, 0, 0]); return L; },
  fountain: () => { const L = []; P(L, cylS(14), C.stone, [0, .05, 0], [.2, .1, .2]); P(L, cylS(14), '#5aa3bf', [0, .102, 0], [.165, .012, .165]); P(L, cylS(8), C.marble, [0, .15, 0], [.03, .12, .03]);
    P(L, sph(10, 7), C.marble, [0, .245, .02], [.04, .04, .09], [-.6, 0, 0]); P(L, coneS(6), C.marble, [0, .31, -.065], [.045, .06, .015], [-.7, 0, 0]); P(L, sph(6, 5), '#bfe6f2', [0, .2, .13], [.012, .05, .012], [.5, 0, 0]); return L; },
  flora: () => { const L = []; P(L, box(), C.stone2, [0, .05, 0], [.15, .1, .15]); P(L, coneS(10), C.marble, [0, .24, 0], [.07, .3, .07]); P(L, sph(8, 6), C.marble, [0, .33, 0], [.045, .06, .035]); P(L, sph(10, 8), C.marble, [0, .425, 0], .036); P(L, cylS(6), C.marble, [.05, .3, .04], [.012, .1, .012], [1, 0, -.3]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; P(L, ico(0), ['#e2453a', '#f2d43a', '#e79ab8'][i % 3], [Math.cos(a) * .035, .455, Math.sin(a) * .035], .014); P(L, ico(0), ['#e79ab8', '#e2453a', '#f2d43a'][i % 3], [Math.cos(a) * .11, .03, Math.sin(a) * .11], .026); } return L; },
  minerva: () => { const L = []; P(L, box(), C.stone2, [0, .06, 0], [.17, .12, .17]); P(L, coneS(10), '#c08a3e', [0, .28, 0], [.075, .34, .075]); P(L, sph(8, 6), '#c08a3e', [0, .39, 0], [.05, .06, .04]); P(L, sph(10, 8), '#c98f45', [0, .485, 0], .038); P(L, coneS(8), '#8a5f2a', [0, .535, 0], [.04, .06, .045]);
    P(L, cylS(6), '#8a5f2a', [.1, .35, .02], [.009, .5, .009]); P(L, coneS(5), '#d9c07a', [.1, .62, .02], [.018, .05, .018]); P(L, cylS(12), '#a8752f', [-.085, .27, .04], [.065, .014, .065], [Math.PI / 2, 0, .3]); P(L, sph(7, 6), '#8f8574', [-.07, .425, .03], [.022, .03, .02]); return L; },
  canem: () => { const L = []; P(L, box(), '#2f2a26', [0, .012, 0], [.42, .022, .3]); P(L, box(), '#efe6d2', [0, .02, 0], [.37, .012, .25]);
    for (const [x, z, w, d] of [[.01, .01, .17, .055], [-.1, -.03, .07, .06], [-.14, -.02, .04, .03], [-.05, .06, .02, .06], [.07, .06, .02, .06], [.11, -.02, .05, .016]]) P(L, box(), '#2f2a26', [x, .029, z], [w, .008, d]); P(L, box(), '#b4552d', [-.075, .03, -.002], [.018, .009, .05]); return L; },
  hut: () => { const L = [];
    walls(L, .74, .36, .56);
    tiledRoof(L, 0, .42, 0, .84, .72, .26);
    doorway(L, .12, .06, .285, .14, .24);
    windowAt(L, -.2, .3, .285, .09, .08);
    P(L, box(), C.stone2, [-.25, .66, -.1], [.08, .2, .08]); P(L, box(), C.stone, [-.25, .77, -.1], [.11, .025, .11]); // chimney
    // lean-to porch
    for (const x of [-.32, .32]) P(L, cylS(6), C.wood2, [x, .17, .46], [.018, .34, .018]);
    P(L, box(), C.wood, [0, .34, .46], [.72, .03, .03]);
    P(L, box(), '#a8643a', [0, .36, .38], [.76, .02, .2], [-.35, 0, 0]);
    amphora(L, .36, .06, .36, 1); amphora(L, .44, .06, .28, .8, C.terra);
    P(L, box(), C.wood, [-.4, .1, .36], [.14, .03, .08]); P(L, box(), C.wood2, [-.4, .05, .36], [.12, .1, .02]); // bench
    for (let i = 0; i < 6; i++) P(L, cylS(7), i % 2 ? C.wood : '#7a4e2a', [-.48, .07 + Math.floor(i / 3) * .065, -.14 + (i % 3) * .07], [.032, .28, .032], [Math.PI / 2, 0, 0]); // woodpile
    return L; },
  horreum: () => { const L = [];
    for (const x of [-.32, 0, .32]) for (const z of [-.24, .24]) P(L, box(), C.stone2, [x, .05, z], [.1, .1, .1]); // raised floor on piers
    P(L, box(), C.wood2, [0, .11, 0], [.84, .03, .66]);
    P(L, box(), C.plaster, [0, .32, 0], [.78, .4, .6]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(L, box(), C.stone, [sx * .39, .32, sz * .3], [.05, .4, .05]);
    for (const x of [-.26, 0, .26]) { P(L, box(), '#3a2a20', [x, .44, .305], [.07, .07, .01]); for (let k = 0; k < 3; k++) P(L, box(), C.wood, [x, .42 + k * .022, .31], [.075, .008, .01]); } // vents
    doorway(L, .02, .12, .305, .2, .22);
    P(L, box(), C.stone2, [.02, .06, .38], [.26, .04, .1]); P(L, box(), C.stone2, [.02, .03, .44], [.26, .04, .08]); // steps
    tiledRoof(L, 0, .52, 0, .92, .76, .24);
    P(L, cylS(9), C.thatch, [.4, .1, .44], [.09, .2, .09]); P(L, sph(9, 5), '#d8b070', [.4, .2, .44], [.09, .04, .09]);
    P(L, cylS(9), C.thatch, [.24, .07, .5], [.07, .14, .07]);
    amphora(L, -.38, .0, .44, 1); amphora(L, -.28, .0, .5, .85, C.terra);
    return L; },
  lararium: () => { const L = [];
    P(L, box(), C.stone2, [0, .03, 0], [.5, .06, .46]);
    P(L, box(), C.stone, [0, .08, 0], [.44, .05, .4]);
    P(L, box(), C.stone, [0, .07, .26], [.2, .03, .08]);
    for (const [x, z] of [[-.15, .13], [.15, .13], [-.15, -.13], [.15, -.13]]) {
      P(L, cylS(10), C.marble, [x, .29, z], [.026, .36, .026]); P(L, box(), C.marble, [x, .475, z], [.06, .02, .06]); P(L, box(), C.marble, [x, .115, z], [.055, .02, .055]);
    }
    P(L, box(), C.plaster, [0, .5, 0], [.4, .04, .36]); P(L, box(), C.terra2, [0, .525, .18], [.4, .015, .01]);
    tiledRoof(L, 0, .52, 0, .42, .38, .14);
    P(L, box(), C.plaster2, [0, .17, -.03], [.14, .14, .1]); P(L, box(), C.marble, [0, .25, -.03], [.16, .02, .12]);
    P(L, sph(8, 5), '#8a6a4a', [0, .275, -.03], [.03, .015, .02]); P(L, coneS(6), WINDOW, [.02, .3, -.03], [.012, .035, .012]); // oil lamp
    P(L, sph(8, 6), C.marble, [-.05, .29, -.05], .022); P(L, sph(8, 6), C.marble, [.05, .29, -.05], .022); // little lares figures
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P(L, dod(), i % 2 ? C.stone : C.stone2, [Math.cos(a) * .36, .02, Math.sin(a) * .32], .04); }
    return L; },
  stall: (r) => { const L = [];
    P(L, box(), C.wood, [0, .13, .1], [.5, .02, .14]); P(L, box(), C.wood2, [0, .07, .16], [.5, .12, .02]);
    for (const x of [-.24, .24]) for (const z of [-.14, .16]) P(L, cylS(6), C.wood2, [x, .22, z], [.016, .44, .016]);
    const stripe = r < .5 ? C.terra : '#5a7a9a';
    for (let i = 0; i < 7; i++) P(L, box(), i % 2 ? '#f1dfae' : stripe, [-.24 + i * .08, .45, .01], [.08, .012, .44], [.22, 0, 0]);
    for (let i = 0; i < 7; i++) P(L, box(), i % 2 ? '#f1dfae' : stripe, [-.24 + i * .08, .39, .23], [.08, .06, .006]); // valance
    for (let i = 0; i < 5; i++) P(L, sph(7, 5), ['#c6ea5c', '#e2453a', '#e9bb3f', '#7d3f92', '#a7d3c0'][(i + Math.floor(r * 5)) % 5], [-.18 + i * .09, .155, .1], .032);
    P(L, cylS(8), '#a8864e', [-.12, .17, .06], [.04, .02, .04]);
    amphora(L, .3, 0, -.15, 1); amphora(L, .2, 0, -.2, .8, C.terra);
    return L; },
  house: (r) => { const L = [], w = .5 + r * .2, d = .42 + r * .1, h = .28 + r * .12;
    walls(L, w, h, d, r < .5 ? C.plaster : '#e8d6b4');
    tiledRoof(L, 0, h + .06, 0, w + .08, d + .1, .17, r < .3 ? C.terra2 : C.terra, '#8a3a1c');
    doorway(L, w * .2, .06, d / 2 + .005, .1, .18);
    windowAt(L, -w * .22, .06 + h * .62, d / 2 + .005, .065, .06);
    return L; },
  bakery: () => { const L = BUILD.house(.4);
    P(L, sph(10, 6, true), C.plaster2, [.44, 0, .05], [.17, .19, .17]); P(L, box(), '#3a2a20', [.44, .05, .22], [.07, .07, .02]);
    P(L, cylS(8), C.stone2, [.44, .25, .02], [.035, .12, .035]);
    return L; },
  temple: () => { const L = [];
    for (let i = 0; i < 4; i++) P(L, box(), i % 2 ? C.stone : C.marble, [0, .025 + i * .04, .04 + i * .02], [.92 - i * .05, .04, .84 - i * .05]);
    P(L, box(), C.marble, [0, .34, -.14], [.6, .42, .44]);
    for (let i = 0; i < 6; i++) { const x = -.3 + i * .12; P(L, cylS(10), C.marble, [x, .35, .2], [.03, .4, .03]); P(L, box(), C.marble, [x, .56, .2], [.07, .02, .07]); }
    for (let i = 0; i < 2; i++) P(L, cylS(10), C.marble, [-.3 + i * .6, .35, .06], [.03, .4, .03]);
    P(L, box(), C.marble, [0, .585, -.02], [.76, .05, .7]); P(L, box(), '#e6dcc6', [0, .62, -.02], [.76, .025, .7]);
    tiledRoof(L, 0, .632, -.02, .76, .74, .17);
    P(L, prism(), C.marble, [0, .632, .34], [.76, .17, .02], [0, Math.PI / 2, 0]);
    return L; },
  basilica: () => { const L = [];
    P(L, box(), C.stone, [0, .03, 0], [1.3, .06, .72]);
    walls(L, 1.2, .42, .6, '#e8d6b4');
    for (let i = 0; i < 8; i++) P(L, cylS(8), C.marble, [-.52 + i * .15, .24, .33], [.022, .36, .022]);
    tiledRoof(L, 0, .48, 0, 1.28, .74, .2);
    walls(L, .96, .1, .34, '#e8d6b4'); 
    tiledRoof(L, 0, .7, 0, 1.0, .42, .12, C.terra2);
    for (let i = 0; i < 6; i++) windowAt(L, -.38 + i * .15, .62, .175, .05, .05);
    return L; },
  well: () => { const L = [];
    P(L, cylS(12), C.stone, [0, .12, 0], [.23, .24, .23]); P(L, cylS(12), C.stone2, [0, .245, 0], [.25, .02, .25]); P(L, cyl(12), '#2c4b5a', [0, .25, 0], [.18, .01, .18]);
    P(L, box(), C.wood, [-.22, .38, 0], [.035, .5, .035]); P(L, box(), C.wood, [.22, .38, 0], [.035, .5, .035]);
    P(L, cylS(8), C.wood2, [0, .5, 0], [.03, .46, .03], [0, 0, Math.PI / 2]);
    P(L, box(), C.wood2, [.25, .5, 0], [.02, .02, .08]);
    tiledRoof(L, 0, .6, 0, .54, .32, .12);
    P(L, cylS(8), C.wood, [0, .38, 0], [.045, .07, .045]); P(L, cyl(4), '#8a7a5a', [0, .45, 0], [.004, .1, .004]);
    return L; },
  sign: () => { const L = [];
    P(L, cylS(6), C.wood2, [0, .25, 0], [.025, .5, .025]);
    P(L, box(), C.wood, [0, .44, .03], [.44, .2, .035], [0, 0, -.06]);
    P(L, box(), '#f1dfae', [0, .44, .052], [.38, .14, .01], [0, 0, -.06]);
    return L; },
  pergola: () => { const L = [];
    for (const x of [-.35, .35]) for (const z of [-.18, .18]) P(L, cylS(6), C.wood2, [x, .2, z], [.02, .4, .02]);
    for (const z of [-.18, .18]) P(L, box(), C.wood, [0, .4, z], [.78, .03, .03]);
    for (let i = 0; i < 6; i++) P(L, box(), C.wood, [-.35 + i * .14, .425, 0], [.025, .025, .46]);
    const r = rng(77);
    for (let i = 0; i < 16; i++) P(L, ico(1), i % 3 ? '#5d8a35' : '#6f9a3a', [-.36 + r() * .72, .45 + r() * .03, -.2 + r() * .4], [.07, .035, .07]);
    for (const [x, z] of [[-.2, .05], [.1, -.06], [.26, .08]]) for (let k = 0; k < 5; k++) P(L, sph(6, 4), '#4a2350', [x + (k % 2) * .02, .4 - k * .012, z + (k % 3) * .012], .014); // grapes
    for (const x of [-.35, .35]) P(L, cylS(5), '#5b4a2a', [x + .02, .2, .2], [.008, .4, .008], [0, 0, .1]); // vine stems
    return L; },
  visitor: (r) => { const L = [], tunic = ['#b4552d', '#5a7a9a', '#c8a063', '#7a8a4a'][Math.floor(r * 4)];
    P(L, coneS(10), tunic, [0, .13, 0], [.06, .26, .06]); P(L, cylS(8), tunic, [0, .22, 0], [.035, .08, .03]);
    P(L, sph(10, 8), '#d9a77a', [0, .3, 0], .04); P(L, sph(10, 6), '#4a3424', [0, .315, -.008], [.042, .03, .04]);
    P(L, cylS(6), '#d9a77a', [-.045, .2, .01], [.012, .08, .012], [0, 0, .3]);
    P(L, cylS(6), C.wood2, [.06, .16, .02], [.008, .32, .008], [0, 0, -.12]);
    return L; },
};
function wattle(L, x0, z0, x1, z1, r) { // a woven fence along one cell edge
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = -Math.atan2(dz, dx), nx = -dz / len, nz = dx / len;
  for (let i = 0; i <= 5; i++) { const t = i / 5; P(L, cylS(5), i % 5 === 0 ? C.wood2 : '#7a5634', [x0 + dx * t, .13, z0 + dz * t], [.013, .26 + (r() - .5) * .05, .013], [(r() - .5) * .08, 0, (r() - .5) * .08]); }
  for (let k = 0; k < 5; k++) {
    const off = (k % 2 ? 1 : -1) * .008;
    P(L, cylS(5), k % 2 ? C.wattle : '#8a6a42', [(x0 + x1) / 2 + nx * off, .05 + k * .04, (z0 + z1) / 2 + nz * off], [.011, len, .011], [0, ry, Math.PI / 2 + (r() - .5) * .03]);
  }
}

/* ---------- crops: stage 0 sprout, 1 growing, 2 ripe ---------- */
const CROP = {
  lettuce(L, s, seed) {
    bed(L, 3, .78, seed, (x, z, r) => {
      if (s === 0) { P(L, oct(), '#8fc23a', [x - .03, .04, z], [.06, .02, .03], [0, r() * 3, .4]); P(L, oct(), '#a6d24a', [x + .03, .04, z], [.06, .02, .03], [0, r() * 3, -.4]); return; }
      const R = s === 1 ? .1 : .16;
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + r(); P(L, icoS(1), '#7fb332', [x + Math.cos(a) * R * .6, R * .35, z + Math.sin(a) * R * .6], [R * .6, R * .35, R * .45], [0, -a, .5]); }
      P(L, icoS(1), '#c6ea5c', [x, R * .55, z], [R * .55, R * .5, R * .55]);
    }); },
  mint(L, s, seed) {
    bed(L, 4, .8, seed, (x, z, r) => {
      const h = [.06, .14, .22][s];
      P(L, box(), '#3b6b3f', [x, h / 2, z], [.015, h, .015]);
      for (let k = 0; k <= s; k++) { const y = h * (.45 + k * .25); P(L, oct(), '#2f8f6f', [x - .03, y, z], [.04, .015, .025], [0, r(), .3]); P(L, oct(), '#2fb39a', [x + .03, y, z], [.04, .015, .025], [0, r(), -.3]); }
      if (s === 2) P(L, oct(), '#7fd8b8', [x, h + .02, z], [.025, .03, .025]);
    }); },
  fava(L, s, seed) {
    bed(L, 3, .76, seed, (x, z, r) => {
      const h = [.08, .3, .42][s];
      for (const dx of [-.06, .06]) {
        P(L, box(), '#4a6f1c', [x + dx, h / 2, z], [.02, h, .02]);
        for (let k = 0; k < 1 + s * 2; k++) P(L, oct(), '#5b8a2a', [x + dx + (k % 2 ? .04 : -.04), h * (.3 + k * .14), z], [.045, .015, .03], [0, r() * 3, 0]);
        if (s === 1) P(L, icoS(1), '#f6f1e4', [x + dx, h * .8, z + .02], .025);
        if (s === 2) for (let k = 0; k < 3; k++) P(L, cylS(8), '#7aa83a', [x + dx + (k - 1) * .035, h * (.45 + k * .12), z + .03], [.018, .11, .018], [.2, 0, (k - 1) * .5]);
      }
    }); },
  poppy(L, s, seed) {
    bed(L, 4, .8, seed, (x, z, r) => {
      if (s === 0) { P(L, oct(), '#7a9a4a', [x, .03, z], [.05, .015, .03], [0, r() * 3, 0]); return; }
      const h = s === 1 ? .16 : .24;
      P(L, box(), '#6f8f45', [x, h / 2, z], [.012, h, .012], [r() * .2 - .1, 0, r() * .2 - .1]);
      P(L, oct(), '#7a9a4a', [x, .03, z], [.05, .015, .03], [0, r() * 3, 0]);
      if (s === 1) P(L, icoS(1), '#8aa858', [x, h, z], .03);
      else { P(L, coneS(12), '#e2453a', [x, h + .02, z], [.07, -.07, .07]); P(L, icoS(1), '#2b1d1d', [x, h + .03, z], .02); }
    }); },
  cabbage(L, s, seed) {
    bed(L, 3, .76, seed, (x, z, r) => {
      const R = [.06, .12, .17][s];
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r(); P(L, icoS(1), '#6fa58f', [x + Math.cos(a) * R * .7, R * .3, z + Math.sin(a) * R * .7], [R * .6, R * .25, R * .5], [0, -a, .6]); }
      if (s > 0) P(L, sph(12,8), s === 2 ? '#a7d3c0' : '#8cc7a6', [x, R * .55, z], R * (s === 2 ? .72 : .45));
    }); },
  garlic(L, s, seed) {
    bed(L, 4, .78, seed, (x, z, r) => {
      const h = [.08, .18, .24][s];
      for (let k = 0; k < 3; k++) P(L, cone(4), s === 2 ? (k ? '#8a9a3a' : '#b9a84a') : '#5f8a3a', [x, h / 2, z], [.018, h, .018], [(r() - .5) * .5, 0, (r() - .5) * .5]);
      if (s === 2) P(L, icoS(1), '#f4ecdc', [x, .03, z], [.05, .04, .05]);
    }); },
  emmer(L, s, seed) {
    bed(L, 6, .82, seed, (x, z, r) => {
      const h = [.07, .22, .32][s], col = s === 2 ? '#e2b13c' : s === 1 ? '#7a9a3a' : '#8ab04a';
      for (let k = 0; k < 3; k++) {
        const ox = (k - 1) * .035, lean = (r() - .5) * .25;
        P(L, box(), col, [x + ox, h / 2, z], [.012, h, .012], [0, 0, lean]);
        if (s > 0) P(L, box(), s === 2 ? '#f0c95a' : '#9ab64a', [x + ox - Math.sin(lean) * h / 2, h + .03, z], [.025, .07, .025], [0, 0, lean]);
      }
    }); },
  cucumber(L, s, seed) {
    const r = rng(seed);
    for (const x of [-.22, .22]) { P(L, box(), C.wood, [x, .22, -.12], [.03, .44, .03], [.25, 0, 0]); P(L, box(), C.wood, [x, .22, .12], [.03, .44, .03], [-.25, 0, 0]); }
    P(L, box(), C.wood, [0, .42, 0], [.5, .025, .025]);
    if (s === 0) { for (const x of [-.15, .15]) P(L, oct(), '#5aa05a', [x, .04, 0], [.06, .02, .04], [0, r() * 3, 0]); return; }
    const reach = s === 1 ? .22 : .4;
    for (const z of [-.08, .08]) for (let k = 0; k < (s === 1 ? 7 : 12); k++) {
      const x = -.2 + r() * .4, y = .05 + r() * reach;
      P(L, oct(), k % 2 ? '#2e7d3e' : '#3c9a4a', [x, y, z * (1 - y)], [.07, .02, .06], [Math.sign(z) * 1.1, r() * 3, 0]);
    }
    if (s === 1) P(L, icoS(1), '#f2d43a', [.05, .2, .06], .025);
    if (s === 2) for (let k = 0; k < 4; k++) P(L, cylS(8), '#1f7a3a', [-.18 + k * .12, .14 + r() * .12, (k % 2 ? .07 : -.07)], [.035, .16, .035], [.15, 0, .2]);
  },
  fig(L, s, seed) {
    if (s === 0) { P(L, box(), C.trunk, [0, .1, 0], [.025, .2, .025]); for (const a of [0, 2.1, 4.2]) P(L, oct(), '#4d7a2a', [Math.cos(a) * .05, .2, Math.sin(a) * .05], [.06, .015, .04], [0, a, 0]); return; }
    const k = s === 1 ? .7 : 1;
    P(L, tcylS(8), C.trunk, [0, .2 * k, 0], [.06 * k, .4 * k, .06 * k]);
    P(L, tcylS(8), C.trunk, [.08 * k, .38 * k, 0], [.035 * k, .2 * k, .035 * k], [0, 0, -.8]);
    P(L, icoS(1), '#4d7a2a', [0, .55 * k, 0], [.36 * k, .22 * k, .34 * k]);
    P(L, icoS(1), '#5d8a35', [.15 * k, .62 * k, .08], [.22 * k, .16 * k, .22 * k]);
    P(L, icoS(1), '#426b24', [-.16 * k, .5 * k, -.06], [.2 * k, .15 * k, .2 * k]);
    if (s === 2) { const r = rng(seed); for (let i = 0; i < 7; i++) { const a = r() * 6.28; P(L, icoS(1), '#7d3f92', [Math.cos(a) * .3, .44 + r() * .18, Math.sin(a) * .26 + .04], .035); } }
  },
  olive(L, s, seed, old) {
    if (s === 0 && !old) { P(L, box(), C.trunk, [0, .1, 0], [.022, .2, .022]); for (const a of [0, 1.6, 3.2, 4.8]) P(L, oct(), '#9aa86a', [Math.cos(a) * .05, .17 + a * .01, Math.sin(a) * .05], [.06, .012, .025], [0, a, 0]); return; }
    const k = old ? 1.18 : s === 1 ? .72 : 1, tw = old ? 1.6 : 1;
    P(L, tcylS(8), '#6b5a48', [-.03, .14 * k, 0], [.07 * k * tw, .3 * k, .07 * k * tw], [0, 0, .25]);
    P(L, tcylS(8), '#6b5a48', [.02, .36 * k, 0], [.05 * k * tw, .22 * k, .05 * k * tw], [0, 0, -.35]);
    P(L, tcylS(8), '#5e4f3f', [-.08 * k, .34 * k, .02], [.03 * k, .18 * k, .03 * k], [0, 0, .7]);
    P(L, icoS(1), '#8f9c62', [0, .55 * k, 0], [.34 * k, .17 * k, .32 * k]);
    P(L, icoS(1), '#a3ae74', [.16 * k, .6 * k, -.05], [.2 * k, .12 * k, .2 * k]);
    P(L, icoS(1), '#7f8c55', [-.17 * k, .5 * k, .06], [.2 * k, .12 * k, .18 * k]);
    if (s === 2) { const r = rng(seed); for (let i = 0; i < 10; i++) { const a = r() * 6.28; P(L, icoS(1), i % 3 ? '#3b3528' : '#9aa63a', [Math.cos(a) * .3 * k, (.44 + r() * .14) * k, (Math.sin(a) * .26 + .05) * k], .025); } }
  },
};
function genericCrop(L, s, seed, tint) {
  bed(L, 3, .76, seed, (x, z, r) => {
    const R = [.05, .1, .15][s];
    P(L, icoS(1), '#6f9a3a', [x, R * .5, z], [R, R * .6, R]);
    if (s === 2) P(L, icoS(1), tint || '#c9a04a', [x, R * 1.1, z], R * .5);
  });
}
function cropGeo(id, stage, variant, old) {
  return model(`crop:${id}:${stage}:${variant}:${old ? 1 : 0}`, () => {
    const L = [], f = CROP[id];
    if (f) f(L, stage, 17 + variant * 31, old); else genericCrop(L, stage, 17 + variant * 31, V.ART.tint && V.ART.tint[id]);
    return L;
  });
}
function critterGeo(id) {
  const kind = { sparrow: 'bird', woodpecker: 'bird', owl: 'owl', snail: 'snail', worm: 'worm', bee: 'bee', swarm: 'bee', cicada: 'bee', lizard: 'lizard' }[id] || 'bird';
  return model('critter:' + kind, () => { const L = [];
    if (kind === 'bird' || kind === 'owl') {
      P(L, icoS(1), '#8a6a4a', [0, .1, 0], [.07, .06, .09]); P(L, icoS(1), kind === 'owl' ? '#a88a62' : '#6b4f36', [0, .16, .06], .045);
      P(L, cone(4), '#e0a030', [0, .16, .11], [.012, .04, .012], [Math.PI / 2, 0, 0]);
      P(L, oct(), '#5b4430', [-.07, .11, -.01], [.02, .03, .07]); P(L, oct(), '#5b4430', [.07, .11, -.01], [.02, .03, .07]);
      P(L, box(), '#5b4430', [0, .09, -.1], [.04, .01, .06], [.4, 0, 0]);
    } else if (kind === 'snail') {
      P(L, icoS(1), '#9a6a3a', [0, .07, -.02], [.06, .06, .05]); P(L, icoS(1), '#c79a5a', [0, .07, -.02], [.035, .035, .055]);
      P(L, box(), '#b7a88a', [0, .015, .03], [.04, .03, .14]);
    } else if (kind === 'worm') {
      for (let i = 0; i < 5; i++) P(L, icoS(1), '#d98a8a', [Math.sin(i) * .03, .02, i * .03 - .06], .02);
    } else if (kind === 'bee') {
      P(L, icoS(1), '#e8b83a', [0, .2, 0], [.04, .035, .055]); P(L, box(), '#2b2116', [0, .2, -.01], [.082, .072, .012]);
      P(L, oct(), '#ffffff', [-.04, .24, 0], [.04, .005, .025]); P(L, oct(), '#ffffff', [.04, .24, 0], [.04, .005, .025]);
    } else {
      P(L, box(), '#6f9a3a', [0, .02, 0], [.04, .025, .14]); P(L, cone(4), '#6f9a3a', [0, .02, -.13], [.015, .12, .015], [-Math.PI / 2, 0, 0]);
      P(L, icoS(1), '#7fb04a', [0, .03, .08], .025);
    }
    return L; });
}

/* ======================================================================
   world
   ====================================================================== */
function buildWorld() {
  const CONFIG = V.CONFIG, G = CONFIG.grid, W = G.w, H = G.h, ox = (W - 1) / 2, oz = (H - 1) / 2;
  const at = (x, y) => [x - ox, y - oz];
  const BED = .1;
  const parchedX = (typeof window.parched === 'function') ? (x => !!window.parched(x)) : (x => x > G.riverX + 1);
  let dryX = W; for (let x = G.riverX + 1; x < W; x++) if (parchedX(x)) { dryX = x; break; }

  const host = document.createElement('div'); host.id = 'field3d';
  const labs = document.createElement('div'); labs.className = 'f3-labs';
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: phone ? 'low-power' : 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  host.appendChild(renderer.domElement); host.appendChild(labs);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  field.parentNode.insertBefore(host, field);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe6e2');
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 80);

  /* ----- layout (grid coordinates; 3D only, no game rule depends on it) ----- */
  const LAY = {
    hut: { x: 1.05, y: -.3, ry: .22 }, horreum: { x: 3.05, y: -.15, ry: -.28 }, pergola: { x: 2.05, y: -.72, ry: 0 },
    lararium: { x: -.55, y: 2.55, ry: Math.PI / 2 - .3 }, forum: { x: 5.35, y: -1.05, ry: -.15 },
    gap: { x: 2, y: .5 }, townBridgeY: -1.05, landingY: .02,
  };
  const scen = id => CONFIG.scenery.find(e => e.id === id);
  const scenIndex = id => { const s = scen(id); return s ? s.y * W + s.x : null; };

  /* ----- river course: winds inside its own lane on the farm, bends beyond it ----- */
  const riverCX = wz => { const gz = wz + oz; return G.riverX - ox + .07 * Math.sin(gz * 1.5 + .6) - .9 * smooth(-.5, -3.6, gz) + .8 * smooth(H - .5, H + 1.5, gz); };
  const riverHW = wz => { const gz = wz + oz; return .4 + .14 * smooth(-.5, -2.5, gz) + .12 * smooth(H - .5, H + 1, gz); };

  /* ----- terrain bounds ----- */
  const X0 = -ox - .5 - 4.6, X1 = ox + .5 + 4, Z0 = -oz - .5 - 3.7, Z1 = oz + .5 + 3.6;
  const inGrid = (wx, wz) => wx > -ox - .5 && wx < ox + .5 && wz > -oz - .5 && wz < oz + .5;
  function hAt(wx, wz) {
    let h = (noise2(wx * 1.2, wz * 1.2) - .5) * .07;
    if (inGrid(wx, wz)) h = 0;
    const gz = wz + oz;
    if (gz < -2.3) h += Math.pow(Math.min(2, (-2.3 - gz)), 1.6) * (.35 + .25 * noise2(wx * .9, 3)) * (wx < riverCX(wz) ? 1 : .55);
    const d = Math.abs(wx - riverCX(wz)), hw = riverHW(wz);
    if (d < hw + .14) h = lerp(-.3, h, smooth(hw - .12, hw + .14, d));
    return h;
  }

  /* ----- shared shader patch: mist (morning valley mist + land you don't own) ----- */
  const shadeCells = new Uint8Array(W * H); // 1 = tile is shaded (by the grove or a tree)
  const SW = W * 2, SH = H * 2, shadeData = new Uint8Array(SW * SH * 4);
  const shadeTex = new THREE.DataTexture(shadeData, SW, SH, THREE.RGBAFormat); shadeTex.magFilter = shadeTex.minFilter = THREE.LinearFilter; shadeTex.needsUpdate = true;
  const lockData = new Uint8Array(W * H * 4), lockCur = new Float32Array(W * H), lockGoal = new Float32Array(W * H);
  const lockTex = new THREE.DataTexture(lockData, W, H, THREE.RGBAFormat); lockTex.magFilter = lockTex.minFilter = THREE.NearestFilter; lockTex.needsUpdate = true;
  const U = { uTime: { value: 0 }, uMist: { value: 0 }, uMistColor: { value: new THREE.Color('#e8ece8') }, uLock: { value: lockTex }, uHeat: { value: 0 }, uShade: { value: shadeTex },
    uGridMin: { value: new THREE.Vector2(-ox - .5, -oz - .5) }, uGridSize: { value: new THREE.Vector2(W, H) } };
  const NOISE = `
    float m3h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float m3n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(m3h(i), m3h(i+vec2(1,0)), u.x), mix(m3h(i+vec2(0,1)), m3h(i+vec2(1,1)), u.x), u.y); }`;
  function mistPatch(sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vM3W;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 m3w = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        m3w = instanceMatrix * m3w;
      #endif
      vM3W = (modelMatrix * m3w).xyz;`);
    sh.fragmentShader = `varying vec3 vM3W; uniform float uTime, uMist, uHeat; uniform vec3 uMistColor; uniform sampler2D uLock, uShade; uniform vec2 uGridMin, uGridSize;\n${NOISE}\n` +
      sh.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
      {
        vec2 wp = vM3W.xz;
        float n = m3n(wp * 1.3 + vec2(uTime * .05, uTime * .02)) * .65 + m3n(wp * 3.1 - vec2(uTime * .08, 0.0)) * .35;
        vec2 gp = (wp - uGridMin + (vec2(n, m3n(wp * 1.7 + 7.0)) - .5) * .55) / uGridSize;
        float inside = step(0.0, gp.x) * step(gp.x, 1.0) * step(0.0, gp.y) * step(gp.y, 1.0);
        float lock = texture2D(uLock, gp).r * inside;
        float n2 = m3n(wp * .55 + vec2(uTime * .03, -uTime * .02));
        float m = lock * (1.0 - smoothstep(.05, 1.0, vM3W.y)) * (.45 + .4 * n);
        float g = uMist * (1.0 - smoothstep(-.15, .6, vM3W.y)) * smoothstep(.25, .75, n2) * .85;
        // shade from the cypress wood: shaded tiles, and the wood floor west of them, sit under a soft dappled shadow
        vec2 sp = (wp - uGridMin + (vec2(m3n(wp * 2.3 + 3.0), m3n(wp * 2.3 - 5.0)) - .5) * .3) / uGridSize;
        float shd = texture2D(uShade, sp).r * step(0.0, sp.x) * step(sp.x, 1.0) * step(0.0, sp.y) * step(sp.y, 1.0);
        shd = smoothstep(.1, .5, shd);
        float dap = smoothstep(.3, .7, m3n(wp * 5.5 + vec2(uTime * .04, 0.0)) * .6 + m3n(wp * 11.0) * .4);
        float fall = 1.0 - smoothstep(.55, 1.5, vM3W.y);
        gl_FragColor.rgb *= mix(vec3(1.0), vec3(.42, .48, .58) + .14 * dap, shd * fall);
        { float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); // heat: dry, sun-bleached colours
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(l), gl_FragColor.rgb, .85) * vec3(1.14, 1.05, .8), uHeat); }
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor, clamp(max(m, g), 0.0, .85));
      }`);
  }
  const patched = m => { m.onBeforeCompile = mistPatch; return m; };
  const STD = o => patched(new THREE.MeshStandardMaterial(Object.assign({ flatShading: true, roughness: .9, metalness: 0 }, o)));
  const mat = STD({ vertexColors: true, flatShading: false });
  const smoothMat = STD({ vertexColors: true, flatShading: false });
  const glowM = STD({ vertexColors: true, flatShading: false, emissive: '#ffb050', emissiveIntensity: 0 });

  /* ----- lights ----- */
  const hemi = new THREE.HemisphereLight('#e3ecee', '#8c8a6c', 1.3);
  const sun = new THREE.DirectionalLight('#fff4e2', 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(hemi, sun, sun.target);
  const lampAt = (x, y, h, dist) => { const l = new THREE.PointLight('#ffb060', 0, dist, 1.6); const [wx, wz] = at(x, y); l.position.set(wx, h, wz); scene.add(l); return l; };
  const lamps = [lampAt(LAY.hut.x - .1, LAY.hut.y + .55, .35, 3.2), lampAt(LAY.lararium.x + .3, LAY.lararium.y, .4, 2.2), lampAt(LAY.forum.x, LAY.forum.y + .4, .5, 3)];

  /* ----- static world: terrain, strata, river, woods, hills ----- */
  const statics = [];
  function roadPts() { // gap in the fence -> yard -> town bridge -> forum (grid coords)
    return [[LAY.gap.x, LAY.gap.y], [2.1, -.15], [2.9, -.7], [3.5, LAY.townBridgeY], [4.6, LAY.townBridgeY], [LAY.forum.x - .2, LAY.forum.y + .25], [6.4, -1.7], [6.9, -2.8]]
      .map(([x, y]) => at(x, y));
  }
  function distToPath(x, z, pts) {
    let best = 1e9;
    for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
    return best;
  }
  function terrain() {
    // smooth ground: shared vertices with blended colours, so regions fade into each other instead of making a triangle checkerboard
    const sx = Math.round((X1 - X0) * 8), sz = Math.round((Z1 - Z0) * 8);
    const pg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, sx, sz); pg.rotateX(-Math.PI / 2); pg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const pa = pg.attributes.position, col = new Float32Array(pa.count * 3), road = roadPts();
    const K = {}; for (const [n, v] of Object.entries({ grass: C.grass, grassD: '#7f8c45', grassL: '#a0a85a', hill: C.hill, hill2: C.hill2, parched: C.parched, parched2: C.parched2,
      earth: C.earth, earth2: '#c4ab80', path: C.path, path2: '#b39a70', sand: C.sand, mud: C.mud })) K[n] = new THREE.Color(v);
    const c = new THREE.Color(), t2 = new THREE.Color();
    const mix = (k, w) => { if (w > 0) c.lerp(k, Math.min(1, w)); };
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i), edge = x <= X0 + 1e-3 || x >= X1 - 1e-3 || z <= Z0 + 1e-3 || z >= Z1 - 1e-3;
      const y = hAt(x, z); pa.setY(i, edge ? Math.min(0, y) - .02 : y);
      const gx = x + ox, gz = z + oz, n1 = noise2(x * 1.3, z * 1.3), n2 = noise2(x * 4.1 + 7, z * 4.1 - 3), n3 = noise2(x * 9 + 2, z * 9 + 5);
      // meadow: soft large patches of darker and lighter grass, plus fine speckle
      c.copy(K.grass).lerp(K.grassD, smooth(.35, .7, n1) * .8).lerp(K.grassL, smooth(.55, .85, n2) * .5);
      mix(t2.copy(K.hill).lerp(K.hill2, n2), smooth(-1.9, -2.7, gz));
      mix(t2.copy(K.parched).lerp(K.parched2, n2), smooth(dryX - .75, dryX - .35, gx) * smooth(-.75, -.35, gz) * smooth(H - .25, H - .65, gz));
      mix(t2.copy(K.earth).lerp(K.earth2, n2), smooth(1.05, .8, Math.hypot((gx - 2) / 1.9, (gz + .45) / .8) + (n3 - .5) * .12));
      mix(t2.copy(K.path).lerp(K.path2, n3), smooth(.15, .08, distToPath(x, z, road) + (n2 - .5) * .05));
      const rd = Math.abs(x - riverCX(z)) - riverHW(z);
      mix(K.sand, smooth(.2, .05, rd) * smooth(.0, -.06, y));
      mix(K.mud, smooth(-.06, -.14, y));
      const v = 1 + (n3 - .5) * .06; c.r *= v; c.g *= v; c.b *= v;
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    pg.computeVertexNormals();
    const me = new THREE.Mesh(pg, smoothMat); me.receiveShadow = true; scene.add(me);
  }
  function strata() { // cut-away soil layers round the diorama, with rocks poking out
    const D = [.12, .22, .3, .5], r = rng(41);
    let top = -.02;
    D.forEach((d, i) => {
      const y = top - d / 2, k = C.strata[i], ins = i * .015;
      P(statics, box(), k, [(X0 + X1) / 2, y, Z1 - ins - .005], [X1 - X0 - ins * 2, d, .01]);
      P(statics, box(), k, [(X0 + X1) / 2, y, Z0 + ins + .005], [X1 - X0 - ins * 2, d, .01]);
      P(statics, box(), k, [X0 + ins + .005, y, (Z0 + Z1) / 2], [.01, d, Z1 - Z0 - ins * 2]);
      P(statics, box(), k, [X1 - ins - .005, y, (Z0 + Z1) / 2], [.01, d, Z1 - Z0 - ins * 2]);
      top -= d;
    });
    for (let i = 0; i < 46; i++) { // rocks on the cut faces
      const side = i % 4, t = r(), y = -.15 - r() * .9, s = .05 + r() * .09;
      const x = side < 2 ? lerp(X0, X1, t) : side === 2 ? X0 : X1, z = side < 2 ? (side ? Z0 : Z1) : lerp(Z0, Z1, t);
      P(statics, dod(), r() < .5 ? C.stone2 : '#8a8070', [x, y, z], [s, s * .8, s], [r(), r(), r()]);
    }
  }
  function decor() {
    const r = rng(7);
    // river banks: stones and reeds
    for (let z = Z0 + .2; z < Z1 - .1; z += .26) for (const side of [-1, 1]) {
      const bx = riverCX(z) + side * (riverHW(z) + .02);
      P(statics, dod(), r() < .5 ? C.stone : C.stone2, [bx, hAt(bx, z) - .01, z + r() * .15], [.05 + r() * .04, .04, .05 + r() * .04], [r(), r(), 0]);
      if (r() < .4) for (let k = 0; k < 3; k++) P(statics, box(), '#6f7f3a', [bx + side * .06 + (r() - .5) * .06, hAt(bx, z) + .1, z + r() * .2], [.012, .2 + r() * .1, .012], [(r() - .5) * .3, 0, (r() - .5) * .3]);
    }
    // the cypress wood, west of the farm, with a clearing for the shrine
    const [lx, lz] = at(LAY.lararium.x, LAY.lararium.y);
    for (let i = 0; i < 150; i++) {
      const x = lerp(X0 + .15, -ox - .5 - .05, r()), z = lerp(Z0 + 1.2, Z1 - .2, r());
      if (Math.hypot(x - lx, z - lz) < .55) continue;
      cypress(statics, x, hAt(x, z), z, .5 + r() * .45, .08 + r() * .05);
    }
    // hills to the north: pines, oaks, and a few cypresses
    for (let i = 0; i < 64; i++) {
      const x = lerp(X0 + .2, X1 - .2, r()), z = lerp(Z0 + .15, -oz - .5 - 2.2, r());
      if (Math.abs(x - riverCX(z)) < riverHW(z) + .25) continue;
      if (x > riverCX(z) && z > -oz - .5 - 3.2) continue; // leave room for the town
      const y = hAt(x, z), k = r();
      if (k < .35) umbrellaPine(statics, x, y, z, .7 + r() * .4); else if (k < .7) oak(statics, x, y, z, .8 + r() * .5, r()); else cypress(statics, x, y, z, .5 + r() * .3, .08);
    }
    // grass tufts and wildflowers off the farm
    for (let i = 0; i < 380; i++) {
      const x = lerp(X0 + .1, X1 - .1, r()), z = lerp(Z0 + .1, Z1 - .1, r());
      if (inGrid(x, z) && r() < .7) continue;
      if (Math.abs(x - riverCX(z)) < riverHW(z) + .1) continue;
      const y = hAt(x, z), parched = x + ox > dryX - .5 && z + oz > -.5;
      if (r() < .2) P(statics, ico(0), ['#f2d43a', '#e2453a', '#f6f1e4', '#b38ad0'][Math.floor(r() * 4)], [x, y + .04, z], .025);
      else for (let k = 0; k < 3; k++) P(statics, cone(3), parched ? '#a89a52' : (r() < .5 ? '#a2aa5a' : '#6f7f3a'), [x + (k - 1) * .03, y + .045, z], [.018, .09 + r() * .05, .018], [(k - 1) * .3, 0, 0]);
    }
    const [px, pz] = at(LAY.pergola.x, LAY.pergola.y); place(statics, BUILD.pergola(), px, hAt(px, pz), pz, LAY.pergola.ry);
  }
  terrain(); strata(); decor();
  const staticMesh = new THREE.Mesh(merge(statics), mat); staticMesh.castShadow = true; staticMesh.receiveShadow = true; scene.add(staticMesh);

  // river: a ribbon that follows the course, moved by summed sines
  const RS = 90, wpos = new Float32Array((RS + 1) * 3 * 3), wbase = [];
  const wgeo = new THREE.BufferGeometry();
  { const idx = [];
    for (let i = 0; i <= RS; i++) { const z = lerp(Z0, Z1, i / RS), cx = riverCX(z), hw = riverHW(z) + .04;
      for (let j = 0; j < 3; j++) { const x = cx + (j - 1) * hw; wbase.push([x, -.1, z]); wpos.set([x, -.1, z], (i * 3 + j) * 3); }
      if (i < RS) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 1, c2 = a + 3, d = a + 4; idx.push(a, c2, b, b, c2, d); } }
    wgeo.setAttribute('position', new THREE.BufferAttribute(wpos, 3)); wgeo.setIndex(idx); }
  const waterMat = patched(new THREE.MeshStandardMaterial({ color: C.water, roughness: .25, metalness: .05, flatShading: true, transparent: true, opacity: .9 }));
  const water = new THREE.Mesh(wgeo, waterMat); water.receiveShadow = true; scene.add(water);
  function stepWater(t) {
    for (let k = 0; k < wbase.length; k++) { const [x, y, z] = wbase[k]; wpos[k * 3 + 1] = y + Math.sin(t * 1.3 + z * 2.4 + x * 3) * .012 + Math.sin(t * 2.1 - z * 5.1) * .006; }
    wgeo.attributes.position.needsUpdate = true; wgeo.computeVertexNormals();
  }
  stepWater(0);
  // the town bridge
  { const L = [], [, bz] = at(0, LAY.townBridgeY), cx = riverCX(bz), hw = riverHW(bz) + .2;
    for (let i = 0; i < 9; i++) { const x = cx - hw + i * hw / 4, y = .02 + Math.sin((i / 8) * Math.PI) * .1; P(L, box(), i % 2 ? C.wood : C.wood2, [x, y, bz], [hw / 4, .04, .4]); }
    for (const z of [-.19, .19]) { P(L, box(), C.wood2, [cx, .22, bz + z], [hw * 2, .03, .03]); for (const x of [-hw, 0, hw]) P(L, box(), C.wood2, [cx + x * .9, .14, bz + z], [.03, .22, .03]); }
    const me = new THREE.Mesh(merge(L), mat); me.castShadow = me.receiveShadow = true; scene.add(me); }

  /* ----- overlays and per-tile pieces ----- */
  function stripeTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(30,30,20,.35)'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(30,30,20,.55)'; x.lineWidth = 7;
    for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function mosaicTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#c9a46a' : '#efe3c8'; x.fillRect(i * 8, j * 8, 8, 8); }
    x.strokeStyle = '#a8794a'; x.lineWidth = 6; x.strokeRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
  }
  function puffTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  }
  const quad = new THREE.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2);
  const shadeMat = patched(new THREE.MeshBasicMaterial({ map: stripeTex(), transparent: true, depthWrite: false }));
  const wetMat = patched(new THREE.MeshLambertMaterial({ color: '#3a8cf0', transparent: true, opacity: .38, depthWrite: false }));
  const mosaicMat = STD({ map: mosaicTex() });
  const selMat = new THREE.MeshBasicMaterial({ color: '#b4552d' });
  const hintMat = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending });
  const frameGeo = (() => { const L = []; for (const [x, z, w, d] of [[0, -.47, 1, .06], [0, .47, 1, .06], [-.47, 0, .06, 1], [.47, 0, .06, 1]]) P(L, box(), '#fff', [x, 0, z], [w, .03, d]); return merge(L); })();
  const glowGeo = new THREE.CircleGeometry(.4, 16).rotateX(-Math.PI / 2);
  const bedGeo = model('bed', () => { const L = []; P(L, box(), '#fff', [0, BED / 2 - .02, 0], [.92, BED + .04, .92]); return L; });
  const furrowGeo = model('furrows', () => { const L = []; for (const z of [-.25, 0, .25]) P(L, box(), '#fff', [0, BED + .01, z], [.8, .025, .06]); return L; });
  const bridgeGeo = model('bridge', () => { const L = [];
    for (let i = 0; i < 7; i++) { const x = -.45 + i * .15, y = .04 + Math.sin((i / 6) * Math.PI) * .08; P(L, box(), i % 2 ? C.wood : C.wood2, [x, y, 0], [.14, .04, .5]); }
    for (const z of [-.24, .24]) { P(L, box(), C.wood2, [0, .2, z], [1, .03, .03]); for (const x of [-.45, 0, .45]) P(L, box(), C.wood2, [x, .12, z], [.03, .2, .03]); }
    return L; });
  const soilMats = {}, soilMat = col => soilMats[col] || (soilMats[col] = STD({ color: col }));
  const furrowMats = {}, furrowMat = col => furrowMats[col] || (furrowMats[col] = STD({ color: new THREE.Color(col).multiplyScalar(.82) }));
  const richGeo = model('rich', () => { const L = [], r = rng(3); for (let i = 0; i < 14; i++) P(L, box(), '#fff', [(r() - .5) * .8, BED + .006, (r() - .5) * .8], [.05, .012, .05], [0, r() * 3, 0]); return L; });
  const richMat = STD({ color: C.soilRich });
  const pickGeo = new THREE.BoxGeometry(1, .3, 1).translate(0, .15, 0), pickMat = new THREE.MeshBasicMaterial({ visible: false });

  /* ----- buildings (placed freely; taps go to their scenery cell) ----- */
  const pickables = [], labelsFixed = [];
  function addBuilding(parts, x, y, ry, act, name) {
    const [wx, wz] = at(x, y), grp = new THREE.Group(); grp.position.set(wx, hAt(wx, wz), wz); grp.rotation.y = ry;
    const { base, glow } = mergeSplit(parts);
    if (base) { const me = new THREE.Mesh(base, mat); me.castShadow = me.receiveShadow = true; grp.add(me); }
    if (glow) grp.add(new THREE.Mesh(glow, glowM));
    if (act) { const pk = new THREE.Mesh(new THREE.BoxGeometry(.9, .8, .8).translate(0, .4, 0), pickMat); pk.userData.act = act; grp.add(pk); pickables.push(pk); }
    if (name) labelsFixed.push({ x, y: y + .42, h: 0, html: name, cls: 'yardname' });
    scene.add(grp); return grp;
  }
  addBuilding(BUILD.hut(), LAY.hut.x, LAY.hut.y, LAY.hut.ry, 'hut', scen('hut') && scen('hut').name);
  addBuilding(BUILD.horreum(), LAY.horreum.x, LAY.horreum.y, LAY.horreum.ry, 'horreum', scen('horreum') && scen('horreum').name);
  addBuilding(BUILD.lararium(), LAY.lararium.x, LAY.lararium.y, LAY.lararium.ry, 'lararium', scen('lararium') && scen('lararium').name);

  /* ----- the town across the river grows with renown ----- */
  const TOWN = [ // [minLevel, builder, x, y, ry, variant]
    [0, 'stall', 5.35, -1.05, -.15, .2], [0, 'stall', 5.95, -1.25, -.5, .8], [0, 'well', 6.05, -.75, 0], [0, 'house', 6.5, -1.95, .3, .3],
    [2, 'house', 5.15, -2.0, -.1, .6], [2, 'house', 5.75, -2.35, .2, .1], [3, 'bakery', 6.55, -1.0, -.4],
    [4, 'house', 4.75, -2.75, .25, .9], [4, 'stall', 5.45, -1.6, .1, .5], [5, 'temple', 6.3, -2.85, -.2],
    [6, 'house', 5.3, -3.25, 0, .4], [6, 'house', 7.0, -2.5, .5, .7], [7, 'basilica', 5.75, -3.6, 0],
  ];
  let townGrp = null, townLevel = -1;
  const TOWN_S = .72; // forced perspective: the town across the river is built smaller
  function haze(ge, k) { // fade vertex colours toward the sky, like distance does
    const a = ge.attributes.color.array, sky = new THREE.Color('#dfe6e2');
    for (let i = 0; i < a.length; i += 3) { a[i] += (sky.r - a[i]) * k; a[i + 1] += (sky.g - a[i + 1]) * k; a[i + 2] += (sky.b - a[i + 2]) * k; }
  }
  function buildTown(lvl) {
    if (lvl === townLevel) return; townLevel = lvl;
    if (townGrp) { scene.remove(townGrp); townGrp.traverse(o => { if (o.geometry) o.geometry.dispose(); const k = pickables.indexOf(o); if (k >= 0) pickables.splice(k, 1); }); }
    townGrp = new THREE.Group(); const parts = [];
    TOWN.forEach(([min, b, x, y, ry, v]) => { if (lvl < min) return; const [wx, wz] = at(x, y); place(parts, BUILD[b](v || 0), wx, hAt(wx, wz), wz, ry, (b === 'well' ? .75 : 1) * TOWN_S); });
    const [fx, fz] = at(LAY.forum.x + .3, LAY.forum.y - .3);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = (.35 + (i % 3) * .15) * TOWN_S; P(parts, box(), i % 2 ? C.stone : C.stone2, [fx + Math.cos(a) * rr, hAt(fx, fz) + .005, fz + Math.sin(a) * rr], [.16 * TOWN_S, .02, .16 * TOWN_S], [0, a, 0]); }
    const { base, glow } = mergeSplit(parts); haze(base, .18);
    const me = new THREE.Mesh(base, mat); me.castShadow = me.receiveShadow = true; townGrp.add(me);
    if (glow) townGrp.add(new THREE.Mesh(glow, glowM));
    const pk = new THREE.Mesh(new THREE.BoxGeometry(1.4, .8, 1).translate(0, .4, 0), pickMat); pk.userData.act = 'forum';
    const [px, pz] = at(LAY.forum.x + .3, LAY.forum.y - .1); pk.position.set(px, 0, pz); townGrp.add(pk); pickables.push(pk);
    scene.add(townGrp);
  }
  if (scen('forum')) labelsFixed.push({ x: LAY.forum.x + .3, y: LAY.forum.y + .45, h: 0, html: scen('forum').name, cls: 'yardname' });

  /* ----- v0.5: press, landing with barge, and keepsakes in the yard ----- */
  const KEEP = { herm: [2.45, .02, .1], sundial: [1.72, -.02, 0], fountain: [2.08, -.32, 0], flora: [.45, -.12, .3], minerva: [-.38, 1.72, .7], canem: [1.6, .3, 0] };
  let exGrp = null, exKey = '', bargeMesh = null;
  function buildExtras() {
    const S = V.state, B = S.barge, load = B ? B.lines.reduce((a, l) => a + Math.min(1, l.have / l.need), 0) / B.lines.length : 0, step = Math.ceil(load * 7) / 7;
    const key = [!!S.press, B ? B.state + step : '', (S.keepsakes || []).join()].join('|'); if (key === exKey) return; exKey = key;
    if (exGrp) { scene.remove(exGrp); exGrp.traverse(o => { if (o.geometry) o.geometry.dispose(); const k = pickables.indexOf(o); if (k >= 0) pickables.splice(k, 1); }); }
    exGrp = new THREE.Group(); bargeMesh = null; const parts = [];
    const put = (b, x, y, ry, s = 1) => { const [wx, wz] = at(x, y); place(parts, BUILD[b](), wx, hAt(wx, wz), wz, ry, s); };
    if (S.press) put('press', -.28, .2, .35, 1);
    for (const id of S.keepsakes || []) if (KEEP[id]) put(id, ...KEEP[id], 1.15);
    if (B) {
      const [, wz] = at(0, LAY.landingY), cx = riverCX(wz), hw = riverHW(wz);
      place(parts, BUILD.dock(), cx - hw + .06, -.02, wz, 0, 1);
      if (B.state === 'docked') { bargeMesh = new THREE.Mesh(merge(BUILD.barge(step)), mat); bargeMesh.castShadow = bargeMesh.receiveShadow = true; bargeMesh.position.set(cx + .1, -.1, wz); bargeMesh.scale.setScalar(.86); exGrp.add(bargeMesh); }
      const pk = new THREE.Mesh(new THREE.BoxGeometry(.8, .6, .95).translate(0, .3, 0), pickMat); pk.position.set(cx, -.1, wz); pk.userData.act = 'landing'; exGrp.add(pk); pickables.push(pk);
      if (!labelsFixed.some(l => l.id === 'landing')) labelsFixed.push({ id: 'landing', x: wzToX(cx) + .08, y: LAY.landingY + .5, h: 0, html: scen('landing') ? scen('landing').name : 'Landing', cls: 'yardname' });
    }
    if (parts.length) { const me = new THREE.Mesh(merge(parts), mat); me.castShadow = me.receiveShadow = true; exGrp.add(me); }
    scene.add(exGrp); placeLabels(); dirty = true;
  }
  const wzToX = wx => wx + ox;

  /* ----- fence round the land you farm, with a gap where visitors wait ----- */
  let fenceMesh = null, fenceKey = '';
  function buildFence(owned) {
    const key = [...owned].sort().join(';'); if (key === fenceKey) return; fenceKey = key;
    if (fenceMesh) { scene.remove(fenceMesh); fenceMesh.geometry.dispose(); fenceMesh = null; }
    const L = [], r = rng(99);
    for (const k of owned) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        if (owned.has((x + dx) + ',' + (y + dy))) continue;
        if (dy === -1 && x === LAY.gap.x && y - .5 === LAY.gap.y) continue; // the gap
        const [wx, wz] = at(x, y), ex = wx + dx * .5, ez = wz + dy * .5;
        if (dx) wattle(L, ex, ez - .5, ex, ez + .5, r); else wattle(L, ex - .5, ez, ex + .5, ez, r);
      }
    }
    if (!L.length) return;
    fenceMesh = new THREE.Mesh(merge(L), mat); fenceMesh.castShadow = fenceMesh.receiveShadow = true; scene.add(fenceMesh);
  }
  // visitors wait at the gap; tapping them (or the gap) shows their wax tablets
  let visGrp = null, visCount = -1;
  function buildVisitors(n) {
    if (n === visCount) return; visCount = n;
    if (visGrp) { scene.remove(visGrp); visGrp.traverse(o => { const k = pickables.indexOf(o); if (k >= 0) pickables.splice(k, 1); }); }
    visGrp = new THREE.Group(); const [gx, gz] = at(LAY.gap.x, LAY.gap.y);
    const parts = []; P(parts, box(), C.stone2, [0, .01, 0], [.34, .02, .2]);
    const k = Math.min(3, n);
    const me = new THREE.Mesh(merge(parts), mat); me.castShadow = true; visGrp.add(me);
    const pk = new THREE.Mesh(new THREE.BoxGeometry(.7, .5, .5).translate(0, .25, -.1), pickMat); pk.userData.act = 'gate'; visGrp.add(pk); pickables.push(pk);
    visGrp.position.set(gx, 0, gz); scene.add(visGrp);
  }

  /* ----- mist over land you don't own: puffs drift above it ----- */
  const puffMat = new THREE.SpriteMaterial({ map: puffTex(), color: '#f2f4f0', transparent: true, depthWrite: false, opacity: .5 });
  const puffs = [];
  for (let i = 0; i < W * H; i++) { const s = new THREE.Sprite(puffMat.clone()); s.visible = false; s.scale.set(1.2, .65, 1); scene.add(s); puffs.push(s); }

  /* ----- cells (read from the emoji grid) ----- */
  const cells = [];
  function readCell(el, i) {
    const c = el.classList, x = i % W, y = (i / W) | 0;
    const kind = c.contains('river') ? (c.contains('bridge') ? 'bridge' : 'river') : c.contains('grove') ? 'grove' : c.contains('yard') ? 'yard'
      : c.contains('sign') ? 'sign' : c.contains('tile') ? 'tile' : 'land';
    const d = { el, i, x, y, kind, sel: c.contains('sel'), hint: c.contains('hint') };
    if (kind === 'sign') d.cost = (el.textContent || '').trim();
    if (kind === 'tile') {
      const t = V.state.tiles[el.dataset.key] || {}, N = CONFIG.ticksPerCrop;
      Object.assign(d, { key: el.dataset.key, parched: parchedX(x) || (wxNow === 'heat' && !c.contains('wet')), wet: c.contains('wet'), shade: c.contains('shade'), rich: c.contains('rich'), mosaic: c.contains('mosaic'), well: !!t.well,
        crop: t.crop || null, old: !!t.old, ripe: !!t.crop && t.ticks >= N, stage: !t.crop ? -1 : t.ticks >= N ? 2 : t.ticks < N / 3 ? 0 : 1 });
      const pb = el.querySelector('.pbar'), tk = el.querySelector('.tick');
      d.lab = (pb ? pb.outerHTML : '') + (tk ? `<span>${tk.textContent}</span>` : '');
    }
    shadeCells[d.i] = d.shade ? 1 : 0;
    d.sig = [kind, d.parched, d.wet, d.shade, d.rich, d.mosaic, d.well, d.crop, d.stage, d.old, d.sel, d.hint].join('|');
    return d;
  }
  function buildCell(d) {
    const grp = new THREE.Group(); const [px, pz] = at(d.x, d.y); grp.position.set(px, 0, pz);
    const add = (geo, m, o = {}) => { const me = new THREE.Mesh(geo, m); me.castShadow = o.cast !== false; me.receiveShadow = true; me.userData.cell = d.i; if (o.y) me.position.y = o.y; if (o.ry) me.rotation.y = o.ry; grp.add(me); return me; };
    const info = { sway: null, glow: null, hint: null };
    const v = (d.x * 7 + d.y * 3) % 3;
    switch (d.kind) {
      case 'bridge': { const me = add(bridgeGeo, mat, { y: -.02 }); me.position.x = riverCX(pz) - px; break; }
      case 'grove': { const L = []; cypress(L, -.18, 0, -.1, .9 + v * .1, .13); cypress(L, .2, 0, .22, .7, .11); if (d.y % 2) cypress(L, -.25, 0, .3, .6, .09); add(model('grove' + v + (d.y % 2), () => L), mat); break; }
      case 'sign': add(model('b:sign', BUILD.sign), mat, { ry: -.3, y: hAt(px, pz) }); break;
      case 'tile': {
        const soil = d.wet ? C.soilWet : d.parched ? C.soilParched : C.soilDry;
        add(bedGeo, d.mosaic ? mosaicMat : soilMat(soil), { cast: false });
        if (!d.mosaic) add(furrowGeo, furrowMat(soil), { cast: false });
        if (d.rich) add(richGeo, richMat, { cast: false });
        if (d.wet) add(quad, wetMat, { y: BED + .02, cast: false }).renderOrder = 2;
        if (d.well) add(model('b:well', BUILD.well), mat, { y: BED });
        if (d.crop) {
          const piv = new THREE.Group(); piv.position.y = BED; grp.add(piv);
          const me = new THREE.Mesh(cropGeo(d.crop, d.stage, v, d.old), mat); me.castShadow = true; me.userData.cell = d.i; piv.add(me);
          info.sway = piv; info.tree = CONFIG.crops[d.crop] && CONFIG.crops[d.crop].type === 'tree';
          if (d.ripe) info.glow = add(glowGeo, glowMat.clone(), { y: BED + .03, cast: false });
        }
        if (d.sel) add(frameGeo, selMat, { y: BED + .02, cast: false });
        else if (d.hint) info.hint = add(frameGeo, hintMat, { y: BED + .02, cast: false });
        break;
      }
    }
    if (d.kind === 'tile' || d.kind === 'sign') { const pick = new THREE.Mesh(pickGeo, pickMat); pick.userData.cell = d.i; grp.add(pick); }
    return Object.assign(info, { group: grp });
  }

  /* ----- labels (HTML on top of the canvas) ----- */
  const labEls = [];
  function labelFor(d) {
    if (d.kind === 'sign') return { cls: 'cost', html: d.cost + ' as', x: d.x, y: d.y + .05, h: .62 };
    if (d.kind === 'tile' && d.lab) return { cls: 'tilelab', html: d.lab, x: d.x, y: d.y + .4, h: BED };
    return null;
  }
  const _v = new THREE.Vector3();
  function placeLabels() {
    const w = host.clientWidth, h = host.clientHeight;
    const tw = (() => { _v.set(-.5, 0, 0).project(camera); const a = _v.x; _v.set(.5, 0, 0).project(camera); return (_v.x - a) / 2 * w; })();
    const all = cells.map(c => c && c.lab).concat(labelsFixed);
    all.forEach((L, i) => {
      const el = labEls[i];
      if (!L) { if (el) el.style.display = 'none'; return; }
      let e = el; if (!e) { e = labEls[i] = document.createElement('div'); labs.appendChild(e); }
      e.style.display = '';
      if (e.className !== 'f3-lab ' + L.cls) e.className = 'f3-lab ' + L.cls;
      if (e._html !== L.html) { e.innerHTML = L.html; e._html = L.html; }
      const [px, pz] = at(L.x, L.y); _v.set(px, L.h + (L.cls === 'yardname' ? hAt(px, pz) : 0), pz).project(camera);
      e.style.left = ((_v.x + 1) / 2 * w).toFixed(1) + 'px'; e.style.top = ((1 - _v.y) / 2 * h).toFixed(1) + 'px';
      e.style.width = L.cls === 'tilelab' ? (tw * .8).toFixed(1) + 'px' : '';
    });
    for (let i = all.length; i < labEls.length; i++) labEls[i].style.display = 'none';
  }

  /* ----- sync from the emoji grid ----- */
  let lastInv = {}, lastHarvest = null, synced = false;
  function sync() {
    const els = field.children;
    if (!els.length) return;
    const owned = new Set(), locked = new Set();
    for (let i = 0; i < els.length; i++) {
      const d = readCell(els[i], i), old = cells[i];
      if (d.kind === 'tile') owned.add(d.x + ',' + d.y);
      if (d.kind === 'land' || d.kind === 'sign') locked.add(i);
      if (old && old.sig === d.sig) { old.lab = labelFor(d); continue; }
      if (old) {
        scene.remove(old.group);
        if (old.crop && old.ripe && !d.crop) { burst(i, old.crop); lastHarvest = i; }
      }
      const built = buildCell(d); scene.add(built.group);
      cells[i] = Object.assign(built, { sig: d.sig, kind: d.kind, x: d.x, y: d.y, crop: d.crop, ripe: d.ripe, lab: labelFor(d), phase: (d.x * 1.7 + d.y * 2.3) });
    }
    // pickables: buildings keep theirs; cells are refreshed
    for (let k = pickables.length - 1; k >= 0; k--) if (pickables[k].userData.cell !== undefined) pickables.splice(k, 1);
    cells.forEach(c => c && c.group.traverse(o => { if (o.isMesh && o.userData.cell !== undefined) pickables.push(o); }));
    for (let i = 0; i < W * H; i++) { lockGoal[i] = locked.has(i) ? 1 : 0; if (!synced) lockCur[i] = lockGoal[i]; }
    buildFence(owned);
    buildTown(typeof V.level === 'function' ? V.level(V.state) : 1);
    buildVisitors((V.state.slots || []).filter(s => s && s.order).length);
    buildExtras();
    const inv = V.state.inv || {};
    for (const [id, q] of Object.entries(inv)) { const it = V.ITEMS[id];
      if (it && (it.kind === 'wildlife' || it.kind === 'omen') && q > (lastInv[id] || 0) && synced) critter(id, lastHarvest); }
    lastInv = Object.assign({}, inv); synced = true;
    buildShade(); stepLock(1); reframe(); placeLabels(); dirty = true;
  }
  let shadeKey = '';
  function buildShade() {
    const key = shadeCells.join(''); if (key === shadeKey) return; shadeKey = key;
    shadeData.fill(0);
    const mark = (sx, sy) => { if (sx < 0 || sy < 0 || sx >= SW || sy >= SH) return; const k = (sy * SW + sx) * 4; shadeData[k] = shadeData[k + 1] = shadeData[k + 2] = 255; shadeData[k + 3] = 255; };
    const S = V.state, src = (x, y) => { try { return groveAt(x, y) || isTree(tileAt(S, x, y)); } catch (e) { return false; } };
    for (let i = 0; i < W * H; i++) { if (!shadeCells[i]) continue;
      const x = i % W, y = (i / W) | 0;
      mark(2 * x, 2 * y); mark(2 * x + 1, 2 * y); mark(2 * x, 2 * y + 1); mark(2 * x + 1, 2 * y + 1);
      for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0]]) { if (!src(x + dx, y + dy)) continue; // the near half of the source
        const bx = 2 * (x + dx), by = 2 * (y + dy);
        if (dy) { mark(bx, by); mark(bx + 1, by); } else if (dx < 0) { mark(bx + 1, by); mark(bx + 1, by + 1); mark(bx, by); mark(bx, by + 1); } else { mark(bx, by); mark(bx, by + 1); }
      }
    }
    shadeTex.needsUpdate = true; dirty = true;
  }
  function stepLock(dt) { // ease mist in and out: a plot that becomes yours clears over about 1.5 s
    let changed = false;
    for (let i = 0; i < W * H; i++) {
      const g2 = lockGoal[i], c0 = lockCur[i];
      if (c0 !== g2) { lockCur[i] = Math.abs(g2 - c0) < .01 ? g2 : c0 + (g2 - c0) * Math.min(1, dt * 2.2); }
      const ti = i * 4, val = Math.round(lockCur[i] * 255); // texture row y = grid row y
      if (lockData[ti] !== val) { lockData[ti] = lockData[ti + 1] = lockData[ti + 2] = val; lockData[ti + 3] = 255; changed = true; }
      const p = puffs[i];
      p.visible = lockCur[i] > .02; p.material.opacity = .45 * lockCur[i];
      if (p.visible && !p.userData.set) { const [px, pz] = at(i % W, (i / W) | 0); p.userData.set = true; p.userData.ph = hash2(i, 3) * 6.28; p.userData.bx = px; p.position.set(px, .25, pz); }
    }
    if (changed) { lockTex.needsUpdate = true; dirty = true; }
    return changed;
  }

  /* ----- effects ----- */
  const fx = [];
  const bitGeo = new THREE.BoxGeometry(.05, .05, .05);
  function burst(i, crop) {
    const [px, pz] = at(i % W, (i / W) | 0), tint = (V.ART.tint && V.ART.tint[crop]) || '#ffd34d';
    for (let k = 0, n = fx.length > 60 ? 4 : 14; k < n; k++) { // a whole-field harvest stays light on phones
      const m = new THREE.Mesh(bitGeo, new THREE.MeshBasicMaterial({ color: k % 3 ? tint : '#ffd34d', transparent: true }));
      m.position.set(px, .3, pz); scene.add(m);
      const a = Math.random() * 6.28, sp = .6 + Math.random() * .8;
      fx.push({ m, t: 0, life: .8, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 1.6 + Math.random(), kind: 'bit' });
    }
  }
  function critter(id, i) {
    if (i == null) { const owned = cells.map((c, k) => c && c.kind === 'tile' ? k : -1).filter(k => k >= 0); i = owned[(Math.random() * owned.length) | 0]; }
    if (i == null) return;
    const [px, pz] = at(i % W, (i / W) | 0);
    const m = new THREE.Mesh(critterGeo(id), mat); m.castShadow = true;
    m.position.set(px + .25, BED, pz + .2); m.rotation.y = Math.random() * 6.28; scene.add(m);
    fx.push({ m, t: 0, life: 3.2, kind: 'critter', bx: m.position.x, bz: m.position.z, fly: ['sparrow', 'bee', 'swarm', 'cicada', 'owl', 'woodpecker'].includes(id) });
  }
  function stepFx(dt) {
    for (let k = fx.length - 1; k >= 0; k--) {
      const f = fx[k]; f.t += dt; const u = f.t / f.life;
      if (f.kind === 'bit') { f.vy -= 5 * dt; f.m.position.x += f.vx * dt; f.m.position.z += f.vz * dt; f.m.position.y += f.vy * dt; f.m.rotation.x += dt * 8; f.m.material.opacity = 1 - u; }
      else {
        const s = u < .12 ? u / .12 : u > .85 ? (1 - u) / .15 : 1; f.m.scale.setScalar(Math.max(.01, s) * 1.4);
        if (f.fly) { f.m.position.y = BED + .05 + Math.abs(Math.sin(f.t * 6)) * .06 + (u > .7 ? (u - .7) * 3 : 0); f.m.position.x = f.bx + (u > .7 ? (u - .7) * 2 : 0); }
        else f.m.position.z = f.bz + u * .1;
      }
      if (u >= 1) { scene.remove(f.m); if (f.kind === 'bit') f.m.material.dispose(); fx.splice(k, 1); }
    }
  }

  /* ----- light presets, blended by the local clock ----- */
  const PRE = {
    night:  { bg: '#3a4668', sun: '#b4c2ee', sunI: 1.5, sky: '#8494c8', gnd: '#44465c', hemiI: 1.75, glow: 1,   pos: [-.3, 1, .6] },
    dawn:   { bg: '#ead2c0', sun: '#ffa868', sunI: 2.0, sky: '#d8d0d8', gnd: '#6a5a4a', hemiI: 1.2, glow: .15, pos: [-.55, .5, .6] },
    day:    { bg: '#dfe6e2', sun: '#fff4e2', sunI: 2.6, sky: '#e3ecee', gnd: '#8c8a6c', hemiI: 1.3, glow: 0,   pos: [-.5, 1, .55] },
    golden: { bg: '#efdcb8', sun: '#ffc070', sunI: 3.0, sky: '#e8dcc0', gnd: '#7a6a4a', hemiI: 1.0, glow: .3,  pos: [-1, .5, .45] },
    dusk:   { bg: '#9a7f92', sun: '#ff9a6a', sunI: 1.6, sky: '#9a8cac', gnd: '#4a3e4a', hemiI: 1.2, glow: .62, pos: [-1, .25, .4] },
  };
  const KEYS = [[0, 'night'], [5, 'night'], [6.3, 'dawn'], [8.5, 'day'], [16, 'day'], [17.8, 'golden'], [19.3, 'dusk'], [20.8, 'night'], [24, 'night']];
  const MIST = [[0, .55], [5, .7], [7, .8], [9, .35], [10.5, 0], [19.5, 0], [21, .25], [24, .55]];
  let pinnedHour = null, mistOverride = null, glowNow = 0, wxOverride = null, wxNow = 'clear';
  const readWeather = () => { if (wxOverride) return wxOverride; try { return (V.weather && V.weather()) || 'clear'; } catch (e) { return 'clear'; } };
  const _sunDir = new THREE.Vector3(7, 20, 11);
  const ca = new THREE.Color(), cb = new THREE.Color(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  function applyLight() {
    const now = new Date(), h = pinnedHour ?? now.getHours() + now.getMinutes() / 60;
    let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] <= h) k++;
    const A = PRE[KEYS[k][1]], B = PRE[KEYS[k + 1][1]], u = smooth(KEYS[k][0], KEYS[k + 1][0], h);
    const mix = (a, b, out) => out.copy(ca.set(a)).lerp(cb.set(b), u);
    mix(A.sun, B.sun, sun.color); sun.intensity = lerp(A.sunI, B.sunI, u);
    mix(A.sky, B.sky, hemi.color); mix(A.gnd, B.gnd, hemi.groundColor); hemi.intensity = lerp(A.hemiI, B.hemiI, u);
    mix(A.bg, B.bg, scene.background);
    _sunDir.copy(va.fromArray(A.pos).lerp(vb.fromArray(B.pos), u)).normalize().multiplyScalar(20); sun.position.copy(cam.look).add(_sunDir); sun.target.position.copy(cam.look);
    glowNow = lerp(A.glow, B.glow, u);
    const wx = readWeather(); if (wx !== wxNow) { wxNow = wx; rain.visible = wx === 'rain'; if (running) setTimeout(sync, 0); }
    if (wxNow === 'rain') { // overcast: soft grey light, no hard shadows, lamps lit early
      sun.intensity *= .3; sun.color.lerp(cb.set('#c8d0d8'), .6); hemi.color.lerp(cb.set('#b8c2cc'), .5); hemi.intensity *= .95;
      scene.background.lerp(cb.set('#8e99a2'), .65); glowNow = Math.max(glowNow, .25);
    } else if (wxNow === 'heat') { // heat: warm white glare, bleached sky
      sun.color.lerp(cb.set('#ffd9a0'), .45); sun.intensity *= 1.15; hemi.groundColor.lerp(cb.set('#b08a50'), .5);
      scene.background.lerp(cb.set('#f1dcb0'), .6);
    }
    glowM.emissiveIntensity = glowNow * 1.6;
    lamps.forEach(l => { l.intensity = glowNow * 3.5; });
    let m = 0; for (let i = 0; i < MIST.length - 1; i++) if (h >= MIST[i][0] && h <= MIST[i + 1][0]) m = lerp(MIST[i][1], MIST[i + 1][1], smooth(MIST[i][0], MIST[i + 1][0], h));
    U.uHeat.value = wxNow === 'heat' ? 1 : 0;
    U.uMist.value = mistOverride ?? (wxNow === 'rain' ? Math.max(m, .3) : wxNow === 'heat' ? m * .3 : m);
    U.uMistColor.value.copy(scene.background).lerp(cb.set('#f4f6f4'), .7 * (1 - glowNow));
    puffs.forEach(p => p.material.color.copy(U.uMistColor.value));
    host.style.background = '#' + scene.background.getHexString();
    dirty = true;
  }

  /* ----- camera: orthographic, north up, frames the land you farm ----- */
  const ELEV = 42 * Math.PI / 180, DIR = new THREE.Vector3(0, Math.sin(ELEV), Math.cos(ELEV));
  const cam = { look: new THREE.Vector3(), size: 4, goalLook: new THREE.Vector3(), goalSize: 4, key: '', snap: true };
  let moving = false;
  function focusPts() {
    const pts = [];
    cells.forEach(cl => { if (cl && (cl.kind === 'tile' || cl.kind === 'sign')) { const [x, z] = at(cl.x, cl.y); pts.push([x - .6, 0, z - .6], [x + .6, 0, z + .6]); } });
    for (const id of ['hut', 'horreum', 'lararium']) { const [x, z] = at(LAY[id].x, LAY[id].y); pts.push([x - .45, .75, z - .4], [x + .45, 0, z + .45]); }
    const [fx, fz] = at(LAY.forum.x, LAY.forum.y); pts.push([fx + .95, .55, fz - .2], [fx + .95, 0, fz + .3]);
    return pts;
  }
  function fit(force) {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const pts = focusPts(); if (!pts.length) return;
    const key = pts.map(p => p.map(v => v.toFixed(2)).join()).join(';') + w + 'x' + h;
    if (key === cam.key && !force) return; cam.key = key;
    // put the points on the camera plane, then centre and size the view on them
    camera.position.copy(DIR).multiplyScalar(30); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const inv = camera.matrixWorldInverse; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of pts) { _v.set(p[0], p[1], p[2]).applyMatrix4(inv); x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y); }
    const aspect = w / h, halfW = (X1 - X0) / 2 - .15;
    // never show past the east/west edge of the land on wide screens (north-up: screen x = world x)
    const size = Math.min(Math.max((x1 - x0) / 2 / aspect, (y1 - y0) / 2) * 1.16, halfW / aspect);
    const cx = Math.min(Math.max((x0 + x1) / 2, X0 + .15 + size * aspect), X1 - .15 - size * aspect);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    cam.goalLook.set(0, 0, 0).addScaledVector(right, cx).addScaledVector(up, (y0 + y1) / 2);
    cam.goalSize = size;
    if (cam.snap || reduceMotion || !synced) { cam.look.copy(cam.goalLook); cam.size = cam.goalSize; if (synced) cam.snap = false; }
    moving = true; applyCam(); dirty = true;
  }
  function applyCam() {
    const w = host.clientWidth, h = host.clientHeight, a = w / h || 1;
    camera.left = -cam.size * a; camera.right = cam.size * a; camera.top = cam.size; camera.bottom = -cam.size;
    camera.position.copy(cam.look).addScaledVector(DIR, 30); camera.lookAt(cam.look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const sc = sun.shadow.camera, R = cam.size * Math.max(1, a) * 1.25; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix();
    sun.target.position.copy(cam.look); sun.position.copy(cam.look).add(_sunDir);
  }
  function stepCamera(dt) {
    if (!moving) return;
    const k = 1 - Math.exp(-dt * 4);
    cam.look.lerp(cam.goalLook, k); cam.size += (cam.goalSize - cam.size) * k;
    if (cam.look.distanceToSquared(cam.goalLook) < 1e-6 && Math.abs(cam.size - cam.goalSize) < 1e-3) { cam.look.copy(cam.goalLook); cam.size = cam.goalSize; moving = false; }
    applyCam(); placeLabels(); dirty = true;
  }
  const reframe = () => fit(false);
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.snap = true; fit(true); placeLabels(); dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  /* ----- picking: a tap clicks the matching emoji-grid cell ----- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BED);
  function targetAt(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    if (hits.length) { const u = hits[0].object.userData; if (u.dog) { if (ev.type === 'click') dog.tap(); return null; } return u.act ? scenIndex(u.act) : u.cell; }
    if (ray.ray.intersectPlane(groundPlane, hit)) { const x = Math.round(hit.x + ox), y = Math.round(hit.z + oz); if (x >= 0 && x < W && y >= 0 && y < H) return y * W + x; }
    return null;
  }
  const clickable = i => { const el = i != null && field.children[i]; return el && (el.matches('[data-act]') ? el : el.querySelector('[data-act]')); };
  renderer.domElement.addEventListener('click', ev => { const el = clickable(targetAt(ev)); if (el) el.click(); });
  renderer.domElement.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') renderer.domElement.style.cursor = clickable(targetAt(ev)) ? 'pointer' : 'default'; });

  /* ----- Ferox, the farm dog: charm only, no rules ----- */
  const dog = (() => {
    const FUR = '#b07a44', BACK = '#8a5a32', CREAM = '#efe2c8', DARK = '#2b2116';
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const mk = (parts) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; return m; };
    let L = [];
    P(L, sph(10, 7), FUR, [0, 0, 0], [.055, .05, .1]);           // body
    P(L, sph(8, 6), BACK, [0, .022, -.01], [.045, .03, .085]);   // darker saddle
    P(L, sph(8, 6), CREAM, [0, -.012, .06], [.04, .04, .045]);   // chest
    body.add(mk(L));
    const head = new THREE.Group(); head.position.set(0, .045, .095); body.add(head);
    L = [];
    P(L, sph(9, 7), FUR, [0, .015, 0], [.04, .038, .042]);
    P(L, sph(8, 6), CREAM, [0, 0, .04], [.022, .02, .032]);      // muzzle
    P(L, sph(6, 5), DARK, [0, .008, .07], .009);                  // nose
    P(L, coneS(8), BACK, [-.025, .055, -.005], [.014, .035, .012], [0, 0, .25]);  // ears
    P(L, coneS(8), BACK, [.025, .055, -.005], [.014, .035, .012], [0, 0, -.25]);
    P(L, sph(6, 5), DARK, [-.016, .025, .035], .006); P(L, sph(6, 5), DARK, [.016, .025, .035], .006); // eyes
    head.add(mk(L));
    const legs = [];
    for (const [lx, lz] of [[-.03, .06], [.03, .06], [-.03, -.06], [.03, -.06]]) {
      const g = new THREE.Group(); g.position.set(lx, -.02, lz); body.add(g);
      L = []; P(L, cylS(8), lz > 0 ? CREAM : FUR, [0, -.04, 0], [.013, .08, .013]); P(L, sph(6, 5), CREAM, [0, -.08, .006], [.015, .01, .02]);
      g.add(mk(L)); legs.push(g);
    }
    const tail = new THREE.Group(); tail.position.set(0, .03, -.095); body.add(tail);
    L = []; P(L, coneS(8), FUR, [0, .035, -.01], [.012, .08, .012], [-.5, 0, 0]); tail.add(mk(L));
    const pick = new THREE.Mesh(new THREE.BoxGeometry(.24, .2, .3).translate(0, .02, 0), pickMat); pick.userData.dog = true; body.add(pick);
    root.scale.setScalar(1.15);
    scene.add(root);

    // waypoints in grid coords; edges keep the dog off the buildings
    const N = { porch: [1.15, .16], yard: [2.05, -.18], gap: [2.0, .3], path: [2.85, -.72], bridge: [3.35, -1.0], north: [2.05, -1.2], west: [.35, -.05], nap: [.05, .8] };
    const E = { porch: ['yard', 'west'], yard: ['porch', 'gap', 'path', 'north'], gap: ['yard'], path: ['yard', 'bridge', 'north'], bridge: ['path'], north: ['yard', 'path'], west: ['porch', 'nap'], nap: ['west'] };
    const wp = k => { const [x, z] = at(N[k][0], N[k][1]); return new THREE.Vector3(x, hAt(x, z), z); };
    function route(a, b) { const prev = { [a]: null }, q = [a]; while (q.length) { const k = q.shift(); if (k === b) break; for (const n of E[k]) if (!(n in prev)) { prev[n] = k; q.push(n); } }
      const out = []; for (let k = b; k && k !== a; k = prev[k]) out.unshift(k); return out; }
    const st = { node: 'porch', path: [], pose: 'stand', wait: 2, goal: null, visitor: 0, wag: 0, sitFor: 0, lastVis: 0 };
    const p0 = wp('porch'); root.position.copy(p0);
    let poseK = 0, phase = 0;
    function goal(h, wx) {
      if (h >= 21 || h < 6) return ['porch', 'sleep'];
      if (wx === 'rain') return ['porch', 'lie'];
      if (st.visitor > 0) return ['gap', 'sit'];
      if (h >= 11.5 && h < (wx === 'heat' ? 17 : 14.5)) return ['nap', 'lie'];
      return null;
    }
    function step(dt, t, h, visitors, wx) {
      if (visitors > st.lastVis) st.visitor = 25; st.lastVis = visitors; if (st.visitor > 0) st.visitor -= dt;
      const g = goal(h, wx);
      if (!st.path.length) {
        if (g && st.node !== g[0]) st.path = route(st.node, g[0]);
        else if (g) st.pose = st.sitFor > 0 ? 'sit' : g[1];
        else if ((st.wait -= dt) <= 0) { const ns = E[st.node]; st.path = [ns[Math.floor(Math.random() * ns.length)]]; st.wait = 3 + Math.random() * 6; }
        else st.pose = st.sitFor > 0 || st.wait > 4 ? 'sit' : 'stand';
      }
      if (st.path.length) {
        const tgt = wp(st.path[0]), d = tgt.clone().sub(root.position); d.y = 0; const dist = d.length();
        st.pose = 'walk';
        if (dist < .03 || reduceMotion) { root.position.copy(tgt); st.node = st.path.shift(); }
        else {
          const sp = Math.min(dist, .5 * dt); d.normalize(); root.position.addScaledVector(d, sp); root.position.y = hAt(root.position.x, root.position.z);
          const ang = Math.atan2(d.x, d.z); let da = ang - root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); root.rotation.y += da * Math.min(1, dt * 8);
        }
      }
      if (st.sitFor > 0) st.sitFor -= dt; if (st.wag > 0) st.wag -= dt;
      // poses
      const walk = st.pose === 'walk', sit = st.pose === 'sit', lie = st.pose === 'lie' || st.pose === 'sleep';
      phase += dt * (walk ? 14 : 0);
      legs.forEach((g, i) => { const front = i < 2, sw = walk ? Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * .6 : 0;
        g.rotation.x = lie ? (front ? -1.4 : 1.4) : sit && !front ? -1.2 : sw; });
      body.rotation.x = sit ? -.45 : 0; body.position.y = .1 + (lie ? -.06 : sit ? -.025 : 0) + (walk ? Math.abs(Math.sin(phase)) * .008 : 0);
      head.rotation.x = st.pose === 'sleep' ? .5 : sit ? .45 : walk ? .05 * Math.sin(phase * .5) : Math.sin(t * .7) * .08;
      head.rotation.y = !walk && !lie ? Math.sin(t * .4) * .4 : 0;
      tail.rotation.y = st.wag > 0 ? Math.sin(t * 22) * .7 : st.pose === 'sleep' ? 0 : Math.sin(t * 3) * .15;
      tail.rotation.x = st.wag > 0 ? -.3 : lie ? .6 : 0;
    }
    return { step, pick, get st() { return st; }, tap() { st.wag = 2.5; st.sitFor = 2.5; st.path = []; st.pose = 'sit'; } };
  })();
  pickables.push(dog.pick);

  /* ----- rain: streaks that fall through the view while it rains ----- */
  const RN = 700, rainPos = new Float32Array(RN * 6), rainSeed = new Float32Array(RN * 3);
  for (let i = 0; i < RN; i++) { rainSeed[i * 3] = Math.random(); rainSeed[i * 3 + 1] = Math.random(); rainSeed[i * 3 + 2] = Math.random(); }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#dde6ee', transparent: true, opacity: .5, depthWrite: false }));
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 5; scene.add(rain);
  function stepRain(t) {
    const a = renderer.domElement.clientWidth / (renderer.domElement.clientHeight || 1), sx = cam.size * a * 1.3, sz = cam.size * 2.2, top = 3;
    for (let i = 0; i < RN; i++) {
      const fall = (rainSeed[i * 3 + 2] + t * (.9 + rainSeed[i * 3 + 2] * .3)) % 1, x = cam.look.x + (rainSeed[i * 3] - .5) * 2 * sx, z = cam.look.z + (rainSeed[i * 3 + 1] - .5) * 2 * sz;
      const y = top * (1 - fall), k = i * 6;
      rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z; rainPos[k + 3] = x - .02; rainPos[k + 4] = y - .16; rainPos[k + 5] = z + .03;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  /* ----- loop ----- */
  let dirty = true, raf = 0, last = performance.now(), running = false, lightTimer = 0;
  const clock0 = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000);
    if (now - last < 32 && !fx.length && !moving) return;
    last = now;
    const t = (now - clock0) / 1000;
    if (!reduceMotion) {
      U.uTime.value = t; stepWater(t);
      if (bargeMesh) { bargeMesh.position.y = -.1 + Math.sin(t * 1.1) * .012; bargeMesh.rotation.z = Math.sin(t * .8) * .02; }
      for (const c of cells) if (c && c.sway) { const amp = c.tree ? .012 : .035; c.sway.rotation.z = Math.sin(t * 1.3 + c.phase) * amp; c.sway.rotation.x = Math.sin(t * .9 + c.phase * 1.3) * amp * .6; }
      puffs.forEach(p => { if (p.visible) { p.position.x = p.userData.bx + Math.sin(t * .25 + p.userData.ph) * .12; p.position.y = .22 + Math.sin(t * .5 + p.userData.ph) * .04; } });
      dirty = true;
    }
    stepLock(dt);
    for (const c of cells) {
      if (c && c.glow) { c.glow.material.opacity = .12 + Math.sin(t * 3 + c.phase) * .07; dirty = true; }
      if (c && c.hint) { c.hint.material.opacity = .5 + Math.sin(t * 5) * .5; dirty = true; }
    }
    { const now2 = new Date(), hh = pinnedHour ?? now2.getHours() + now2.getMinutes() / 60; dog.step(dt, t, hh, Math.max(0, visCount), wxNow); dirty = true; }
    if (rain.visible) stepRain(reduceMotion ? 0 : t);
    stepCamera(dt);
    if (fx.length) { stepFx(dt); dirty = true; }
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }
  const mo = new MutationObserver(() => { if (running) sync(); });
  mo.observe(field, { childList: true });

  return {
    scene, camera, renderer,
    start() { running = true; resize(); sync(); applyLight(); try { renderer.compile(scene, camera); } catch (e) {} lightTimer = setInterval(applyLight, 60000); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); clearInterval(lightTimer); },
    setHour(h) { pinnedHour = h; applyLight(); renderer.render(scene, camera); },
    setMist(m) { mistOverride = m; applyLight(); renderer.render(scene, camera); },
    setWeather(w) { wxOverride = w || null; applyLight(); },
    render() { sync(); renderer.render(scene, camera); },
    snapCamera() { cam.snap = true; fit(true); renderer.render(scene, camera); },
    get cells() { return cells; },
    get dog() { return dog; },
  };
}

let three;
function start() {
  try {
    if (!three) three = buildWorld();
    document.body.classList.add('gfx3d');
    three.start();
  } catch (e) {
    console.error('[art3d] falling back to emoji grid', e);
    document.body.classList.remove('gfx3d');
  }
  labelToggle();
}
function stop() { document.body.classList.remove('gfx3d'); if (three) three.stop(); labelToggle(); }

window.venafrum3d = {
  get world() { return three; },
  setHour: h => three && three.setHour(h),
  setMist: m => three && three.setMist(m),
  setWeather: w => three && three.setWeather(w),
  simple: () => { setPref('simple'); stop(); },
  full: () => { setPref('3d'); start(); },
};

if (wantSimple()) labelToggle(); else start();
})();
