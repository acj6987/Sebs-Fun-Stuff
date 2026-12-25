/* Every creature in the safari: what it is, and how to build it out of simple shapes.
   Models face +z, stand on y = 0, and are split into parts so legs, wings and tails can move. */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), FWD = V(0, 0, 1);
const SPH = new THREE.SphereGeometry(1, 14, 10), DOT = new THREE.SphereGeometry(1, 7, 5);
const BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 8);
const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

class Kit {
  constructor() { this.g = {}; this.part('body', 0, 0, 0); }
  part(name, x, y, z) { this.g[name] = { pivot: V(x, y, z), list: [], glow: [] }; this.cur = this.g[name]; return this; }
  add(geo, color, pos, quat, scale, glow) {
    const m = new THREE.Matrix4().compose(pos.clone().sub(this.cur.pivot), quat || new THREE.Quaternion(), scale);
    (glow ? this.cur.glow : this.cur.list).push({ geo, m, c: new THREE.Color(color) });
  }
  ball(c, x, y, z, rx, ry = rx, rz = rx, rot, glow) {
    const q = rot && new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
    this.add(Math.max(rx, ry, rz) < .13 ? DOT : SPH, c, V(x, y, z), q, V(rx, ry, rz), glow);
  }
  box(c, x, y, z, w, h, d, rot, glow) {
    this.add(BOX, c, V(x, y, z), rot && new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(w, h, d), glow);
  }
  cone(c, x, y, z, r, h, rot, glow) { // y is the base
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0])));
    this.add(CONE, c, V(0, h / 2, 0).applyQuaternion(q).add(V(x, y, z)), q, V(r, h, r), glow);
  }
  limb(c, a, b, r1, r2 = r1, glow) {
    a = V(...a); b = V(...b);
    const d = b.clone().sub(a), len = d.length();
    this.add(new THREE.CylinderGeometry(r2, r1, len, 8), c, a.add(b).multiplyScalar(.5),
      new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1), glow);
  }
  ring(c, x, y, z, r, tube, rot, glow) {
    this.add(new THREE.TorusGeometry(r, tube, 6, 18), c, V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1), glow);
  }
  spot(x, y, z, n, s, dark, light) {
    const q = new THREE.Quaternion().setFromUnitVectors(FWD, n.normalize());
    this.add(DOT, dark, V(x, y, z), q, V(s, s, s * .3));
    if (light) this.add(DOT, light, V(x, y, z).addScaledVector(n, s * .13), q, V(s * .52, s * .52, s * .28));
  }
}
function mergeList(list) {
  let nv = 0, ni = 0;
  for (const i of list) { nv += i.geo.attributes.position.count; ni += i.geo.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
  let v = 0, k = 0;
  for (const it of list) {
    const g = it.geo.clone().applyMatrix4(it.m), n = g.attributes.position.count;
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3);
    for (let j = 0; j < n; j++) it.c.toArray(C, (v + j) * 3);
    for (let j = 0; j < g.index.count; j++) I[k++] = g.index.array[j] + v;
    v += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
const bake = kit => Object.entries(kit.g).map(([name, p]) =>
  ({ name, pivot: p.pivot, geo: p.list.length && mergeList(p.list), glow: p.glow.length && mergeList(p.glow) }));
function assemble(baked, scale = 1) {
  const root = new THREE.Group(), parts = {};
  for (const b of baked) {
    const g = new THREE.Group(); g.position.copy(b.pivot);
    if (b.geo) { const m = new THREE.Mesh(b.geo, MAT); m.castShadow = true; g.add(m); }
    if (b.glow) g.add(new THREE.Mesh(b.glow, GLOW));
    root.add(g); parts[b.name] = g;
  }
  root.scale.setScalar(scale);
  return { root, parts };
}

/* ---------- body plans ---------- */
function eyes(k, x, y, z, r) {
  for (const s of [-1, 1]) { k.ball('#15131c', s * x, y, z, r); k.ball('#ffffff', s * x * 1.02, y + r * .4, z + r * .72, r * .36); }
}
function antlers(k, x, y, z, s, c) {
  for (const d of [-1, 1]) {
    const p = (a, b, e) => [x + d * a * s, y + b * s, z + e * s];
    const L = (a, b, r1, r2) => { k.limb(c, a, b, r1 * s, r2 * s); k.ball(c, ...b, r2 * s); };
    L(p(.12, 0, 0), p(.5, .55, -.25), .1, .085); L(p(.5, .55, -.25), p(.78, 1.15, -.2), .085, .07);
    L(p(.78, 1.15, -.2), p(.62, 1.75, .1), .07, .045); L(p(.3, .28, -.12), p(.38, .62, .4), .07, .04);
    L(p(.5, .55, -.25), p(1.0, .85, .1), .065, .04); L(p(.78, 1.15, -.2), p(1.2, 1.55, -.1), .06, .04);
    L(p(.78, 1.15, -.2), p(.72, 1.6, -.6), .06, .04);
  }
}
function quad(k, o) {
  const { leg, W, H, L, c } = o, by = leg + H * .75, b = o.belly || c, hr = o.head;
  const lumps = [[0, 1, 1, 1], [.55, .95, 1.02, .5], [-.55, .97, .98, .5]]; // z, w, h, length
  k.part('body', 0, by, 0);
  for (const [z, w, h, l] of lumps) k.ball(z > 0 && o.chest || c, 0, by, z * L, w * W, h * H, l * L);
  k.ball(b, 0, by - H * .22, 0, W * .86, H * .84, L * .92);
  if (o.hump) k.ball(o.hair || c, 0, by + H * .55, L * .45, W * .8, H * .75, L * .5);
  if (o.skirt) for (let i = 0; i < 14; i++) for (const s of [-1, 1])
    { const z = (i / 13 * 2 - 1) * .92; k.cone(o.skirt, s * W * (.35 + .62 * Math.sqrt(1 - z * z)), by + H * .35, z * L, .2 * H + .05, H * (1.1 + i % 3 * .12), [Math.PI, 0, s * .1]); }
  if (o.spots) {
    const rows = o.rows || 7;
    for (let i = 0; i < rows; i++) {
      const z = ((i + .5) / rows * 2 - 1) * .93;
      const f = Math.max(...lumps.map(([lz, w, , l]) => w * Math.sqrt(Math.max(0, 1 - ((z - lz) / l) ** 2))));
      for (let j = 0; j < 7; j++) {
        const a = -.35 + (j + (i % 2 ? .5 : 0)) / 6.5 * 3.84, x = Math.cos(a), y = Math.sin(a);
        k.spot(x * W * f, by + y * H * f, z * L, V(x / W, y / H, z * .3 / L), W * .2 * (.85 + .3 * ((i * 7 + j * 3) % 5) / 5), o.spots, o.spotIn);
      }
    }
  }
  if (o.stripes) for (let i = 0; i < 5; i++) { const z = (i - 2) * .36; k.ring(o.stripes, 0, by, z * L, W * 1.0 * Math.sqrt(1 - z * z * .55), W * .1, [0, 0, 0]); }
  if (o.shell) {
    k.ball(o.shell, 0, by + H * .15, 0, W * 1.25, H * 1.25, L * 1.1);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, r = Math.sqrt(i / 11) * .8;
      k.cone(i % 2 ? '#8ef1ff' : '#c79bff', Math.cos(a) * r * W, by + H * 1.15 * Math.sqrt(1 - r * r), Math.sin(a) * r * L, .2, .85 - r * .35, [Math.sin(a) * r * .8, 0, -Math.cos(a) * r * .8], true); }
  }
  if (o.spikes) for (let i = 0; i < 6; i++) k.cone(o.spikes, 0, by + H * .85 - Math.abs(i - 2.5) * .05, (1 - i / 2.6) * L * .8, .13, .42, [-.3, 0, 0]);
  // legs
  [['legA', 1, 1], ['legB', -1, 1], ['legC', 1, -1], ['legD', -1, -1]].forEach(([n, sx, sz]) => {
    const x = sx * W * .56, z = sz * L * .62, top = by - H * .15, r = o.lw || W * .32;
    k.part(n, x, top, z);
    k.limb(o.legc || c, [x, r * .4, z], [x, top, z], r * .72, r * 1.15);
    k.ball(o.paw || c, x, r * .55, z + r * .25, r * .95, r * .6, r * 1.2);
    if (o.spots && !o.plainLegs) for (let i = 0; i < 3; i++) k.spot(x + sx * r * .9, top * (.35 + i * .2), z + (i % 2 - .5) * r * .5, V(sx, 0, .1), r * .36, o.spots);
  });
  // head and neck
  const hy = by + H * .55 + o.neck, hz = L * .95 + (o.reach ?? hr * .5);
  k.part('head', 0, by + H * .2, L * .7);
  k.limb(o.chest || c, [0, by + H * .15, L * .6], [0, hy - hr * .15, hz - hr * .2], W * .72, hr * .72);
  if (o.ruff) k.ball(o.ruff, 0, hy - hr * .5, hz - hr * .5, hr * 1.05, hr * 1.05, hr * .8);
  k.ball(o.face || c, 0, hy, hz, hr * .95, hr * .92, hr);
  const sn = o.snout ?? .55, nz = hz + hr * (.72 + sn), ny = hy - hr * .22;
  k.ball(o.muzzle || b, 0, ny - hr * .05, hz + hr * .7, hr * (o.sw || .5), hr * .42, hr * sn);
  if (!o.trunk) k.ball(o.nose || '#241c26', 0, ny + hr * .12, nz - hr * .04, hr * (o.noseR || .17), hr * (o.noseR || .13), hr * (o.noseR || .13), null, o.noseGlow);
  eyes(k, hr * .5, hy + hr * .22, hz + hr * .77, hr * .16);
  if (o.brow) for (const s of [-1, 1]) k.ball(o.brow, s * hr * .5, hy + hr * .5, hz + hr * .7, hr * .25, hr * .09, hr * .12);
  for (const s of [-1, 1]) {
    const x = s * hr * .62, y = hy + hr * .68, e = o.earc || c, inn = '#f3a7b4';
    if (o.ears === 'round') { k.ball(e, x, y, hz - hr * .1, hr * .3, hr * .32, hr * .16); k.ball(o.earIn || inn, x, y, hz + hr * .02, hr * .17, hr * .19, hr * .1); }
    if (o.ears === 'point') { k.cone(e, x * .85, y - hr * .1, hz - hr * .1, hr * .3, hr * .75, [0, 0, -s * .18]); k.cone(o.earIn || inn, x * .85, y - hr * .02, hz + hr * .03, hr * .16, hr * .5, [0, 0, -s * .18]); }
    if (o.ears === 'long') { k.ball(e, x * .6, y + hr * .8, hz - hr * .25, hr * .24, hr * 1.05, hr * .14, [-.18, 0, -s * .14]); k.ball(inn, x * .6, y + hr * .8, hz - hr * .14, hr * .13, hr * .85, hr * .1, [-.18, 0, -s * .14]); }
    if (o.ears === 'leaf') { k.ball(e, s * hr * 1.12, hy + hr * .42, hz - hr * .3, hr * .5, hr * .2, hr * .15, [0, 0, s * .35]); k.ball(inn, s * hr * 1.14, hy + hr * .42, hz - hr * .2, hr * .33, hr * .12, hr * .1, [0, 0, s * .35]); }
    if (o.ears === 'flap') k.ball(e, s * hr * 1.0, hy, hz - hr * .3, hr * .16, hr * .6, hr * .45, [0, 0, s * .25]);
    if (o.tusks) { const t = o.tusks; k.limb('#fff6df', [s * hr * .45, ny - hr * .2, hz + hr * .75], [s * hr * .7, ny - hr * .95 * t, hz + hr * (1 + t * .5)], hr * .12, hr * .09); k.limb('#fff6df', [s * hr * .7, ny - hr * .95 * t, hz + hr * (1 + t * .5)], [s * hr * .5, ny - hr * .5 * t, hz + hr * (1.1 + t)], hr * .09, hr * .02); }
    if (o.curl) { k.limb('#6e5a45', [s * hr * .2, hy + hr * .85, hz], [s * hr * 1.1, hy + hr * .35, hz], hr * .22, hr * .2); k.limb('#d9c7a5', [s * hr * 1.1, hy + hr * .35, hz], [s * hr * 1.35, hy + hr * .05, hz + hr * .55], hr * .19, hr * .05); }
    if (o.spots) for (let i = 0; i < 4; i++) { const a = .55 + i * .42; k.spot(s * Math.cos(a) * hr * .9, hy + Math.sin(a) * hr * .88, hz + hr * (.1 - i % 2 * .35), V(s * Math.cos(a), Math.sin(a), 0), hr * .13, o.spots); }
  }
  if (o.trunk) { let p = [0, ny, hz + hr * .8]; for (const [y, z, r] of [[-.7, .45, .27], [-1.4, .5, .22], [-1.95, .85, .17], [-2.0, 1.25, .13]]) { const q = [0, ny + y * hr, hz + hr * (.8 + z)]; k.limb(c, p, q, hr * r * 1.2, hr * r); k.ball(c, ...q, hr * r); p = q; } k.ball(o.hair || c, 0, hy + hr * .85, hz - hr * .1, hr * .6, hr * .4, hr * .6); }
  if (o.antlers) antlers(k, 0, hy + hr * .75, hz - hr * .15, o.antlerS || hr * 1.5, o.antlers);
  if (o.scarf) { k.ring(o.scarf, 0, hy - hr * .85, hz - hr * .65, hr * .82, hr * .2, [1.1, 0, 0]); k.box(o.scarf, hr * .5, by - H * .1, L + hr * .2, hr * .35, H * 1.1, .08, [.15, 0, .1]); }
  if (o.bells) { k.ring('#c81f38', 0, by + H * .35, L * .98, hr * .85, hr * .13, [1.0, 0, 0]); for (let i = -2; i < 3; i++) k.ball('#ffc93c', i * hr * .32, by + H * .02 + Math.abs(i) * .05, L * 1.02 + hr * .55 - Math.abs(i) * .06, hr * .16); }
  // tail
  const ty = by + H * .3, tz = -L * .98;
  k.part('tail', 0, ty, tz);
  if (o.tail === 'puff') k.ball(o.tailc || c, 0, ty + .02, tz - .05, W * .4, W * .42, W * .42);
  if (o.tail === 'bush') { k.ball(c, 0, ty - .05, tz - L * .45, W * .42, W * .42, L * .6, [.25, 0, 0]); k.ball(o.tailc || c, 0, ty + .08, tz - L * .95, W * .3, W * .3, L * .3, [.25, 0, 0]); if (o.stripes) for (let i = 0; i < 3; i++) k.ring(o.stripes, 0, ty - .1 + i * .06, tz - L * (.2 + i * .28), W * .38, W * .08, [.25, 0, 0]); }
  if (o.tail === 'long') { let p = [0, ty, tz]; [[-.1, -.4], [.0, -.8], [.3, -1.12], [.68, -1.25], [1.02, -1.12]].forEach(([y, z], i) => { const q = [0, ty + y * L, tz + z * L]; k.limb(c, p, q, W * .27, W * .29); k.ball(i > 1 || !o.spots ? c : c, ...q, W * .29); if (o.spots) k.ring(o.spots, 0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, W * .27, W * .07, [i < 2 ? .1 : i < 3 ? .8 : 1.35, 0, 0]); p = q; }); k.ball(o.spots || c, ...p, W * .31); }
  if (o.tail === 'taper') { k.limb(c, [0, ty, tz + .1], [0, ty - .25, tz - L * .8], W * .5, W * .22); k.limb(c, [0, ty - .25, tz - L * .8], [0, ty + .05, tz - L * 1.35], W * .22, W * .05); k.cone(o.spikes || c, 0, ty, tz - L * 1.3, .2, .45, [-1.5, 0, 0]); }
  if (o.wings) for (const s of [-1, 1]) {
    const y = by + H * .6, z = L * .25;
    k.part(s > 0 ? 'wingL' : 'wingR', s * W * .6, y, z);
    k.limb(o.wingc, [s * W * .6, y, z], [s * 1.5, y + .75, z - .1], .1, .07); k.limb(o.wingc, [s * 1.5, y + .75, z - .1], [s * 2.6, y + .35, z - .6], .07, .03);
    k.ball(o.wings, s * 1.15, y + .32, z - .45, .85, .04, .55, [0, 0, s * .42]); k.ball(o.wings, s * 1.95, y + .5, z - .5, .75, .04, .45, [0, 0, -s * .25]);
  }
}
function penguin(k, o) {
  const h = o.h, w = h * .3;
  k.part('body', 0, h * .1, 0);
  k.ball(o.c, 0, h * .45, 0, w, h * .4, w * .92); k.ball(o.belly, 0, h * .43, w * .2, w * .82, h * .35, w * .8);
  if (o.gold) for (const s of [-1, 1]) k.ball(o.gold, s * w * .5, h * .72, w * .28, w * .34, h * .08, w * .3);
  k.limb(o.c, [0, h * .15, -w * .6], [0, h * .04, -w * 1.3], w * .35, w * .08);
  k.part('head', 0, h * .78, 0);
  const r = h * .165 * (o.big || 1), y = h * .87;
  k.ball(o.headc || o.c, 0, y, 0, r, r, r); if (o.face) k.ball(o.face, 0, y - r * .05, r * .3, r * .82, r * .72, r * .78);
  k.cone(o.beak || '#f28c28', 0, y - r * .12, r * .85, r * .22, r * .85, [Math.PI / 2 + .1, 0, 0]);
  eyes(k, r * .48, y + r * .2, r * .84, r * .17);
  if (o.horn) { ['#ffd34d', '#ff8fc7', '#ffd34d', '#8fdcff'].forEach((c, i) => k.cone(c, 0, y + r * (.85 + i * .42), r * (.3 + i * .09), r * (.34 - i * .07), r * .75, [.22, 0, 0])); ['#ff6fae', '#ffb03b', '#58c7f5', '#a77bf0'].forEach((c, i) => k.ball(c, 0, y + r * (.75 - i * .55), -r * (.7 + i * .12), r * .3, r * .42, r * .42)); }
  if (o.earmuffs) { k.ring('#e3344b', 0, y, 0, r * 1.05, r * .09, [0, 0, 0]); for (const s of [-1, 1]) k.ball('#e3344b', s * r * 1.05, y, 0, r * .28, r * .36, r * .36); }
  for (const s of [-1, 1]) {
    k.part(s > 0 ? 'legA' : 'legB', s * w * .45, h * .12, 0); k.ball(o.foot || '#f28c28', s * w * .45, h * .035, w * .35, w * .3, h * .035, w * .5);
    k.part(s > 0 ? 'wingL' : 'wingR', s * w * .85, h * .68, 0); k.ball(o.c, s * w * 1.08, h * .47, 0, w * .14, h * .25, w * .38, [0, 0, s * .18]);
  }
}
function seal(k, o) {
  const L = o.L, r = o.r;
  k.part('body', 0, r, 0);
  k.ball(o.c, 0, r * .85, 0, r, r * .85, L * .62); k.ball(o.c, 0, r * .6, -L * .48, r * .55, r * .5, L * .42); k.ball(o.belly, 0, r * .62, L * .08, r * .94, r * .62, L * .58);
  if (o.spots) for (let i = 0; i < 30; i++) { const a = i * 2.4, z = (i / 30 * 2 - 1) * .8, f = Math.sqrt(1 - z * z), u = .35 + (Math.sin(a) + 1) * 1.2; k.spot(Math.cos(u) * r * f, r * .85 + Math.sin(u) * r * .85 * f, z * L * .62, V(Math.cos(u), Math.sin(u), 0), r * .11 * (1 + i % 3 * .3), o.spots); }
  for (const s of [-1, 1]) k.ball(o.fin || o.c, s * r * 1.15, r * .25, L * .22, r * .6, r * .1, r * .32, [0, s * .4, -s * .25]);
  k.part('head', 0, r, L * .45);
  const hy = r * 1.5, hz = L * .62 + (o.long || 0), hr = r * .62;
  k.limb(o.c, [0, r * .85, L * .32], [0, hy - .05, hz], r * .8, hr * .8); k.ball(o.c, 0, hy, hz, hr, hr * .9, hr * (o.long ? 1.35 : 1));
  for (const s of [-1, 1]) { k.ball(o.muzzle || o.belly, s * hr * .3, hy - hr * .28, hz + hr * (o.long ? 1.05 : .72), hr * .4, hr * .32, hr * .42); if (o.tusks) k.limb('#fff6df', [s * hr * .35, hy - hr * .4, hz + hr], [s * hr * .42, hy - hr * 1.75, hz + hr * 1.12], hr * .13, hr * .06); }
  k.ball('#241c26', 0, hy - hr * .08, hz + hr * (o.long ? 1.45 : 1.08), hr * .16, hr * .12, hr * .1);
  eyes(k, hr * .52, hy + hr * .22, hz + hr * (o.long ? .95 : .74), hr * .18);
  k.part('tail', 0, r * .5, -L * .8);
  for (const s of [-1, 1]) k.ball(o.fin || o.c, s * r * .3, r * .42, -L * 1.0, r * .24, r * .09, r * .55, [0, -s * .4, 0]);
}
function whale(k, o) {
  const L = o.L, r = o.r;
  k.part('body', 0, 0, 0);
  k.ball(o.c, 0, 0, 0, r, r * .95, L * .55); k.ball(o.belly, 0, -r * .22, L * .06, r * .92, r * .78, L * .5); k.ball(o.c, 0, .05, -L * .42, r * .5, r * .45, L * .34);
  if (o.patch) for (const s of [-1, 1]) { k.ball(o.patch, s * r * .66, r * .38, L * .29, r * .13, r * .2, r * .42, [0, 0, s * .5]); }
  if (o.fin) k.cone(o.c, 0, r * .8, -L * .03, r * .34, o.fin, [-.35, 0, 0]);
  for (const s of [-1, 1]) { k.ball('#15131c', s * r * .7, r * .08, L * .37, r * .09); k.ball('#fff', s * r * .76, r * .12, L * .38, r * .035); k.ball(o.finc || o.c, s * r * 1.15, -r * .35, L * .15, r * .75, r * .1, r * .32, [0, s * .5, -s * .35]); }
  if (o.horn) for (let i = 0; i < 6; i++) k.limb(i % 2 ? '#fff6df' : '#e4d2ae', [0, r * .12, L * .52 + i * o.horn / 6], [0, r * .12, L * .52 + (i + 1) * o.horn / 6], .16 - i * .023, .14 - i * .023);
  if (o.spots) for (let i = 0; i < 26; i++) { const u = .3 + (i * .618 % 1) * 2.5, z = (i / 26 * 2 - 1) * .8, f = Math.sqrt(1 - z * z); k.spot(Math.cos(u) * r * f, Math.sin(u) * r * .95 * f, z * L * .55, V(Math.cos(u), Math.sin(u), 0), r * .1, o.spots); }
  k.part('tail', 0, 0, -L * .65);
  for (const s of [-1, 1]) k.ball(o.c, s * r * .55, .05, -L * .82, r * .7, r * .09, r * .34, [0, s * .5, 0]);
}
function bird(k, o) {
  const s0 = o.s;
  k.part('body', 0, 0, 0);
  k.ball(o.c, 0, 0, 0, .32 * s0, .32 * s0, .62 * s0); k.ball(o.belly || o.c, 0, -.08 * s0, .1 * s0, .28 * s0, .27 * s0, .5 * s0); k.ball(o.tailc || o.c, 0, 0, -.72 * s0, .24 * s0, .05 * s0, .34 * s0);
  if (o.fleck) for (let i = 0; i < 16; i++) { const u = .3 + i * .618 % 1 * 2.5, z = (i / 16 * 2 - 1) * .7; k.spot(Math.cos(u) * .3 * s0, Math.sin(u) * .3 * s0, z * .6 * s0, V(Math.cos(u), Math.sin(u), 0), .05 * s0, o.fleck); }
  k.part('head', 0, .1 * s0, .5 * s0);
  const hr = (o.hr || .25) * s0, y = .16 * s0, z = .62 * s0;
  k.ball(o.c, 0, y, z, hr);
  if (o.owl) for (const s of [-1, 1]) { k.ball('#fff', s * hr * .4, y + .02, z + hr * .72, hr * .42, hr * .45, hr * .3); k.ball('#ffc21a', s * hr * .4, y + hr * .1, z + hr * .93, hr * .24, hr * .24, hr * .12); k.ball('#15131c', s * hr * .4, y + hr * .1, z + hr * 1.03, hr * .13, hr * .13, hr * .08); } else eyes(k, hr * .62, y + hr * .2, z + hr * .66, hr * .17);
  k.cone(o.beak, 0, y - hr * .15, z + hr * .8, hr * .22, hr * (o.owl ? .5 : 1.4), [Math.PI / 2 + .15, 0, 0]);
  for (const s of [-1, 1]) {
    k.part(s > 0 ? 'wingL' : 'wingR', s * .22 * s0, .1 * s0, .08 * s0);
    k.ball(o.c, s * (.22 + o.span * .28) * s0, .12 * s0, .06 * s0, o.span * .32 * s0, .05 * s0, .27 * s0); k.ball(o.tip || o.c, s * (.22 + o.span * .72) * s0, .12 * s0, -.02 * s0, o.span * .32 * s0, .04 * s0, .18 * s0, [0, s * .16, 0]);
  }
}
function biped(k, o) {
  const h = o.h, r = h * (o.fat || .15), hy = h * .72, hr = h * (o.hr || .17);
  k.part('body', 0, h * .25, 0);
  k.ball(o.c, 0, h * .4, 0, r, h * .19, r * .9);
  if (o.trim) k.ball(o.trim, 0, h * .27, 0, r * 1.02, h * .045, r * .95);
  if (o.belt) { k.ring(o.belt, 0, h * .38, 0, r * .97, h * .018, [Math.PI / 2, 0, 0]); k.box('#ffc93c', 0, h * .38, r * .97, h * .05, h * .05, h * .02); }
  if (o.belly) k.ball(o.belly, 0, h * .39, r * .2, r * .75, h * .15, r * .8);
  if (o.buttons) for (let i = 0; i < 3; i++) k.ball(o.buttons[i], 0, h * (.31 + i * .075), r * .93 - Math.abs(i - 1) * h * .012, h * .024);
  if (o.icing) for (const y of [.3, .5]) k.ring(o.icing, 0, h * y, 0, r * (y > .4 ? .82 : .9), h * .012, [Math.PI / 2, 0, 0]);
  k.part('head', 0, h * .58, 0);
  k.ball(o.skin, 0, hy, 0, hr, hr * .97, hr * .92); if (o.face) k.ball(o.face, 0, hy - hr * .05, hr * .28, hr * .72, hr * .68, hr * .72);
  eyes(k, hr * .36, hy + hr * .12, hr * (o.face ? .92 : .84), hr * .13);
  k.ball(o.nose || o.skin, 0, hy - hr * .12, hr * .97, hr * .14);
  k.ring(o.icing || '#a3423f', 0, hy - hr * .26, hr * (o.face ? .84 : .78), hr * .24, hr * .035, [.2, 0, 0]);
  if (!o.beard) k.ball(o.skin, 0, hy - hr * .06, hr * (o.face ? .84 : .76), hr * .32, hr * .24, hr * .16); 
  if (o.cheeks) for (const s of [-1, 1]) k.ball(o.cheeks, s * hr * .55, hy - hr * .22, hr * .7, hr * .17, hr * .13, hr * .1);
  if (o.beard) { k.ball(o.beard, 0, hy - hr * .7, hr * .45, hr * .72, hr * .75, hr * .5); for (const s of [-1, 1]) k.ball(o.beard, s * hr * .28, hy - hr * .32, hr * .9, hr * .33, hr * .13, hr * .15, [0, 0, -s * .3]); }
  if (o.pointy) for (const s of [-1, 1]) k.cone(o.skin, s * hr * .85, hy + .02, -hr * .05, hr * .22, hr * .85, [0, 0, -s * 1.25]);
  if (o.hat) { k.ball(o.hatTrim, 0, hy + hr * .5, 0, hr * 1.0, hr * .22, hr * .95); k.cone(o.hat, 0, hy + hr * .5, 0, hr * .88, hr * 1.5, [-.25, 0, 0]); k.ball(o.bob, 0, hy + hr * 1.95, -hr * .4, hr * .24); }
  if (o.horns) for (const s of [-1, 1]) k.limb('#7fb8e8', [s * hr * .5, hy + hr * .7, 0], [s * hr * .95, hy + hr * 1.35, 0], hr * .2, hr * .04);
  if (o.tuft) for (let i = -2; i < 3; i++) k.cone(o.tuft, i * hr * .2, hy + hr * .75, 0, hr * .16, hr * .6, [0, 0, -i * .25]);
  for (const s of [-1, 1]) {
    k.part(s > 0 ? 'legA' : 'legB', s * r * .5, h * .26, 0);
    k.limb(o.legs || o.c, [s * r * .5, h * .03, 0], [s * r * .5, h * .27, 0], h * .045, h * .06); k.ball(o.boots || o.c, s * r * .5, h * .035, h * .035, h * .055, h * .04, h * .085); if (o.curlToe) k.ball(o.curlToe, s * r * .5, h * .075, h * .12, h * .022);
    k.part(s > 0 ? 'wingL' : 'wingR', s * r * .8, h * .52, 0);
    const ax = s * (r + h * (o.longArm ? .13 : .09)), ay = h * (o.longArm ? .24 : .33);
    k.limb(o.c, [s * r * .75, h * .51, 0], [ax, ay, h * .02], h * .05, h * .042); k.ball(o.hands || o.skin, ax, ay - h * .015, h * .02, h * .048);
  }
}
const santaLook = { c: '#d2202f', trim: '#ffffff', belt: '#26202a', skin: '#ffd2b0', cheeks: '#f58f86', beard: '#ffffff', hat: '#d2202f', hatTrim: '#ffffff', bob: '#ffffff', legs: '#d2202f', boots: '#26202a', hands: '#ffffff', nose: '#f0857b' };

const LEO = { leg: .8, W: .5, H: .5, L: 1.05, head: .48, neck: .28, snout: .35, sw: .52, c: '#f1eee8', belly: '#ffffff', spots: '#3c3a48', spotIn: '#c9c0b4', ears: 'round', earIn: '#4a4654', tail: 'long', nose: '#e58b95', lw: .2, muzzle: '#fff' };
const DEER = { leg: 1.25, W: .45, H: .5, L: .95, head: .38, neck: .8, reach: .35, snout: .75, sw: .5, ears: 'leaf', tail: 'puff', lw: .13 };

/* hab: where it lives · v: speed · flee: how close before it runs · need: nets · w: how common · n: herd size
   from: a = Antarctica, b = Arctic or other cold places, m = made up, s = Santa's area */
const SPECIES = [
  { id: 'penguin', name: 'Emperor Penguin', from: 'a', type: 'penguin', hab: ['snow'], v: 4, flee: 12, w: 9, n: 6, size: 1.05, f: 'Emperor penguins huddle in a big circle and take turns in the warm middle.', b: k => penguin(k, { h: 2.6, c: '#23273a', belly: '#fffdf4', gold: '#ffbf2e' }) },
  { id: 'chick', name: 'Fluffy Penguin Chick', from: 'a', type: 'penguin', hab: ['snow'], v: 3, flee: 9, w: 6, n: 4, size: 1, f: 'Chicks stand on a grown-up’s feet to keep off the ice.', b: k => penguin(k, { h: 1.6, c: '#a9b0c0', belly: '#d9dde6', headc: '#23273a', face: '#ffffff', beak: '#3a3a48', foot: '#4c4c5c', big: 1.35 }) },
  { id: 'weddell', name: 'Weddell Seal', from: 'a', type: 'seal', hab: ['snow'], v: 2.5, flee: 10, w: 5, n: 2, size: 1.2, f: 'It chews breathing holes in the ice with its teeth. Thick blubber keeps it warm.', b: k => seal(k, { L: 1.7, r: .7, c: '#7d8397', belly: '#cfd3de', spots: '#eceef5' }) },
  { id: 'leopardseal', name: 'Leopard Seal', from: 'a', type: 'seal', hab: ['snow'], v: 4, flee: 12, w: 3, n: 1, size: 1.35, f: 'A real spotty hunter! Leopard seals sing under the water.', b: k => seal(k, { L: 2, r: .62, long: .15, c: '#59627a', belly: '#dfe3ea', spots: '#2b3040' }) },
  { id: 'orca', name: 'Orca', from: 'a', type: 'whale', hab: ['sea'], v: 9, flee: 16, w: 6, n: 3, size: 1.5, f: 'Orcas live in families and work as a team to make waves.', b: k => whale(k, { L: 4.2, r: .95, c: '#1c2030', belly: '#ffffff', patch: '#ffffff', fin: 1.7 }) },
  { id: 'humpback', name: 'Humpback Whale', from: 'a', type: 'whale', hab: ['sea'], v: 6, flee: 14, w: 3, n: 1, need: 2, size: 2.6, f: 'Humpbacks swim to Antarctica every summer to eat tonnes of tiny krill.', b: k => whale(k, { L: 4.6, r: 1, c: '#3f5270', belly: '#c4d0dd', fin: .4, finc: '#dfe8f0' }) },
  { id: 'petrel', name: 'Snow Petrel', from: 'a', type: 'bird', hab: ['snow', 'sea', 'mtn'], v: 9, flee: 14, w: 4, n: 3, alt: 5, size: 1.6, f: 'This snow-white bird nests further south than almost any other bird.', b: k => bird(k, { s: 1, span: 1.7, c: '#ffffff', tip: '#eef2fb', beak: '#22222c' }) },
  { id: 'albatross', name: 'Wandering Albatross', from: 'a', type: 'bird', hab: ['sea', 'snow'], v: 13, flee: 16, w: 3, n: 1, alt: 10, size: 2, f: 'It has the widest wings of any bird, longer than a car is wide!', b: k => bird(k, { s: 1.1, span: 2.9, c: '#ffffff', tip: '#2b2f3f', tailc: '#2b2f3f', beak: '#ffb37a' }) },

  { id: 'polarbear', name: 'Polar Bear', from: 'b', type: 'quad', hab: ['snow'], v: 8, flee: 14, w: 4, n: 1, need: 2, size: 1.25, f: 'Real polar bears live in the Arctic, at the other end of the world. Under the white fur their skin is black!', b: k => quad(k, { leg: 1, W: .85, H: .85, L: 1.35, head: .58, neck: .15, snout: .62, sw: .5, c: '#fffaf0', belly: '#efe6d8', ears: 'round', earIn: '#d8c9b8', tail: 'puff', lw: .34 }) },
  { id: 'fox', name: 'Arctic Fox', from: 'b', type: 'quad', hab: ['snow'], v: 13, flee: 22, w: 5, n: 1, size: 1.15, f: 'It wraps its fluffy tail round itself like a scarf.', b: k => quad(k, { leg: .55, W: .36, H: .36, L: .7, head: .4, neck: .2, snout: .6, sw: .36, c: '#ffffff', belly: '#eef1fa', ears: 'point', tail: 'bush', tailc: '#ffffff', lw: .11 }) },
  { id: 'hare', name: 'Arctic Hare', from: 'b', type: 'quad', hop: 1, hab: ['snow'], v: 14, flee: 20, w: 5, n: 3, size: 1.05, f: 'Arctic hares can zoom along at 60 kilometres an hour.', b: k => quad(k, { leg: .35, W: .4, H: .46, L: .55, head: .38, neck: .2, snout: .3, c: '#ffffff', belly: '#edf0f8', ears: 'long', tail: 'puff', nose: '#f08a9b', lw: .13 }) },
  { id: 'owl', name: 'Snowy Owl', from: 'b', type: 'bird', hab: ['snow', 'mtn'], v: 8, flee: 15, w: 4, n: 1, alt: 6, size: 1.7, f: 'Snowy owls even have feathers on their toes, like slippers.', b: k => bird(k, { s: 1.1, span: 1.5, hr: .36, c: '#ffffff', fleck: '#5b5868', beak: '#2b2b36', owl: 1 }) },
  { id: 'wolf', name: 'Arctic Wolf', from: 'b', type: 'quad', hab: ['snow', 'mtn'], v: 13, flee: 20, w: 3, n: 3, need: 2, size: 1.2, f: 'Wolves have two coats: a woolly one and a waterproof one on top.', b: k => quad(k, { leg: .95, W: .43, H: .48, L: .95, head: .44, neck: .35, snout: .72, sw: .38, c: '#a9b0c2', belly: '#f1f3f8', ears: 'point', tail: 'bush', tailc: '#7f879c', ruff: '#dfe3ec', muzzle: '#ffffff', lw: .15 }) },
  { id: 'walrus', name: 'Walrus', from: 'b', type: 'seal', hab: ['snow'], v: 2.5, flee: 10, w: 4, n: 2, need: 2, size: 1.5, f: 'Walruses use their long tusks to pull themselves out of the water.', b: k => seal(k, { L: 1.65, r: .9, c: '#a0694f', belly: '#c08a6b', muzzle: '#e0b394', tusks: 1 }) },
  { id: 'narwhal', name: 'Narwhal', from: 'b', type: 'whale', hab: ['sea'], v: 9, flee: 16, w: 5, n: 2, size: 1.4, f: 'Its spiral horn is really a very long tooth!', b: k => whale(k, { L: 3.4, r: .8, c: '#8f9db5', belly: '#eef2f7', spots: '#4d5a74', horn: 2.8 }) },
  { id: 'muskox', name: 'Musk Ox', from: 'b', type: 'quad', hab: ['snow', 'mtn'], v: 7, flee: 13, w: 3, n: 2, need: 2, size: 1.25, f: 'Its hair hangs down so long it nearly touches the snow.', b: k => quad(k, { leg: .75, W: .75, H: .85, L: 1.2, head: .52, neck: -.25, snout: .55, sw: .62, c: '#4a342c', belly: '#38271f', skirt: '#5d4236', hump: 1, hair: '#6d4f3f', curl: 1, tail: 'puff', lw: .22, legc: '#d6c4ae' }) },
  { id: 'snowleopard', name: 'Snow Leopard', from: 'b', type: 'quad', hab: ['mtn', 'snow'], v: 14, flee: 24, w: 3, n: 1, need: 2, size: 1.2, f: 'Snow leopards live high up in the mountains. Big furry paws work like snowshoes.', b: k => quad(k, LEO) },
  { id: 'reindeer', name: 'Reindeer', from: 'b', type: 'quad', hab: ['snow', 'pole'], v: 12, flee: 18, w: 5, n: 3, size: 1.15, f: 'A reindeer’s nose warms up the cold air before it breathes it in.', b: k => quad(k, { ...DEER, c: '#9a6b4b', belly: '#e8d8c4', chest: '#c9ab8c', antlers: '#dcc29c', tailc: '#fff', paw: '#3c2d28' }) },

  { id: 'redleo', name: 'Red Antler Snow Leopard', from: 'm', mine: 1, type: 'quad', hab: ['snow', 'mtn'], v: 13, flee: 22, w: 4, n: 1, need: 2, size: 1.3, f: 'A snow leopard with big red antlers! Super thick fur means the cold can’t get in.', b: k => quad(k, { ...LEO, antlers: '#e0142c', antlerS: .72 }) },
  { id: 'leodeer', name: 'Snow Leopard Deer', from: 'm', mine: 1, type: 'quad', hab: ['snow', 'mtn'], v: 13, flee: 20, w: 4, n: 2, need: 2, size: 1.25, f: 'A deer with red antlers, a red nose and snow leopard spots. Its spotty coat is as warm as a duvet.', b: k => quad(k, { ...DEER, c: '#f1eee8', belly: '#ffffff', spots: '#3c3a48', spotIn: '#c9c0b4', antlers: '#e0142c', nose: '#ff1f35', noseR: .27, noseGlow: 1, tailc: '#fff', paw: '#3c3a48', rows: 6 }) },
  { id: 'penguicorn', name: 'Penguicorn', from: 'm', type: 'penguin', hab: ['snow'], v: 6, flee: 15, w: 3, n: 2, size: 1.1, f: 'Half penguin, half unicorn. Its rainbow mane is a cosy scarf.', b: k => penguin(k, { h: 2.5, c: '#6a7fe0', belly: '#fff8fd', horn: 1, beak: '#ffb03b', foot: '#ffb03b', big: 1.12 }) },
  { id: 'dragon', name: 'Baby Ice Dragon', from: 'm', type: 'quad', fly: 1, hab: ['mtn', 'snow'], v: 13, flee: 24, w: 2, n: 1, alt: 5, need: 3, size: 1.35, f: 'It breathes snowflakes. It loves the cold, and hot chocolate makes it sneeze.', b: k => quad(k, { leg: .55, W: .52, H: .52, L: .85, head: .5, neck: .55, snout: .6, sw: .52, c: '#4fc4e8', belly: '#d9fbff', spikes: '#ffffff', wings: '#b7f2ff', wingc: '#2a93c4', ears: 'point', earc: '#ffffff', earIn: '#b7f2ff', tail: 'taper', nose: '#2a93c4', lw: .19 }) },
  { id: 'yeti', name: 'Friendly Yeti', from: 'm', type: 'biped', hab: ['mtn', 'snow'], v: 8, flee: 14, w: 2, n: 1, need: 3, size: 1.2, f: 'It gives the warmest hugs in all of Antarctica.', b: k => biped(k, { h: 4.2, fat: .21, hr: .19, c: '#f4f8ff', belly: '#dbe7fa', skin: '#f4f8ff', face: '#8fbbea', nose: '#4b7fb8', horns: 1, tuft: '#ffffff', longArm: 1, hands: '#8fbbea', boots: '#8fbbea' }) },
  { id: 'mammoth', name: 'Woolly Mammoth', from: 'm', type: 'quad', hab: ['snow'], v: 6, flee: 12, w: 2, n: 1, need: 3, size: 1.75, f: 'Mammoths were real in the Ice Age! This one never heard they went extinct.', b: k => quad(k, { leg: 1.2, W: .95, H: 1, L: 1.35, head: .72, neck: .35, c: '#8a5336', belly: '#6d3f28', skirt: '#7a472d', hump: 1, hair: '#a56a47', trunk: 1, tusks: 1.7, ears: 'flap', earc: '#6d3f28', tail: 'puff', lw: .36 }) },
  { id: 'candyfox', name: 'Candy Cane Fox', from: 'm', type: 'quad', hab: ['snow', 'pole'], v: 14, flee: 22, w: 3, n: 1, size: 1.2, f: 'It smells of peppermint. Minty fur never freezes.', b: k => quad(k, { leg: .55, W: .36, H: .36, L: .72, head: .42, neck: .22, snout: .6, sw: .36, c: '#ffffff', belly: '#ffffff', stripes: '#e3203a', ears: 'point', earc: '#e3203a', tail: 'bush', tailc: '#e3203a', lw: .11, paw: '#e3203a', nose: '#e3203a' }) },
  { id: 'turtle', name: 'Crystal Turtle', from: 'm', type: 'quad', hab: ['snow', 'mtn'], v: 2, flee: 8, w: 3, n: 1, size: 1.4, f: 'The glowing crystals on its shell are little heaters.', b: k => quad(k, { leg: .3, W: .62, H: .42, L: .75, head: .36, neck: -.05, reach: .3, snout: .3, c: '#5fcfae', belly: '#d8f5dc', shell: '#6a5bd0', tail: 'puff', lw: .2, muzzle: '#5fcfae' }) },

  { id: 'elf', name: 'Christmas Elf', from: 's', type: 'biped', hab: ['pole'], v: 12, flee: 24, w: 10, n: 2, size: 1.15, f: '“You got me!” giggles the elf. Elves are zoo helpers now, and love it.', b: k => biped(k, { h: 2.3, hr: .19, c: '#1f9d52', trim: '#ffffff', belt: '#26202a', skin: '#ffd2b0', cheeks: '#f58f86', pointy: 1, hat: '#d2202f', hatTrim: '#ffffff', bob: '#ffc93c', legs: '#e84a58', boots: '#126b35', curlToe: '#ffc93c' }) },
  { id: 'goldelf', name: 'Golden Elf', from: 's', type: 'biped', hab: ['pole'], v: 19, flee: 32, w: 2, n: 1, need: 3, size: 1.15, f: 'The fastest present-wrapper in the workshop!', b: k => biped(k, { h: 2.3, hr: .19, c: '#ffc21f', trim: '#ffffff', belt: '#a32035', skin: '#b87a50', cheeks: '#e08268', pointy: 1, hat: '#ffc21f', hatTrim: '#ffffff', bob: '#e3203a', legs: '#ffe28a', boots: '#e08a00', curlToe: '#e3203a' }) },
  { id: 'ginger', name: 'Gingerbread Man', from: 's', type: 'biped', hab: ['pole'], v: 15, flee: 26, w: 4, n: 1, need: 2, size: 1.2, f: 'Run, run, as fast as you can… you DID catch the gingerbread man! He is still warm from the oven.', b: k => biped(k, { h: 2, hr: .22, fat: .17, c: '#b8692f', skin: '#b8692f', nose: '#e3203a', icing: '#ffffff', buttons: ['#e3203a', '#2fae5a', '#e3203a'], hands: '#c67a3d' }) },
  { id: 'rudolph', name: 'Rudolph', from: 's', type: 'quad', hab: [], v: 62, flee: 75, w: 0, n: 1, need: 5, size: 1.3, f: 'You caught RUDOLPH! Now he pulls the front of your sleigh, with his nose so bright.', b: k => quad(k, { ...DEER, c: '#a9683d', belly: '#f0dcc2', chest: '#cf9a6b', antlers: '#f0d6a8', nose: '#ff1a2e', noseR: .4, noseGlow: 1, bells: 1, tailc: '#fff', paw: '#3c2d28' }) }
];
const BY = {}; SPECIES.forEach((s, i) => { s.i = i; s.need = s.need || 1; BY[s.id] = s; });
const bakedCache = {};
function makeCreature(id) {
  const s = BY[id];
  if (!bakedCache[id]) { const k = new Kit(); s.b(k); bakedCache[id] = bake(k); }
  const m = assemble(bakedCache[id], s.size); m.type = s.type; m.sp = s; m.phase = Math.random() * 9;
  return m;
}
/* go = 0 standing, 1 = full run */
function animate(m, dt, go) {
  const p = m.parts, sp = m.sp;
  m.phase += dt * (2 + go * (m.type === 'quad' ? 11 : 13));
  const t = m.phase, sw = Math.sin(t) * go;
  if (m.type === 'quad') {
    const a = .75;
    if (sp.hop) { p.legA.rotation.x = p.legB.rotation.x = sw * a; p.legC.rotation.x = p.legD.rotation.x = -sw * a; }
    else { p.legA.rotation.x = p.legD.rotation.x = sw * a; p.legB.rotation.x = p.legC.rotation.x = -sw * a; }
    p.head.rotation.x = Math.sin(t * (go > .1 ? 1 : .5)) * .06; p.tail.rotation.y = Math.sin(t * .7) * .3;
    if (p.wingL) { const f = Math.sin(t * (.6 + go)) * .55; p.wingL.rotation.z = f; p.wingR.rotation.z = -f; }
  } else if (m.type === 'biped') {
    p.legA.rotation.x = sw * .9; p.legB.rotation.x = -sw * .9; p.wingL.rotation.x = -sw; p.wingR.rotation.x = sw; p.head.rotation.z = Math.sin(t * .5) * .08;
    if (m.wave) { p.wingL.rotation.z = 2.4 + Math.sin(t * 2.5) * .35; p.wingL.rotation.x = 0; }
  } else if (m.type === 'penguin') {
    p.legA.rotation.x = sw * .7; p.legB.rotation.x = -sw * .7; const f = .12 + go * .35 + Math.sin(t) * .12; p.wingL.rotation.z = f; p.wingR.rotation.z = -f; p.head.rotation.y = Math.sin(t * .35) * .35 * (1 - go);
  } else if (m.type === 'seal') { p.head.rotation.x = Math.sin(t * .6) * .12; p.tail.rotation.x = Math.sin(t) * .25; }
  else if (m.type === 'whale') { p.tail.rotation.x = Math.sin(t * .5) * .4; }
  else if (m.type === 'bird') { const f = Math.sin(t * .75) * .6; p.wingL.rotation.z = f; p.wingR.rotation.z = -f; }
  const roll = m.type === 'penguin' ? sw * .16 : 0;
  m.lift = (m.type === 'quad' || m.type === 'biped') ? Math.abs(Math.sin(t)) * go * (sp.hop ? 1.3 : .18) : m.type === 'seal' ? Math.abs(sw) * .15 : 0;
  m.roll = roll;
}
