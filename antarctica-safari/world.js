/* The land: it is made from maths, so it never runs out however far you fly. */
const ZOO = { x: 0, z: 0 }, POLE = { x: 900, z: -1500 };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
function hash(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function noise(x, z) { // -1 .. 1
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
}
const fbm = (x, z) => noise(x, z) * .6 + noise(x * 2.1 + 17, z * 2.1 + 5) * .28 + noise(x * 4.3 + 3, z * 4.3 + 31) * .12;
function rawHeight(x, z) {
  const base = 9 + fbm(x / 520 + 40, z / 520 + 12) * 34;
  let h = base + noise(x / 70, z / 70) * 2.6 * smooth(0, 8, base) + noise(x / 26, z / 26) * .7;
  const mask = smooth(.02, .5, fbm(x / 900 + 7.3, z / 900 + 3.9)) * smooth(-1, 12, base);
  if (mask > 0) { const r = 1 - Math.abs(noise(x / 190 + 9, z / 190)), r2 = 1 - Math.abs(noise(x / 75, z / 75 + 4)); h += mask * (r * r * 135 + r2 * r2 * 30 * r); }
  return Math.max(h, -9);
}
function height(x, z) {
  const a = Math.hypot(x - ZOO.x, z - ZOO.z), b = Math.hypot(x - POLE.x, z - POLE.z);
  if (a < 125) return 6; if (b < 120) return 9;
  let h = rawHeight(x, z);
  if (a < 260) h = lerp(6, h, smooth(125, 260, a));
  if (b < 270) h = lerp(9, h, smooth(120, 270, b));
  return h;
}
const CS = 120, SEG = 24, CELL = CS / SEG, VIEW = 4, chunks = new Map();
/* ground height exactly as drawn, so feet touch the snow */
function groundH(x, z) {
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS), c = chunks.get(cx + ',' + cz);
  if (!c) return height(x, z);
  const fx = (x - cx * CS) / CELL, fz = (z - cz * CS) / CELL, i = Math.min(SEG - 1, fx | 0), j = Math.min(SEG - 1, fz | 0), u = fx - i, v = fz - j, H = c.H, n = SEG + 1;
  const a = H[j * n + i], b = H[j * n + i + 1], d = H[(j + 1) * n + i], e = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
}
const landMat = new THREE.MeshLambertMaterial({ vertexColors: true });
function buildChunk(scene, cx, cz) {
  const n = SEG + 1, H = new Float32Array(n * n), ox = cx * CS, oz = cz * CS;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = height(ox + i * CELL, oz + j * CELL);
  const T = SEG * SEG * 6, P = new Float32Array(T * 3), N = new Float32Array(T * 3), C = new Float32Array(T * 3), col = new THREE.Color();
  let k = 0;
  const tri = (i1, j1, i2, j2, i3, j3) => {
    const q = [[i1, j1], [i2, j2], [i3, j3]].map(([i, j]) => [i * CELL, H[j * n + i], j * CELL]);
    const ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], uz = q[1][2] - q[0][2], vx = q[2][0] - q[0][0], vy = q[2][1] - q[0][1], vz = q[2][2] - q[0][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const h = (q[0][1] + q[1][1] + q[2][1]) / 3, r = hash(ox + i1 * 7 + i3, oz + j1 * 13 + j2);
    if (h < 1.3) col.setRGB(.62, .86, .95); else if (ny < .7 && h > 14) col.setRGB(.42 + r * .06, .4 + r * .05, .56 + r * .07);
    else if (ny < .8 && h > 14) col.setRGB(.72, .76, .92); else { const w = .95 + r * .05; col.setRGB(w * .93, w * .97, w * 1.02); }
    for (const p of q) { P.set(p, k); N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; col.toArray(C, k); k += 3; }
  };
  for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { tri(i, j, i, j + 1, i + 1, j); tri(i + 1, j, i, j + 1, i + 1, j + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const mesh = new THREE.Mesh(g, landMat); mesh.receiveShadow = true;
  const grp = new THREE.Group(); grp.position.set(ox, 0, oz); grp.add(mesh);
  // scenery
  const kit = new Kit(); let any = 0;
  for (let i = 0; i < 16; i++) {
    const r1 = hash(cx * 31 + i, cz * 17 + 5), r2 = hash(cx * 13 + 9, cz * 41 + i), r3 = hash(cx * 7 + i * 3, cz * 5 + i), x = r1 * CS, z = r2 * CS, wx = ox + x, wz = oz + z;
    const dz = Math.hypot(wx - ZOO.x, wz - ZOO.z), dp = Math.hypot(wx - POLE.x, wz - POLE.z);
    if (dz < 150 || dp < 128) continue;
    const y = height(wx, wz), s = .7 + r3 * .9;
    if (y < -1.5) {
      if (r3 < .3) { kit.add(new THREE.CylinderGeometry(4 * s, 4.6 * s, 1, 7), '#f4fbff', V(x, .1, z), null, V(1, 1, 1)); any = 1; }
      else if (r3 > .9) { kit.add(new THREE.DodecahedronGeometry(6 * s, 0).toIndexedSafe(), '#d6f3ff', V(x, 1, z), null, V(1, 1.5, .9)); kit.cone('#ffffff', x + 3, 0, z + 2, 4 * s, 13 * s); any = 1; }
    } else if (y < 60 && y > 1.5) {
      const near = smooth(900, 250, dp);
      if (r3 < near * .85) { any = 1; kit.limb('#6b4736', [x, y - .5, z], [x, y + 2 * s, z], .45 * s, .35 * s);
        for (let q = 0; q < 3; q++) { const b = y + (1.4 + q * 1.9) * s, R = (2.7 - q * .7) * s; kit.cone('#1f6b57', x, b, z, R, 3.1 * s); kit.cone('#ffffff', x, b + 1.15 * s, z, R * .68, 2.1 * s); } }
      else if (r3 > .9) { any = 1; const c = ['#7fe3ff', '#a9b8ff', '#d2a6ff'][i % 3]; for (let q = 0; q < 4; q++) kit.cone(c, x + Math.cos(q * 1.9) * s, y - .5, z + Math.sin(q * 1.9) * s, .6 * s, (q ? 2.6 : 5) * s, [Math.sin(q * 1.9) * (q ? .4 : 0), 0, -Math.cos(q * 1.9) * (q ? .4 : 0)]); }
      else if (r3 > .82) { any = 1; kit.ball('#77728f', x, y, z, 1.7 * s, 1.3 * s, 1.5 * s); kit.ball('#ffffff', x, y + .6 * s, z, 1.4 * s, .85 * s, 1.25 * s); }
      else if (r3 > .8) { any = 1; kit.ball('#fff', x, y + 1, z, 1.3); kit.ball('#fff', x, y + 2.7, z, .95); kit.ball('#fff', x, y + 4, z, .7); kit.cone('#ff8a2b', x, y + 4, z + .6, .15, .9, [1.57, 0, 0]); kit.ring('#e3203a', x, y + 3.4, z, .65, .2, [1.57, 0, 0]); eyes(kit, .25, 4.2 + y, z + .62, .1); }
    }
  }
  if (any) { const m = new THREE.Mesh(mergeList(kit.g.body.list), MAT); m.castShadow = m.receiveShadow = true; grp.add(m); }
  scene.add(grp);
  return { grp, H, cx, cz };
}
THREE.BufferGeometry.prototype.toIndexedSafe = function () { if (!this.index) this.setIndex([...Array(this.attributes.position.count).keys()]); return this; };
function updateChunks(scene, x, z, budget) {
  const cx = Math.floor(x / CS), cz = Math.floor(z / CS), want = [];
  for (let j = -VIEW; j <= VIEW; j++) for (let i = -VIEW; i <= VIEW; i++) if (i * i + j * j <= VIEW * VIEW + 3 && !chunks.has((cx + i) + ',' + (cz + j))) want.push([i * i + j * j, cx + i, cz + j]);
  want.sort((a, b) => a[0] - b[0]);
  for (const [, i, j] of want.slice(0, budget)) chunks.set(i + ',' + j, buildChunk(scene, i, j));
  for (const [k, c] of chunks) if (Math.max(Math.abs(c.cx - cx), Math.abs(c.cz - cz)) > VIEW + 1) { scene.remove(c.grp); c.grp.children.forEach(m => m.geometry.dispose()); chunks.delete(k); }
}
/* ---------- place names: the same spot always has the same name ---------- */
const NAME1 = ['Penguin', 'Snowflake', 'Frosty', 'Whistling', 'Polar', 'Icicle', 'Crystal', 'Silver', 'Shiver', 'Blizzard', 'Walrus', 'Moonlight', 'Mammoth', 'Yeti', 'Dragon', 'Twinkle', 'Snowball', 'Marshmallow', 'Diamond', 'Woolly', 'Thunder', 'Jingle', 'Sleepy', 'Giant'];
const NAME2 = { sea: ['Sea', 'Bay', 'Water', 'Lagoon'], mtn: ['Mountains', 'Peaks', 'Mountain', 'Heights'], snow: ['Plains', 'Valley', 'Fields', 'Hills', 'Land'] };
function placeName(x, z) {
  if (Math.hypot(x - POLE.x, z - POLE.z) < 125) return ['pole', 'Santa’s Grotto'];
  if (Math.hypot(x - ZOO.x, z - ZOO.z) < 135) return ['zoo', 'My Zoo'];
  const h = height(x, z), k = h < 0 ? 'sea' : h > 34 ? 'mtn' : 'snow', i = Math.floor(x / 550), j = Math.floor(z / 550), n = NAME2[k];
  return [k, NAME1[hash(i * 3 + 11, j * 5 + k.length) * NAME1.length | 0] + ' ' + n[hash(i + 71, j + k.length * 9) * n.length | 0]];
}
/* ---------- signs ---------- */
function signTexture(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); rr(g, 2, 2, w - 4, h - 4, 34); g.fill(); g.fillStyle = bg; g.beginPath(); rr(g, 12, 12, w - 24, h - 24, 26); g.fill();
  let s = h * .5; do { g.font = `700 ${s}px Fredoka, "Arial Rounded MT Bold", sans-serif`; s -= 2; } while (g.measureText(text).width > w - 56);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
function rr(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); }
function signSprite(text, bg, fg, width) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTexture(text, bg, fg) })); s.scale.set(width, width / 4, 1); return s; }
function bakeStatic(kit, scene, x, y, z) {
  const g = assemble(bake(kit)).root; g.traverse(m => { if (m.isMesh) m.receiveShadow = m.material === MAT; }); g.position.set(x, y, z); scene.add(g); return g;
}
/* ---------- the zoo ---------- */
const PEN = { cols: 6, size: 24, gap: 9 };
const penAt = i => ({ x: ZOO.x + (i % 6 - 2.5) * 33, z: ZOO.z + 62 - (i / 6 | 0) * 31 });
function buildZoo(scene) {
  const k = new Kit(), posts = '#8a5a3c', rail = '#b97b4f';
  SPECIES.forEach((s, i) => {
    const p = penAt(i), a = 12, sea = s.type === 'whale';
    if (sea) k.add(new THREE.CylinderGeometry(11, 11, .3, 28), '#1e86b8', V(p.x, .15, p.z), null, V(1, 1, 1)), k.ring('#e9f7ff', p.x, .2, p.z, 11.2, .7, [1.57, 0, 0]);
    else k.box({ a: '#dff0fb', b: '#e6e2f7', m: '#fbe3ee', s: '#fde9d6' }[s.from], p.x, .05, p.z, 23, .12, 23);
    for (let q = 0; q < 4; q++) for (const e of [-1, 1]) { const o = -a + q * 8; k.box(posts, p.x + o + (q === 3 ? 0 : 0), .9, p.z + e * a, .5, 1.8, .5); k.ball('#fff', p.x + o, 1.85, p.z + e * a, .45, .25, .45); k.box(posts, p.x + e * a, .9, p.z + o, .5, 1.8, .5); k.ball('#fff', p.x + e * a, 1.85, p.z + o, .45, .25, .45); }
    for (const e of [-1, 1]) for (const y of [.65, 1.35]) { k.box(rail, p.x, y, p.z + e * a, 24, .22, .18); k.box(rail, p.x + e * a, y, p.z, .18, .22, 24); }
  });
  const gz = 92; // the gate
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) k.limb(i % 2 ? '#e3203a' : '#ffffff', [s * 13, i * 1.3, gz], [s * 13, i * 1.3 + 1.3, gz], .9, .9); k.ball('#ffc93c', s * 13, 12.6, gz, 1.5); for (let i = 0; i < 4; i++) { k.ball(i % 2 ? '#7fe3ff' : '#c4f1ff', s * (17 + i * 2.6), .8, gz, 1.4, 1.1, 1.2); } }
  bakeStatic(k, scene, ZOO.x, 6, ZOO.z);
  const sign = signSprite('MY ANTARCTIC ZOO', '#0f7d8f', '#fff', 26); sign.position.set(0, 18, gz); scene.add(sign); return sign;
}
/* ---------- the North Pole ---------- */
const SOLID = [];
function buildPole(scene) {
  const k = new Kit(), solid = (x, z, r, h) => SOLID.push({ x: POLE.x + x, z: POLE.z + z, r, h });
  const px = -33, pz = 22; // the pole itself
  for (let i = 0; i < 14; i++) k.limb(i % 2 ? '#e3203a' : '#ffffff', [px, i * 1.3, pz], [px, i * 1.3 + 1.3, pz], 1.1, 1.1);
  k.ball('#ffd34d', px, 19.8, pz, 2.3, 2.3, 2.3, null, true); k.ball('#fff', px, 0, pz, 4.4, 1.4, 4.4); solid(px, pz, 5, 21);
  // grotto: a snowy hill with a glowing door
  const gx = 0, gz = -58;
  k.ball('#ffffff', gx, 0, gz, 27, 21, 20); k.ball('#f2f6ff', gx - 20, 0, gz - 4, 16, 12, 14); k.ball('#f2f6ff', gx + 21, 0, gz - 3, 17, 13, 14); solid(gx, gz, 24, 21); solid(gx - 20, gz - 4, 14, 12); solid(gx + 21, gz - 3, 15, 13);
  k.ball('#8a4b2d', gx, 4.5, gz + 17, 8.6, 10, 5); k.ball('#5b2c20', gx, 4, gz + 20.5, 6.4, 8, 2.4); k.ball('#ffb648', gx, 3.6, gz + 21.6, 5.4, 7, 1.7, null, true); k.box('#ffffff', gx, -.8, gz + 21, 16, 2, 6);
  k.box('#7c3424', gx, 5, gz + 23.2, .5, 9, .3); k.box('#7c3424', gx, 6, gz + 23.2, 8, .45, .3);
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) k.limb(i % 2 ? '#e3203a' : '#fff', [s * 9.5, i * 1.3, gz + 23], [s * 9.5, i * 1.3 + 1.3, gz + 23], .75, .75); let p = [s * 9.5, 10.4, gz + 23]; for (let i = 1; i < 6; i++) { const a = i / 5 * Math.PI, q = [s * (7.5 + Math.cos(a) * 2), 10.4 + Math.sin(a) * 2.4, gz + 23]; k.limb(i % 2 ? '#fff' : '#e3203a', p, q, .75, .75); p = q; }
    k.ball('#fff', s * 15, 7, gz + 14.6, 3, 3, 1); k.ball('#ffd98a', s * 15, 7, gz + 15.2, 2.3, 2.3, .9, null, true); k.box('#7c3424', s * 15, 7, gz + 16.1, 4.4, .3, .2); k.box('#7c3424', s * 15, 7, gz + 16.1, .3, 4.4, .2); }
  k.box('#9b3b2e', gx + 9, 19, gz - 3, 4.6, 9, 4.6); k.box('#fff', gx + 9, 23.8, gz - 3, 5.6, 1.4, 5.6);
  // workshop and gingerbread houses
  const house = (x, z, w, wall, roof, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
    const bx = (col, a, y, b, ww, hh, dd, g) => { const [X, Z] = at(a, b); k.box(col, X, y, Z, ww, hh, dd, [0, ry, 0], g); };
    bx(wall, 0, w * .32, 0, w, w * .64, w * .85);
    for (const e of [-1, 1]) { const [X, Z] = at(e * w * .3, 0); k.add(BOX, roof, V(X, w * .86, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, -e * .8, 'YXZ')), V(w * .9, .5, w * 1.05)); k.add(BOX, '#fff', V(X, w * .86 + .5, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, -e * .8, 'YXZ')), V(w * .88, .6, w * 1.08)); }
    bx(wall, 0, w * .75, 0, w * .5, w * .34, w * .82);
    bx('#6b2a20', 0, w * .2, w * .43, w * .24, w * .4, .3); for (const e of [-1, 1]) { bx('#fff', e * w * .32, w * .34, w * .43, w * .24, w * .24, .3); bx('#ffd36b', e * w * .32, w * .34, w * .44, w * .18, w * .18, .35, true); }
    for (let i = 0; i < 7; i++) { const [X, Z] = at((i - 3) * w * .16, w * .52), y = w * (1.02 - Math.abs(i - 3) * .155); k.ball(['#ff3b4e', '#36c96b', '#ffd23b', '#46b4ff'][i % 4], X, y, Z, .45, .45, .45, null, true); }
    solid(x, z, w * .72, w * 1.2);
  };
  house(-62, -22, 22, '#c23b34', '#5b2c20', .7); house(66, -34, 17, '#c98443', '#8e4f25', -.75); house(74, 6, 13, '#d9954f', '#8e4f25', -1.3); house(-74, 14, 13, '#d9954f', '#8e4f25', 1.35);
  // the giant tree
  const tx = 40, tz = 26; k.limb('#6b4736', [tx, 0, tz], [tx, 6, tz], 2, 1.6); solid(tx, tz, 8, 40);
  for (let q = 0; q < 6; q++) { const y = 3.5 + q * 5, R = 11 - q * 1.65; k.cone(q % 2 ? '#17704f' : '#1c805a', tx, y, tz, R, 9.5 - q * .4); for (let i = 0; i < 12 - q; i++) { const a = i / (12 - q) * 6.283 + q; k.ball(['#ff3b4e', '#ffd23b', '#46b4ff', '#ff7ad1', '#ffffff'][(i + q) % 5], tx + Math.cos(a) * R * .93, y + .5, tz + Math.sin(a) * R * .93, .6, .6, .6, null, true); } }
  for (let i = 0; i < 5; i++) k.cone('#ffe15a', tx, 39.5, tz, .8, 3.2, [0, 0, i * 1.2566], true); k.ball('#ffe15a', tx, 39.5, tz, 1.1, 1.1, 1.1, null, true);
  // lamps, candy canes, piles of gifts
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -26 + i * 17, x = s * 13; k.limb('#2c2f45', [x, 0, z], [x, 5.4, z], .22, .18); k.ball('#ffe39a', x, 6, z, .95, 1.1, .95, null, true); k.cone('#2c2f45', x, 6.8, z, 1.1, .9); k.ball('#fff', x, 7.5, z, .6, .3, .6); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.5 + i % 7, x = tx + Math.cos(a) * (7 + r * .4), z = tz + Math.sin(a) * (7 + r * .4), w = 1.4 + i % 3 * .6; giftBox(k, x, w / 2, z, w, i); }
  bakeStatic(k, scene, POLE.x, 9, POLE.z);
  const a = signSprite('SANTA’S GROTTO', '#c21d33', '#fff', 24); a.position.set(POLE.x, 9 + 19, POLE.z - 36); scene.add(a);
  const b = signSprite('NORTH POLE', '#0f7d8f', '#fff', 14); b.position.set(POLE.x + px, 9 + 25, POLE.z + pz); scene.add(b);
}
const GIFT = [['#e3203a', '#ffd34d'], ['#1f9d52', '#ffffff'], ['#3b6fe0', '#ffd34d'], ['#a24ad8', '#ffffff'], ['#ff8a2b', '#ffffff'], ['#ffffff', '#e3203a']];
function giftBox(k, x, y, z, w, i) { const [a, b] = GIFT[i % 6], r = [0, i, 0]; k.box(a, x, y, z, w, w, w, r); k.box(b, x, y, z, w * 1.03, w * 1.03, w * .2, r); k.box(b, x, y, z, w * .2, w * 1.03, w * 1.03, r); for (const s of [-1, 1]) k.ball(b, x + s * w * .2, y + w * .62, z, w * .22, w * .15, w * .12, [0, 0, s * .5]); }
