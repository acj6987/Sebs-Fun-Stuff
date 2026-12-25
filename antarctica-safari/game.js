/* Antarctica Safari: riding, catching, the zoo, saving and the buttons. */
(() => {
const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- saving: caught animals only ever go up, never down ---------- */
const KEY = 'antarcticaSafari_v1', BACK = KEY + '_backup';
const S = { v: 1, c: {}, p: 0, paint: 'red', mute: false, pos: null };
const num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
function absorb(d) { // take the bigger number from any save we find
  if (!d || typeof d !== 'object') return;
  for (const s of SPECIES) { const n = num(d.c && d.c[s.id]); if (n > (S.c[s.id] || 0)) S.c[s.id] = n; }
  S.p = Math.max(S.p, num(d.p));
}
function readLocal(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
{ const a = readLocal(KEY), b = readLocal(BACK); absorb(a); absorb(b); const d = a || b;
  if (d) { if (typeof d.paint === 'string') S.paint = d.paint; S.mute = !!d.mute; if (Array.isArray(d.pos) && d.pos.length === 3 && d.pos.every(Number.isFinite)) S.pos = d.pos; } }
let cloud = null, cloudT = 0, cloudBusy = false;
function save(important) {
  S.pos = [P.x, P.z, P.h];
  try { const t = JSON.stringify(S); localStorage.setItem(KEY, t); if (important) localStorage.setItem(BACK, t); } catch (e) { /* private window: play on */ }
  if (important && !cloudT) cloudT = setTimeout(pushCloud, 2500);
}
async function pushCloud() {
  cloudT = 0; if (!cloud) return; if (cloudBusy) { cloudT = setTimeout(pushCloud, 2500); return; }
  cloudBusy = true; try { await cloud.set({ c: { ...S.c }, p: S.p }); } catch (e) { /* the copy on this device is still safe */ } cloudBusy = false;
}
async function joinCloud() { // a second copy kept with the page, so a cleared browser can't lose the zoo
  try {
    if (!window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/safari'), snap = await ref.get();
    if (!snap.exists && snap.metadata && snap.metadata.fromCache) return;
    if (snap.exists) absorb(snap.data());
    cloud = ref; hud(); fillZoo(true); teamUp(); save(true);
  } catch (e) { /* no cloud here */ }
}

/* ---------- scene ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('loading').textContent = 'This game needs 3D pictures, and this browser has them turned off. Try another tablet or computer.'; return; }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .5, 900);
let ratio = Math.min(devicePixelRatio || 1, 1.75);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
scene.fog = new THREE.Fog('#ffd2bd', 170, 460);
const hemi = new THREE.HemisphereLight('#ffffff', '#8f9ff0', .6), sun = new THREE.DirectionalLight('#fff0d8', .5);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 10, far: 260 }); sun.shadow.bias = -.002;
scene.add(hemi, sun, sun.target);
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { t: { value: 0 }, n: { value: 0 }, hor: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float t,n;uniform vec3 hor;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec3 v=normalize(d);float h=max(v.y,0.);
  vec3 mid=mix(vec3(.55,.68,1.),vec3(.16,.17,.45),n),top=mix(vec3(.16,.33,.82),vec3(.03,.04,.17),n);
  vec3 c=mix(hor,mid,smoothstep(0.,.22,h));c=mix(c,top,smoothstep(.15,.8,h));
  vec2 p=v.xz/(h+.18);float st=step(.9965,h2(floor(p*46.)));c+=st*n*smoothstep(.1,.4,h)*(.5+.5*sin(t*2.+p.x*30.));
  for(int i=0;i<2;i++){float f=float(i);float w=sin(p.x*(.8+f*.5)+sin(p.y*.9+t*.16+f*2.)*1.3+t*.07+f*2.);float b=pow(1.-abs(w),5.)*smoothstep(.06,.3,h)*(1.-smoothstep(.55,.95,h));
  c+=b*(.12+n*.75)*mix(vec3(.15,1.,.65),vec3(.85,.3,1.),smoothstep(.2,.65,h+f*.15))*(.7+.3*sin(p.y*9.+t));}
  gl_FragColor=vec4(c,1.);}` }));
scene.add(sky);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshLambertMaterial({ color: '#1c7fae', transparent: true, opacity: .93 }));
sea.rotation.x = -Math.PI / 2; scene.add(sea);

/* sparkles, snow spray and confetti share one particle pool */
const MAXP = 500, pp = new Float32Array(MAXP * 3), pc = new Float32Array(MAXP * 3), pv = [], pg = new THREE.BufferGeometry(); let pi = 0;
for (let i = 0; i < MAXP; i++) { pp[i * 3 + 1] = -999; pv.push([0, 0, 0, 0, 0]); }
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#fff'); r.addColorStop(.45, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const parts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 1, map: dotTex, vertexColors: true, transparent: true, depthWrite: false })); parts.frustumCulled = false; scene.add(parts);
const tc = new THREE.Color();
function puff(x, y, z, color, vx, vy, vz, life, grav) { const i = pi++ % MAXP; pp.set([x, y, z], i * 3); tc.set(color).toArray(pc, i * 3); pv[i] = [vx, vy, vz, life, grav]; }
function burst(x, y, z, colors, n, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = rnd(.2, 1); puff(x, y, z, colors[i % colors.length], Math.cos(a) * sp * u, sp * rnd(.3, 1.2), Math.sin(a) * sp * u, rnd(.7, 1.5), 14); } }
const FLAKES = 900, fp = new Float32Array(FLAKES * 3); for (let i = 0; i < FLAKES * 3; i++) fp[i] = Math.random() * 90;
const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ size: .42, map: dotTex, color: '#fff', transparent: true, opacity: .85, depthWrite: false })); flakes.frustumCulled = false; scene.add(flakes);

const gate = buildZoo(scene); gate.visible = false; buildPole(scene);
const fakes = []; // people who live at the grotto
function prop(id, look, x, z, h, size) { const k = new Kit(); biped(k, look); const m = assemble(bake(k), size); m.type = 'biped'; m.sp = {}; m.phase = Math.random() * 5; m.root.position.set(x, groundH(x, z), z); m.root.rotation.y = h; scene.add(m.root); fakes.push(m); return m; }
const santa = prop('santa', { ...santaLook, h: 4.4, fat: .23, hr: .17 }, POLE.x + 13, POLE.z - 26, 0, 1.15); santa.wave = true;

/* ---------- the sleigh ---------- */
const PAINTS = [['red', 'Santa red', '#d5202f', 0], ['blue', 'Ice blue', '#1f8fd6', 3], ['green', 'Elf green', '#1d9a55', 8], ['pink', 'Candy pink', '#f0559a', 15], ['purple', 'Magic purple', '#7d46d6', 25], ['gold', 'Solid gold', '#ffbe1a', 40]];
const P = { x: 0, z: 112, h: 0, y: 6, v: 0, alt: 0, altT: 0, turn: 0, boost: 0, cool: 0, pitch: 0 };
if (S.pos) [P.x, P.z, P.h] = S.pos;
const sled = new THREE.Group(); scene.add(sled); let hull, driver, team = [];
function paintSleigh() {
  const p = PAINTS.find(q => q[0] === S.paint && S.p >= q[3]) || PAINTS[0], c = p[2], k = new Kit(), gold = p[0] === 'gold' ? '#d5202f' : '#ffc93c';
  k.ball(c, 0, 1.75, 0, 1.6, 1.15, 2.5); k.ball(c, 0, 2.2, -1.7, 1.62, 1.45, .85); k.ball('#6b1f2b', 0, 2.4, .2, 1.25, .75, 1.7);
  k.ball(c, 0, 2.35, 2.05, 1.3, 1.0, .55); k.ball(gold, 0, 3.35, 2.2, .3); 
  for (const s of [-1, 1]) {
    let q = [s * 1.25, .2, -2.8]; for (const n of [[.12, -1.5], [.12, 2.4], [.45, 3.2], [1.1, 3.6], [1.75, 3.45], [1.9, 3.05]]) { const e = [s * 1.25, n[0], n[1]]; k.limb(gold, q, e, .14, .14); k.ball(gold, ...e, .14); q = e; }
    for (const z of [-1.4, 1.3]) k.limb(gold, [s * 1.25, .15, z], [s * 1.0, 1.4, z], .11, .11);
    for (let i = 0; i < 5; i++) k.ball(gold, s * (1.58 - Math.abs(i - 2) * .07), 1.95, (i - 2) * .75, .14);
    k.ball('#ffe39a', s * 1.0, 2.3, 2.5, .28, .28, .28, null, true);
  }
  k.ball('#a9743c', 0, 2.75, -2.35, 1.1, .95, .85); giftBox(k, .5, 3.6, -2.2, .85, 1); giftBox(k, -.5, 3.55, -2.35, .8, 2); giftBox(k, 0, 3.7, -2.75, .7, 3); k.ring(gold, 0, 2.3, -2.42, 1.15, .13, [.12, 0, 0]);
  if (hull) { sled.remove(hull); hull.traverse(m => m.geometry && m.geometry.dispose()); }
  hull = assemble(bake(k)).root; sled.add(hull);
}
{ const k = new Kit(); biped(k, { h: 2.6, hr: .2, fat: .16, c: '#1668c7', trim: '#ffffff', skin: '#f2c29b', cheeks: '#ee8f80', hat: '#d2202f', hatTrim: '#ffffff', bob: '#ffffff', legs: '#26304d', boots: '#4a2f24', hands: '#ffc93c' });
  driver = assemble(bake(k), 1.05); driver.root.position.set(0, 2.1, -.2); driver.parts.legA.rotation.x = driver.parts.legB.rotation.x = -1.4; driver.parts.wingL.rotation.x = driver.parts.wingR.rotation.x = -1.1; sled.add(driver.root); }
const reinG = new THREE.BufferGeometry(); reinG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60), 3));
const reins = new THREE.LineSegments(reinG, new THREE.LineBasicMaterial({ color: '#8a2433' })); reins.frustumCulled = false; scene.add(reins);
function teamUp() {
  team.forEach(m => scene.remove(m.root)); team = [];
  const add = (id, x, z) => { const m = makeCreature(id); m.ox = x; m.oz = z; m.root.scale.setScalar(.92); m.root.rotation.order = 'YXZ'; scene.add(m.root); team.push(m); };
  add('reindeer', 1.05, 5.4); add('reindeer', -1.05, 5.4); add('reindeer', 1.05, 8.9); add('reindeer', -1.05, 8.9);
  if (S.c.rudolph) add('rudolph', 0, 12.2);
}
sled.rotation.order = 'YXZ'; paintSleigh(); teamUp();

/* ---------- sound ---------- */
let ac = null, songT = 0, songI = 0;
const SONG = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4], [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]];
function tone(f, at, len, type = 'sine', vol = .15, to) {
  if (!ac || S.mute) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
}
const bells = () => { for (const f of [2093, 2637, 3136]) tone(f, Math.random() * .03, .16, 'sine', .018); };
const sfx = { net: () => tone(300, 0, .25, 'triangle', .16, 1100), miss: () => tone(340, 0, .3, 'triangle', .14, 150), wriggle: () => [520, 440, 520].forEach((f, i) => tone(f, i * .08, .1, 'square', .05)), gift: () => [1047, 1319, 1568].forEach((f, i) => tone(f, i * .07, .25, 'sine', .14)), zoom: () => tone(180, 0, .6, 'sawtooth', .06, 900), win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .1, .4, 'triangle', .16)), big: () => [523, 523, 659, 784, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * .13, .5, 'triangle', .17)) };
function say(t) { try { if (S.mute || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = .95; u.pitch = 1.15; speechSynthesis.speak(u); } catch (e) { /* no voice here */ } }

/* ---------- wild animals ---------- */
const wild = [], gifts = []; let track = null, trackAt = null, rud = null;
const toZoo = (x, z) => Math.hypot(x - ZOO.x, z - ZOO.z), toPole = (x, z) => Math.hypot(x - POLE.x, z - POLE.z), far = a => Math.hypot(a.x - P.x, a.z - P.z);
function habitat(x, z) { if (toPole(x, z) < 112) return 'pole'; if (toZoo(x, z) < 150) return 'none'; const h = height(x, z); return h < -2.5 ? 'sea' : h < .9 ? 'none' : h > 34 ? 'mtn' : 'snow'; }
const blocked = (x, z, pad = 0) => SOLID.some(s => Math.hypot(x - s.x, z - s.z) < s.r + pad);
function put(id, x, z) { const m = makeCreature(id), a = { sp: BY[id], m, x, z, y: groundH(x, z), h: rnd(0, 6.28), v: 0, t: 0, go: 0, hits: 0, jump: 0, seed: rnd(0, 9) }; m.root.rotation.order = 'YXZ'; scene.add(m.root); wild.push(a); place(a, 0); return a; }
function herd(id, x, z) { const s = BY[id], n = Math.max(1, Math.round(s.n * rnd(.6, 1))); for (let i = 0; i < n; i++) { const X = x + (i ? rnd(-9, 9) : 0), Z = z + (i ? rnd(-9, 9) : 0), h = habitat(X, Z); if (s.hab.includes(h) && !blocked(X, Z, 2)) put(id, X, Z); } }
function spawn() {
  const a = P.h + rnd(-1.9, 1.9), r = rnd(95, 235), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, h = habitat(x, z); if (h === 'none' || blocked(x, z, 2)) return;
  const L = SPECIES.filter(s => s.hab.includes(h) && s.w); let t = Math.random() * L.reduce((q, s) => q + s.w * (S.c[s.id] ? 1 : 1.6), 0);
  for (const s of L) if ((t -= s.w * (S.c[s.id] ? 1 : 1.6)) <= 0) { herd(s.id, x, z); return; }
}
function drop(a) { scene.remove(a.m.root); wild.splice(wild.indexOf(a), 1); }
function place(a, dt) {
  const s = a.sp, r = a.m.root; let y;
  if (s.type === 'whale') y = -.35 * s.size + Math.sin(a.m.phase * .25 + a.seed) * .35 * s.size;
  else if (s.alt) y = Math.max(0, groundH(a.x, a.z)) + s.alt + Math.sin(a.m.phase * .3 + a.seed) * 1.2;
  else y = Math.max(-.3, groundH(a.x, a.z)) + (a.m.lift || 0) + a.jump;
  a.y = dt && Math.abs(y - a.y) < 30 ? lerp(a.y, y, Math.min(1, dt * 12)) : y;
  let pitch = 0;
  if (s.type === 'quad' && !s.alt || s.type === 'seal') { const e = 1.6, f = groundH(a.x + Math.sin(a.h) * e, a.z + Math.cos(a.h) * e), b = groundH(a.x - Math.sin(a.h) * e, a.z - Math.cos(a.h) * e); pitch = -Math.atan2(f - b, e * 2) * .8; }
  r.position.set(a.x, a.y, a.z); r.rotation.set(pitch, a.h, a.m.roll || 0);
}
function step(a, dt) { // walk forward, but stay in the right sort of place
  const nx = a.x + Math.sin(a.h) * a.v * dt, nz = a.z + Math.cos(a.h) * a.v * dt, h = groundH(nx, nz), s = a.sp;
  const bad = s.type === 'whale' ? h > -2 : !s.alt && h < .6;
  if (bad || (!s.alt && blocked(nx, nz, 1.2)) || (s.hab[0] === 'pole' && toPole(nx, nz) > 112) || (s.id !== 'rudolph' && !s.alt && toZoo(nx, nz) < 128)) { a.want = a.h + (a.seed > 4.5 ? 2.2 : -2.2); a.h += (a.seed > 4.5 ? 1 : -1) * 4 * dt; return; }
  a.x = nx; a.z = nz;
}
function think(a, dt) {
  const s = a.sp, d = far(a);
  if (a.caught !== undefined) { a.caught += dt; const t = a.caught / .75; if (t >= 1) { drop(a); return; } const r = a.m.root; r.scale.setScalar(s.size * (1 - t * .95)); r.rotation.y += dt * 14; r.position.set(lerp(a.x, P.x, t * t), lerp(a.y, P.y + 4, t) + Math.sin(t * 3.14) * 5, lerp(a.z, P.z, t * t)); return; }
  if (s.id === 'rudolph') return thinkRudolph(a, d, dt);
  if (d > 330) { drop(a); return; }
  a.t -= dt;
  const scared = d < s.flee && P.alt < 40;
  if (scared) { a.want = Math.atan2(a.x - P.x, a.z - P.z) + Math.sin(a.seed + a.m.phase * .2) * .6; a.goal = s.v; a.t = 1.5; }
  else if (a.t <= 0) { a.t = rnd(2, 6); a.goal = Math.random() < .55 || s.alt || s.type === 'whale' ? s.v * rnd(.2, .4) : 0; a.want = a.h + rnd(-1.4, 1.4); }
  a.h += wrap((a.want ?? a.h) - a.h) * Math.min(1, dt * 4); a.v = lerp(a.v, a.goal || 0, Math.min(1, dt * 3)); if (a.v > .1) step(a, dt);
  animate(a.m, dt, Math.min(1, a.v / Math.min(s.v, 9))); place(a, dt);
}

/* ---------- Rudolph: very, very hard ---------- */
const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: '#ff2338', transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glowS.visible = false; scene.add(glowS);
function newRudolph() { if (S.c.rudolph) return; for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), r = rnd(230, 520), x = POLE.x + Math.sin(a) * r, z = POLE.z + Math.cos(a) * r, h = height(x, z); if (h > 3 && h < 40) { rud = put('rudolph', x, z); rud.puff = 14; rud.rest = 0; rud.zig = 0; rud.calm = 0; return; } } }
function thinkRudolph(a, d, dt) {
  a.jump = Math.max(0, a.jump + (a.jv || 0) * dt); a.jv = (a.jv || 0) - 40 * dt; if (a.jump <= 0) a.jv = 0;
  a.zig -= dt; a.calm += dt; if (a.calm > 60 && a.hits) { a.hits--; a.calm = 0; }
  if (a.rest > 0) { a.rest -= dt; a.goal = 17; if (a.rest <= 0) a.puff = 14; if (Math.random() < dt * 9) puff(a.x, a.y + 4, a.z, '#ffffff', rnd(-1, 1), 2.5, rnd(-1, 1), .8, 0); }
  else if (d < a.sp.flee || (a.run > 0 && d < 170)) {
    a.run = 2; a.goal = 62; a.puff -= dt; if (a.puff <= 0) { a.rest = 3.2; toast('Rudolph is puffed out! Throw your net NOW!'); sfx.gift(); }
    if (a.zig <= 0) { a.zig = rnd(.6, 1.4); a.off = rnd(-1, 1); }
    let w = Math.atan2(a.x - P.x, a.z - P.z) + a.off; const p = toPole(a.x, a.z); if (p > 700) { const home = Math.atan2(POLE.x - a.x, POLE.z - a.z); w += wrap(home - w) * .6; } a.want = w;
  } else { a.run = 0; a.puff = Math.min(14, a.puff + dt * .7); a.t -= dt; if (a.t <= 0) { a.t = rnd(2, 5); a.goal = Math.random() < .6 ? 5 : 0; a.want = a.h + rnd(-1.5, 1.5); } }
  a.h += wrap((a.want ?? a.h) - a.h) * Math.min(1, dt * 5); a.v = lerp(a.v, a.goal || 0, Math.min(1, dt * 4)); if (a.v > .1) step(a, dt);
  animate(a.m, dt, Math.min(1, a.v / 22)); place(a, dt);
  if (a.v > 30) puff(a.x + rnd(-1, 1), a.y + .5, a.z + rnd(-1, 1), Math.random() < .5 ? '#ffffff' : '#ffd34d', rnd(-3, 3), rnd(1, 5), rnd(-3, 3), .7, 6);
}
function blink(a) { // he wriggles free and vanishes in a flash of sparkles
  burst(a.x, a.y + 3, a.z, ['#ff3b4e', '#ffd34d', '#fff'], 40, 12);
  for (let i = 0; i < 20; i++) { const g = rnd(0, 6.28), r = rnd(75, 110), x = P.x + Math.sin(g) * r, z = P.z + Math.cos(g) * r; if (groundH(x, z) > 1.5 && !blocked(x, z, 3)) { a.x = x; a.z = z; break; } }
  a.rest = 0; a.puff = 14; a.run = 2; a.calm = 0; a.y = groundH(a.x, a.z); burst(a.x, a.y + 3, a.z, ['#ff3b4e', '#ffd34d', '#fff'], 30, 10);
}

/* ---------- presents ---------- */
const giftGeo = GIFT.map((_, i) => { const k = new Kit(); giftBox(k, 0, 0, 0, 1.8, i); return bake(k); });
function newGift(x, z) { if (groundH(x, z) < 1 || blocked(x, z, 2)) return; const m = assemble(giftGeo[Math.random() * 6 | 0]).root; scene.add(m); gifts.push({ m, x, z, t: rnd(0, 6) }); }
function giftTick(dt) {
  const near = toPole(P.x, P.z) < 380, n = gifts.length;
  if (near && n < 26) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * 105; newGift(POLE.x + Math.sin(a) * r, POLE.z + Math.cos(a) * r); }
  else if (!near && n < 5) { const a = P.h + rnd(-1, 1), r = rnd(120, 220); if (habitat(P.x + Math.sin(a) * r, P.z + Math.cos(a) * r) !== 'none') newGift(P.x + Math.sin(a) * r, P.z + Math.cos(a) * r); }
  for (let i = gifts.length - 1; i >= 0; i--) { const g = gifts[i], d = far(g); g.t += dt; const y = groundH(g.x, g.z) + 1.7 + Math.sin(g.t * 2) * .35; g.m.position.set(g.x, y, g.z); g.m.rotation.y = g.t;
    if (d < 6.5 && P.y - y < 12) { scene.remove(g.m); gifts.splice(i, 1); burst(g.x, y, g.z, ['#ffd34d', '#ff5a6a', '#5fd38b', '#fff'], 26, 9); S.p++; sfx.gift(); hud(); save(true); const w = PAINTS.find(p => p[3] === S.p); if (w) { toast('New sleigh colour: ' + w[1] + '! Tap Sleigh to use it.'); sfx.win(); } }
    else if (d > 400) { scene.remove(g.m); gifts.splice(i, 1); } }
}

/* ---------- the net ---------- */
let net = null, target = null, netWait = 0;
const netMesh = (() => { const k = new Kit(); k.ring('#ffd34d', 0, 0, 0, 1.7, .13, [0, 0, 0], true); for (let i = -2; i < 3; i++) { const h = Math.sqrt(1.7 * 1.7 - (i * .55) ** 2); k.limb('#fff6cf', [i * .55, -h, 0], [i * .55, h, -.02], .05, .05, true); k.limb('#fff6cf', [-h, i * .55, 0], [h, i * .55, -.02], .05, .05, true); } const m = assemble(bake(k)).root; m.visible = false; scene.add(m); return m; })();
const aim = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 32), new THREE.MeshBasicMaterial({ color: '#ffce2e', side: THREE.DoubleSide, transparent: true, depthTest: false, fog: false })); aim.rotation.x = -Math.PI / 2; aim.visible = false; scene.add(aim);
function findTarget() {
  let best = null, bs = 1e9;
  for (const a of wild) { if (a.caught !== undefined) continue; const d = far(a); if (d > 52) continue; const ang = Math.abs(wrap(Math.atan2(a.x - P.x, a.z - P.z) - P.h)); if (d > 24 && ang > 1.15) continue; const s = d + ang * 16 - (S.c[a.sp.id] ? 0 : 8) - (a === rud ? 25 : 0); if (s < bs) { bs = s; best = a; } }
  target = best;
}
function throwNet() {
  if (net || netWait > 0) return; netWait = .35;
  if (!target) { sfx.miss(); toast('Get closer to an animal, then throw!'); return; }
  net = { a: target, x: P.x, y: P.y + 4, z: P.z, t: 0 }; netMesh.visible = true; sfx.net(); driver.parts.wingL.rotation.x = -3;
}
function netTick(dt) {
  netWait -= dt; driver.parts.wingL.rotation.x = lerp(driver.parts.wingL.rotation.x, -1.1, dt * 5);
  if (!net) return; const a = net.a; net.t += dt;
  if (!wild.includes(a) || a.caught !== undefined || net.t > 2) { net = null; netMesh.visible = false; return; }
  const ty = a.y + 1.5 * a.sp.size, dx = a.x - net.x, dy = ty - net.y, dz = a.z - net.z, d = Math.hypot(dx, dy, dz), m = 125 * dt;
  netMesh.lookAt(a.x, ty, a.z); netMesh.rotateZ(net.t * 12); netMesh.scale.setScalar(1 + net.t * 1.5);
  if (d > m + 1) { net.x += dx / d * m; net.y += dy / d * m; net.z += dz / d * m; netMesh.position.set(net.x, net.y, net.z); puff(net.x, net.y, net.z, '#ffe28a', 0, 0, 0, .4, 0); return; }
  net = null; netMesh.visible = false;
  if (a === rud && Math.random() < (a.rest > 0 ? .3 : .88)) { a.jv = 17; a.jump = .1; a.off = Math.random() < .5 ? -1.3 : 1.3; a.zig = .8; sfx.miss(); toast(['Rudolph jumped over your net!', 'Too fast! Rudolph dodged!', 'Whoosh! Wait until he is puffed out.'][Math.random() * 3 | 0]); return; }
  a.hits++; burst(a.x, ty, a.z, ['#ffd34d', '#fff'], 16, 7);
  if (a.hits < a.sp.need) { const n = a.sp.need - a.hits; sfx.wriggle(); a.t = 1.5; if (a === rud) { toast('You netted Rudolph, but he wriggled free! ' + n + ' more ' + (n > 1 ? 'nets' : 'net') + ' to go.'); blink(a); } else toast('It wriggled free! ' + n + ' more ' + (n > 1 ? 'nets' : 'net') + '.'); return; }
  caught(a);
}
function caught(a) {
  const id = a.sp.id, first = !S.c[id]; S.c[id] = (S.c[id] || 0) + 1; a.caught = 0; if (track === id) { track = null; trackAt = null; }
  burst(a.x, a.y + 2, a.z, ['#ff4b5c', '#ffd34d', '#4fd08a', '#5ab8ff', '#fff'], first ? 90 : 45, 14);
  if (id === 'rudolph') { rud = null; glowS.visible = false; sfx.big(); setTimeout(teamUp, 900); } else first ? sfx.win() : sfx.gift();
  save(true); hud(); card(a.sp, first); fillZoo(true);
  if (first && SPECIES.every(s => S.c[s.id])) setTimeout(() => toast('You caught EVERY kind! You are the champion of Antarctica!'), 4500);
}

/* ---------- animals living in the zoo ---------- */
const locals = [], pens = {}; let zooOn = false;
function fillZoo(force) {
  const on = toZoo(P.x, P.z) < 420; if (on === zooOn && !force) return; zooOn = on;
  for (const s of SPECIES) { const have = locals.filter(l => l.s === s), n = on ? Math.min(3, s.size > 1.7 && s.type !== 'bird' ? 1 : 3, S.c[s.id] || 0) : 0, p = penAt(s.i), key = S.c[s.id] ? s.name : '?';
    while (have.length > n) { const l = have.pop(); scene.remove(l.m.root); locals.splice(locals.indexOf(l), 1); }
    while (have.length < n) { const m = makeCreature(s.id), l = { s, m, x: p.x + rnd(-6, 6), z: p.z + rnd(-6, 6), h: rnd(0, 6.28), t: 0, v: 0 }; m.root.rotation.order = 'YXZ'; scene.add(m.root); locals.push(l); have.push(l); }
    if (!pens[s.id] || pens[s.id].key !== key) { if (pens[s.id]) { scene.remove(pens[s.id]); pens[s.id].material.map.dispose(); } const g = signSprite(key, S.c[s.id] ? { a: '#0f7d8f', b: '#3d56c4', m: '#b13a94', s: '#c21d33' }[s.from] : '#7d86a6', '#fff', S.c[s.id] ? 13 : 6); g.key = key; g.position.set(p.x, 6 + 7.5, p.z - 12); scene.add(g); pens[s.id] = g; } }
}
function zooTick(dt) { if (!zooOn) return; for (const l of locals) { const p = penAt(l.s.i); l.t -= dt; if (l.t <= 0) { l.t = rnd(1.5, 5); l.v = Math.random() < .6 ? Math.min(3.5, l.s.v * .35) : 0; l.w = l.h + rnd(-1.5, 1.5); } const lim = l.s.size > 1.4 ? 5.5 : 8; if (Math.abs(l.x - p.x) > lim || Math.abs(l.z - p.z) > lim) l.w = Math.atan2(p.x - l.x, p.z - l.z);
    l.h += wrap((l.w ?? l.h) - l.h) * dt * 3; l.x += Math.sin(l.h) * l.v * dt; l.z += Math.cos(l.h) * l.v * dt; animate(l.m, dt, Math.min(1, l.v / 4)); l.m.root.position.set(l.x, 6 + (l.s.type === 'whale' ? .4 : l.s.alt ? 3.2 : l.m.lift || 0), l.z); l.m.root.rotation.set(0, l.h, l.m.roll || 0); } }

/* ---------- riding ---------- */
const inp = { x: 0, y: 0, up: 0, down: 0 }, keys = {}; let going = false, playing = false, menu = false;
function ride(dt) {
  let x = inp.x, y = inp.y; if (keys.ArrowLeft || keys.a) x = -1; if (keys.ArrowRight || keys.d) x = 1; if (keys.ArrowUp || keys.w) y = 1; if (keys.ArrowDown || keys.s) y = -1;
  const steer = Math.hypot(x, y) > .12; let goal = 0; if (going) goal = 46; if (steer) goal = y < -.6 ? -10 : Math.max(goal, 46 * Math.max(y, Math.abs(x) * .55, .25));
  if (going && y < -.6) going = false, goUI();
  P.boost -= dt; P.cool -= dt; if (P.boost > 0) goal = 95; $('zoom').style.setProperty('--c', Math.max(0, Math.min(1, P.cool / 6)));
  P.v = lerp(P.v, goal, Math.min(1, dt * (P.boost > 0 ? 3 : goal ? 1.8 : .9))); P.turn = lerp(P.turn, x, Math.min(1, dt * 6)); P.h -= P.turn * 1.75 * dt * (P.v < -2 ? -1 : 1);
  P.altT = Math.max(0, Math.min(75, P.altT + (!!(inp.up || keys.e) - !!(inp.down || keys.q)) * 26 * dt)); P.alt = lerp(P.alt, P.altT, Math.min(1, dt * 4));
  let nx = P.x + Math.sin(P.h) * P.v * dt, nz = P.z + Math.cos(P.h) * P.v * dt;
  for (const s of SOLID) { const d = Math.hypot(nx - s.x, nz - s.z), r = s.r + 4; if (d < r && P.y < 9 + s.h) { nx = s.x + (nx - s.x) / (d || 1) * r; nz = s.z + (nz - s.z) / (d || 1) * r; } }
  P.x = nx; P.z = nz;
  const fx = Math.sin(P.h), fz = Math.cos(P.h), g = Math.max(0, groundH(nx, nz)), g2 = Math.max(0, groundH(nx + fx * 9, nz + fz * 9)), over = Math.abs(nx - ZOO.x) < 104 && nz > ZOO.z - 80 && nz < ZOO.z + 80 ? 4.5 : g === 0 ? .6 : 0;
  const ty = Math.max(g, g2 - 5) + Math.max(P.alt, over) + .05, py = P.y; P.y = lerp(P.y, ty, Math.min(1, dt * 9)); if (P.y < g) P.y = g;
  const climb = P.v > 3 ? Math.atan2(P.y - py, P.v * dt) : 0; P.pitch = lerp(P.pitch, -Math.max(-.6, Math.min(.6, climb)) * .8, Math.min(1, dt * 5));
}
let bellT = 0;
function dress(dt) { // sleigh, team, reins and spray follow P
  const fx = Math.sin(P.h), fz = Math.cos(P.h), rx = fz, rz = -fx, up = P.y - Math.max(0, groundH(P.x, P.z)); sled.position.set(P.x, P.y, P.z); sled.rotation.set(P.pitch, P.h, P.turn * .16);
  const rp = reinG.attributes.position.array; let ri = 0, go = Math.min(1, Math.abs(P.v) / 30);
  for (const m of team) { const lag = P.turn * m.oz * .045, X = P.x + fx * m.oz + rx * (m.ox - lag), Z = P.z + fz * m.oz + rz * (m.ox - lag), g = Math.max(0, groundH(X, Z)), y = up > 1.2 ? Math.max(g, P.y - Math.sin(P.pitch) * m.oz + Math.sin(m.phase * .3) * .15) : Math.max(g, lerp(P.y, g, .8)); m.root.position.set(X, y + (m.lift || 0) * .6, Z); m.root.rotation.set(P.pitch, P.h - P.turn * .12, 0); animate(m, dt, go);
    if (ri < 54) { rp.set([P.x + fx * 2.2 + rx * m.ox * .7, P.y + 2.9, P.z + fz * 2.2 + rz * m.ox * .7, X, y + 2.1, Z], ri); ri += 6; } }
  reinG.setDrawRange(0, ri / 3); reinG.attributes.position.needsUpdate = true;
  if (Math.abs(P.v) > 8 && Math.random() < dt * 60) for (const s of [-1, 1]) up < 1.5 ? puff(P.x + rx * 1.3 * s - fx * 2.5, P.y + .3, P.z + rz * 1.3 * s - fz * 2.5, '#ffffff', rx * s * 4 + rnd(-1, 1), rnd(2, 4), rz * s * 4 + rnd(-1, 1), .7, 9) : puff(P.x + rx * s - fx * 3, P.y + 1, P.z + rz * s - fz * 3, s > 0 ? '#ffd34d' : '#fff3c0', rnd(-1, 1), rnd(-1, .5), rnd(-1, 1), 1.1, 1);
  if (P.boost > 0) puff(P.x - fx * 3 + rnd(-1, 1), P.y + 1.5, P.z - fz * 3 + rnd(-1, 1), ['#ff5a6a', '#ffd34d', '#5fd3ff'][Math.random() * 3 | 0], rnd(-2, 2), rnd(0, 3), rnd(-2, 2), .8, 2);
  bellT -= dt * Math.min(1.6, Math.abs(P.v) / 28); if (playing && bellT < 0) { bellT = .42; bells(); }
}
const look = V(0, 0, 0); let titleA = 2.5, snap = true;
function camera(dt) {
  if (!playing) { titleA = 1.95 + Math.sin(time * .15) * .3; const w = cam.aspect < 1 ? 30 : 23; cam.position.set(P.x + Math.sin(titleA) * w, P.y + 8, P.z + Math.cos(titleA) * w); cam.position.y = Math.max(cam.position.y, groundH(cam.position.x, cam.position.z) + 3); const o = V(Math.sin(P.h) * 4, cam.aspect < 1 ? 5 : 6, Math.cos(P.h) * 4); cam.lookAt(P.x + o.x, P.y + o.y, P.z + o.z); return; }
  const back = cam.aspect < 1 ? 21 : 17.5, fx = Math.sin(P.h), fz = Math.cos(P.h), k = snap ? 1 : Math.min(1, dt * 5); snap = false;
  const x = P.x - fx * back, z = P.z - fz * back, y = Math.max(P.y + 10.5, groundH(x, z) + 4); cam.position.set(lerp(cam.position.x, x, k), lerp(cam.position.y, y, k), lerp(cam.position.z, z, k)); cam.position.y = Math.max(cam.position.y, groundH(cam.position.x, cam.position.z) + 2.5);
  const lx = P.x + fx * 13, lz = P.z + fz * 13; look.lerp(V(lx, P.y + 3.5, lz), Math.min(1, k * 1.8)); cam.lookAt(look); const fv = 62 + Math.max(0, P.v - 46) * .3; if (Math.abs(cam.fov - fv) > .1) { cam.fov = lerp(cam.fov, fv, .1); cam.updateProjectionMatrix(); }
}

/* ---------- sky, snow, light ---------- */
const DAY = new THREE.Color('#ffd0b8'), NIGHT = new THREE.Color('#5a4d97'), fogC = new THREE.Color(); let time = 0;
function weather(dt) {
  time += dt; const n = 1 - smooth(420, 1250, toPole(P.x, P.z)); fogC.copy(DAY).lerp(NIGHT, n); scene.fog.color.copy(fogC); renderer.setClearColor(fogC); const u = sky.material.uniforms; u.t.value = time; u.n.value = n; u.hor.value.copy(fogC); sky.position.copy(cam.position);
  hemi.intensity = lerp(.68, .62, n); hemi.color.setRGB(1, lerp(1, .9, n), 1); hemi.groundColor.setRGB(lerp(.5, .4, n), lerp(.58, .42, n), 1); sun.intensity = lerp(.46, .3, n); sun.color.setRGB(1, lerp(.92, .86, n), lerp(.82, 1, n));
  sun.position.set(P.x - 60, P.y + 85, P.z + 50); sun.target.position.set(P.x, P.y, P.z); sea.position.set(P.x, 0, P.z); sea.material.color.setRGB(lerp(.12, .1, n), lerp(.52, .3, n), lerp(.7, .58, n));
  for (let i = 0; i < FLAKES; i++) { const k = i * 3; fp[k + 1] -= dt * (3 + i % 5); fp[k] += Math.sin(time + i) * dt; for (let a = 0; a < 3; a++) { const c = a === 0 ? cam.position.x : a === 1 ? cam.position.y : cam.position.z, o = fp[k + a] - c; if (o < -45 || o > 45) fp[k + a] = c + ((o + 45) % 90 + 90) % 90 - 45; } } fg.attributes.position.needsUpdate = true;
  for (let i = 0; i < MAXP; i++) { const v = pv[i], k = i * 3; if (v[3] <= 0) continue; v[3] -= dt; if (v[3] <= 0) { pp[k + 1] = -999; continue; } v[1] -= v[4] * dt; pp[k] += v[0] * dt; pp[k + 1] += v[1] * dt; pp[k + 2] += v[2] * dt; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
  if (playing && ac && !S.mute && toPole(P.x, P.z) < 260) { songT -= dt; if (songT <= 0) { const [m, l] = SONG[songI++ % SONG.length]; const f = 440 * 2 ** ((m - 69) / 12); tone(f, 0, l * .32, 'triangle', .07); tone(f * 2, 0, l * .25, 'sine', .035); songT += l * .27; } } else songT = 0;
}

/* ---------- screen things ---------- */
let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
const kinds = () => SPECIES.filter(s => S.c[s.id]).length;
function hud() { $('nk').textContent = kinds() + ' of ' + SPECIES.length; $('np').textContent = S.p; }
let cardT = 0; function card(s, first) { $('cimg').src = portrait(s.id); $('cnew').textContent = first ? 'New for your zoo!' : 'Another one! You have ' + S.c[s.id]; $('cname').textContent = s.name; $('cfact').textContent = s.f; $('toast').classList.remove('on'); $('card').classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => $('card').classList.remove('on'), first ? 6500 : 2600); if (first) say('You caught ' + (/^[AEIOU]/.test(s.name) ? 'an ' : s.id === 'rudolph' ? '' : 'a ') + s.name + '!'); }
$('card').onclick = () => $('card').classList.remove('on');
const pics = {}; let pr = null;
function portrait(id) {
  if (pics[id]) return pics[id];
  if (!pr) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(200, 200, false); const s = new THREE.Scene(), l = new THREE.DirectionalLight('#fff4e0', .55); l.position.set(-2, 4, 5); s.add(new THREE.HemisphereLight('#fff', '#a9b8ff', .75), l); pr = { r, s, c: new THREE.PerspectiveCamera(28, 1, .1, 100) }; }
  const m = makeCreature(id), o = m.root; o.rotation.y = m.type === 'whale' || m.type === 'seal' ? .95 : m.type === 'bird' ? .4 : .62; if (m.type === 'bird') { m.parts.wingL.rotation.z = .75; m.parts.wingR.rotation.z = -.75; } pr.s.add(o); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), d = Math.max(z.x, z.y) * 2.02 + z.z * .4;
  pr.c.position.set(c.x, c.y + d * .16, c.z + d); pr.c.lookAt(c); pr.r.render(pr.s, pr.c); pr.s.remove(o); return pics[id] = pr.r.domElement.toDataURL('image/png');
}
const GROUPS = [['a', 'Antarctica animals'], ['b', 'Visitors from other icy places'], ['m', 'Magic and made-up animals'], ['s', 'Santa’s area']];
function openMenu(tab) {
  menu = true; $('menu').classList.add('on'); inp.x = inp.y = 0; for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.t === tab);
  const el = $('page'); el.textContent = ''; el.scrollTop = 0; const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  if (tab === 'book') {
    const info = mk('div', 'info'); info.hidden = true; el.append(info);
    for (const [g, title] of GROUPS) { const L = SPECIES.filter(s => s.from === g); el.append(mk('h3', '', title + ' (' + L.filter(s => S.c[s.id]).length + ' of ' + L.length + ')')); const grid = mk('div', 'grid ' + g);
      for (const s of L) { const b = mk('button', S.c[s.id] || s.mine ? '' : 'no'), i = mk('img'); i.alt = ''; i.src = portrait(s.id); b.append(i, mk('span', '', S.c[s.id] ? s.name : s.mine ? s.name : '???')); if (S.c[s.id] > 1) b.append(mk('b', '', '×' + S.c[s.id])); b.onclick = () => show(s); grid.append(b); } el.append(grid); }
    const show = s => { const has = S.c[s.id]; info.hidden = false; info.textContent = ''; const i = mk('img', has || s.mine ? '' : 'dark'); i.alt = ''; i.src = portrait(s.id); const d = mk('div'); d.append(mk('strong', '', has || s.mine ? s.name : 'Not caught yet'));
      if (s.mine) d.append(mk('p', 'yours', 'You made this one up!')); d.append(mk('p', '', has ? s.f : s.id === 'rudolph' ? 'He hides near the North Pole. Look for a red glow. Chase him until he is puffed out, then net him 5 times!' : 'It takes ' + s.need + (s.need > 1 ? ' nets' : ' net') + ' to catch. Tap the button and follow the yellow arrow.'));
      if (s.id !== 'rudolph') { const b = mk('button', 'big', 'Find one for me'); b.onclick = () => { track = s.id; trackAt = null; closeMenu(); toast('Follow the yellow arrow to find it!'); }; d.append(b); } info.append(i, d); el.scrollTo({ top: 0, behavior: 'smooth' }); };
  } else if (tab === 'places') {
    el.append(mk('h3', '', 'Where shall we go?')); const w = mk('div', 'places');
    for (const [n, t, x, z, h, c] of [['Santa’s Grotto', 'Elves, presents and the North Pole', POLE.x - 6, POLE.z + 92, Math.PI, '#c21d33'], ['My zoo', 'See all the animals you caught', 0, 118, Math.PI, '#0f7d8f'], ['A new wild place', 'A surprise, far far away', null, 0, 0, '#5a43b8']]) { const b = mk('button'); b.style.background = c; b.append(mk('strong', '', n), mk('span', '', t)); b.onclick = () => { if (x === null) { let X, Z, i = 0; do { X = P.x + rnd(-4000, 4000); Z = P.z + rnd(-4000, 4000); } while (habitat(X, Z) !== 'snow' && ++i < 60); warp(X, Z, rnd(0, 6)); } else warp(x, z, h); }; w.append(b); } el.append(w, mk('p', 'note', 'Or fly there yourself! The arrows at the top show the way. The snow goes on for ever, so you can’t reach the end.'));
  } else {
    el.append(mk('h3', '', 'Paint your sleigh')); el.append(mk('p', 'note', 'Collect presents to unlock colours. You have ' + S.p + '.')); const w = mk('div', 'paints');
    for (const [id, n, c, need] of PAINTS) { const ok = S.p >= need, b = mk('button', ok ? '' : 'lock'), d = mk('i'); d.style.background = c; b.setAttribute('aria-pressed', S.paint === id); b.append(d, mk('strong', '', n), mk('span', '', ok ? S.paint === id ? 'You are using this' : 'Tap to paint' : need + ' presents')); b.onclick = () => { if (!ok) return; S.paint = id; paintSleigh(); save(); sfx.gift(); openMenu('sleigh'); }; w.append(b); } el.append(w);
  }
}
function closeMenu() { menu = false; $('menu').classList.remove('on'); }
function warp(x, z, h) { closeMenu(); $('white').classList.add('on'); sfx.zoom(); setTimeout(() => { P.x = x; P.z = z; P.h = h; P.v = 0; P.alt = P.altT = 0; going = false; goUI(); while (wild.some(a => a !== rud)) drop(wild.find(a => a !== rud)); net = null; netMesh.visible = false; trackAt = null; updateChunks(scene, x, z, 99); P.y = Math.max(0, groundH(x, z)); snap = true; look.set(x + Math.sin(h) * 13, P.y + 3.5, z + Math.cos(h) * 13); fillZoo(); save(); setTimeout(() => $('white').classList.remove('on'), 250); }, 450); }

/* arrows along the top */
const marks = {}; for (const [id, cls] of [['zoo', 'mz'], ['pole', 'mp'], ['track', 'mt'], ['rud', 'mr']]) { const e = document.createElement('div'); e.className = 'mark ' + cls; e.innerHTML = '<i></i><span></span>'; $('compass').append(e); marks[id] = e; }
function mark(id, p, name) { const e = marks[id]; e.hidden = !p; if (!p) return; const d = Math.hypot(p.x - P.x, p.z - P.z), a = wrap(P.h - Math.atan2(p.x - P.x, p.z - P.z)), w = $('compass').clientWidth, k = Math.max(-1, Math.min(1, a / 1.5)); e.style.transform = `translateX(${(k * .5 + .5) * (w - 76)}px)`; e.className = e.className.replace(/ (left|right)/g, '') + (a < -1.5 ? ' left' : a > 1.5 ? ' right' : ''); const t = name + ' ' + (d < 30 ? 'here' : Math.round(d) + 'm'); if (e.lastChild.textContent !== t) e.lastChild.textContent = t; }
function trackTick() {
  if (!track) { mark('track', null); return; } const s = BY[track]; let b = null, bd = 1e9; for (const a of wild) if (a.sp === s && a.caught === undefined && far(a) < bd) { bd = far(a); b = a; }
  if (b) { trackAt = null; mark('track', b, 'It’s'); return; }
  if (!trackAt) { if (s.hab[0] === 'pole') { for (let i = 0; i < 40; i++) { const x = POLE.x + rnd(-80, 80), z = POLE.z + rnd(-10, 90); if (!blocked(x, z, 4)) { trackAt = { x, z }; break; } } } else for (let i = 0; i < 400 && !trackAt; i++) { const r = 130 + i * 6, a = P.h + rnd(-1, 1) * Math.min(3.1, .5 + i * .02), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (s.hab.includes(habitat(x, z))) trackAt = { x, z }; } if (!trackAt) return; }
  mark('track', trackAt, 'It’s'); if (far(trackAt) < 220) { put(track, trackAt.x, trackAt.z); trackAt = null; }
}
const pv3 = V(0, 0, 0);
function labels() {
  const l = $('tag'), a = target; aim.visible = !!a; if (!a) { l.hidden = true; $('net').classList.remove('hot'); return; } $('net').classList.add('hot');
  aim.position.set(a.x, a.sp.alt || a.sp.type === 'whale' ? a.y : groundH(a.x, a.z) + .4, a.z); aim.scale.setScalar(a.sp.size * (.8 + Math.sin(time * 6) * .08));
  pv3.set(a.x, a.y + 3.6 * a.sp.size, a.z).project(cam); l.hidden = pv3.z > 1; const t = a.sp.name + (a.sp.need > 1 ? '  ' + '●'.repeat(a.hits) + '○'.repeat(a.sp.need - a.hits) : ''); if (l.textContent !== t) l.textContent = t; l.style.transform = `translate(${(pv3.x * .5 + .5) * innerWidth}px,${Math.max(118, (-pv3.y * .5 + .5) * innerHeight)}px) translate(-50%,-100%)`;
}

/* ---------- buttons (everything works by touch or mouse; keys are extra) ---------- */
const stick = $('stick'), knob = $('knob'); let sid = null;
const mv = e => { const r = stick.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .7), y = (e.clientY - r.top - R) / (R * .7); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } inp.x = x; inp.y = -y; knob.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
stick.onpointerdown = e => { sid = e.pointerId; try { stick.setPointerCapture(sid); } catch (_) { } mv(e); }; stick.onpointermove = e => { if (e.pointerId === sid) mv(e); };
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => { if (e.pointerId !== sid) return; sid = null; inp.x = inp.y = 0; knob.style.transform = ''; };
const hold = (id, k) => { const b = $(id), off = () => { inp[k] = 0; b.classList.remove('dn'); }; b.onpointerdown = e => { inp[k] = 1; b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (_) { } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = off; }; hold('up', 'up'); hold('down', 'down');
const goUI = () => { $('go').classList.toggle('stop', going); $('gol').textContent = going ? 'Stop' : 'Go'; $('go').setAttribute('aria-pressed', going); };
$('go').onpointerdown = () => { going = !going; goUI(); };
const zoom = () => { if (P.cool > 0) return; P.boost = 2.5; P.cool = 6; sfx.zoom(); }; $('zoom').onpointerdown = zoom; $('net').onpointerdown = throwNet;
$('bbook').onclick = () => openMenu('book'); $('bplaces').onclick = () => openMenu('places'); $('bsleigh').onclick = () => openMenu('sleigh'); $('close').onclick = closeMenu; for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => openMenu(b.dataset.t);
const muteUI = () => { $('bsound').classList.toggle('off', S.mute); $('bsound').setAttribute('aria-label', S.mute ? 'Turn sound on' : 'Turn sound off'); }; $('bsound').onclick = () => { S.mute = !S.mute; muteUI(); if (S.mute) try { speechSynthesis.cancel(); } catch (e) { } save(); }; muteUI();
addEventListener('keydown', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = 1; if (!playing || menu) { if (k === 'Escape') closeMenu(); return; } if (k === ' ') { e.preventDefault(); if (!e.repeat) throwNet(); } if (k === 'Shift') zoom(); if (k.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; }); addEventListener('contextmenu', e => e.preventDefault());
function begin() { playing = true; gate.visible = true; snap = true; look.set(P.x + Math.sin(P.h) * 13, P.y + 3.5, P.z + Math.cos(P.h) * 13); document.body.classList.add('play'); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { } if (!kinds()) setTimeout(() => kinds() || toast('Press GO, steer to an animal, then press NET!'), 600); }
$('play').onclick = () => { begin(); sfx.win(); };

/* ---------- main loop ---------- */
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size();
updateChunks(scene, P.x, P.z, 99); P.y = Math.max(0, groundH(P.x, P.z)); newRudolph(); fillZoo(true); hud();
if (!S.pos) { for (const [id, x, z] of [['penguin', 8, 172], ['redleo', -46, 200], ['leodeer', 52, 205]]) { for (let i = 0; i < 40; i++) { const X = x + rnd(-i, i), Z = z + rnd(0, i * 2); if (habitat(X, Z) === 'snow') { herd(id, X, Z); break; } } } }
let last = performance.now(), slowT = 0, frames = 0, tick = 0, saveT = 0, seenPole = false;
function update(dt) {
    updateChunks(scene, P.x, P.z, 1); if (playing) ride(dt); dress(dt); tick += dt; if (tick > .25) { tick = 0; if (wild.length < 34) spawn(); fillZoo(); if (playing) trackTick(); }
    for (const a of [...wild]) think(a, dt); for (const m of fakes) if (far(m.root.position) < 300) animate(m, dt, 0); zooTick(dt); giftTick(dt); if (playing) { findTarget(); netTick(dt); labels(); mark('zoo', { x: 0, z: 92 }, 'Zoo'); mark('pole', POLE, 'Santa'); }
    if (rud && rud.caught === undefined) { const d = far(rud), on = d < 450; glowS.visible = on; if (on) { const s = 5 + Math.sin(time * 5) * 1.5 + d * .035; glowS.scale.set(s, s, 1); glowS.position.set(rud.x + Math.sin(rud.h) * 3.6, rud.y + 4.1, rud.z + Math.cos(rud.h) * 3.6); } if (playing) mark('rud', d < 300 ? rud : null, 'Red glow'); } else marks.rud.hidden = true;
    const p = toPole(P.x, P.z) < 120; if (playing && p && !seenPole) { toast('Santa says: Ho ho ho! Welcome to my grotto. Can you catch my cheeky elves?'); say('Ho ho ho! Welcome to my grotto!'); } if (p) seenPole = true; else if (toPole(P.x, P.z) > 300) seenPole = false;
    camera(dt); weather(dt); saveT += dt; if (playing && saveT > 6) { saveT = 0; save(); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (dt <= 0) return;
  if (!menu) { update(dt); renderer.render(scene, cam); }
  if (playing && !menu && raw < .5) { slowT += raw; if (++frames === 90) { const f = frames / slowT; frames = slowT = 0; if (f < 34) { if (ratio > 1) { ratio = 1; size(); } else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(m => { if (m.material) [].concat(m.material).forEach(x => x.needsUpdate = true); }); } else if (ratio > .7) { ratio = .7; size(); } } } }
}
addEventListener('pagehide', () => playing && save()); document.addEventListener('visibilitychange', () => document.hidden && playing && save());
requestAnimationFrame(t => { last = t; $('loading').hidden = true; $('play').hidden = false; frame(t + 16); });
joinCloud();
try { const hot = window.claude && claude.hot; if (hot) { hot.snapshot(() => { if (playing) save(true); return { playing }; }); if (hot.data && hot.data.playing) begin(); } } catch (e) { }
window.SAFARI = { S, P, wild, warp, openMenu, portrait, caught, get rud() { return rud; }, begin, throwNet, inp, update, zoom, get target() { return target; }, set track(v) { track = v; }, set going(v) { going = v; }, height, habitat };
})();
