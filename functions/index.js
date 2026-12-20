// Safari Zoo Drive: online accounts and saved zoos, as one small web function.
//
// Privacy by design: an account is only a made-up username and a password. No email, no real name,
// no birthday, no chat. The only thing stored is the player's saved zoo. The database itself is locked
// (see firestore.rules), so this function is the only way in.
//
// The game calls POST /api/<action> with a JSON body:
//   signup  {username, password}          -> {username, token}
//   signin  {username, password}          -> {username, token}
//   load    {token}                       -> {username, save, updated_at}
//   save    {token, save, xp, animals}    -> {ok: true}
//   signout {token}                       -> {ok: true}
//   delete  {token}                       -> {ok: true}   (erases the account and its zoo)
// When something is wrong it answers {error: "<code>"} with status 400.
// Codes: bad_username, bad_password, taken, busy, wrong, locked, signed_out, too_big.
const { onRequest } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const crypto = require('crypto');
const zlib = require('zlib');

const REGION = 'europe-west2';        // London. Change it here and in firebase.json to move the function.
const MAX_SAVE = 2 * 1024 * 1024;     // a saved zoo may be 2 MB at most
const CHUNK = 900 * 1024;             // one database document holds up to 1 MB, so big zoos are stored in pieces
const MAX_FAILS = 8, LOCK_MS = 10 * 60 * 1000, DAY = 24 * 3600 * 1000, SESSION_MS = 180 * DAY;
const MAX_SIGNUPS = 40;                // new accounts allowed from one internet connection in a day

initializeApp();
const db = getFirestore();

class Fail extends Error { constructor(code) { super(code); this.code = code; } }
const sha = t => crypto.createHash('sha256').update(String(t || '')).digest('hex');
const scrypt = (pw, salt) => new Promise((ok, no) => crypto.scrypt(String(pw), salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => e ? no(e) : ok(k)));
const count = n => Math.max(0, Math.min(1e12, Math.floor(Number(n) || 0)));

async function newSession(id) {
  const token = crypto.randomBytes(24).toString('hex');
  await db.doc('sessions/' + sha(token)).set({ player: id, createdAt: FieldValue.serverTimestamp(), expireAt: Timestamp.fromMillis(Date.now() + SESSION_MS) });
  return token;
}
// who does this sign-in token belong to?
async function player(token) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 200) throw new Fail('signed_out');
  const s = await db.doc('sessions/' + sha(token)).get();
  if (!s.exists || s.get('expireAt').toMillis() < Date.now()) throw new Fail('signed_out');
  const ref = db.doc('players/' + s.get('player')), p = await ref.get();
  if (!p.exists) throw new Fail('signed_out');
  return { ref, p };
}

// A speed bump against somebody making piles of accounts: count new accounts per internet connection per day.
// Only a scrambled form of the address is kept, and it is wiped after two days.
async function signupLimit(ip) {
  const ref = db.doc('limits/' + sha('signup|' + ip + '|' + Math.floor(Date.now() / DAY)));
  const n = await db.runTransaction(async t => {
    const d = await t.get(ref), n = (d.exists ? d.get('n') : 0) + 1;
    t.set(ref, { n, expireAt: Timestamp.fromMillis(Date.now() + 2 * DAY) });
    return n;
  });
  if (n > MAX_SIGNUPS) throw new Fail('busy');
}
// tidy away old sign-ins and old counters, a few at a time (never stops the player's request)
async function sweep(name) {
  try {
    const old = await db.collection(name).where('expireAt', '<', Timestamp.now()).limit(25).get();
    if (!old.empty) { const b = db.batch(); old.forEach(d => b.delete(d.ref)); await b.commit(); }
  } catch (e) { console.warn('sweep', name, e.message); }
}

const actions = {
  async signup({ username, password }, ip) {
    if (typeof username !== 'string' || !/^[A-Za-z][A-Za-z0-9]{2,23}$/.test(username)) throw new Fail('bad_username');
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) throw new Fail('bad_password');
    const nameRef = db.doc('usernames/' + username.toLowerCase()), ref = db.collection('players').doc();
    if ((await nameRef.get()).exists) throw new Fail('taken');     // a taken name does not use up one of the day's sign-ups
    await signupLimit(ip);
    await sweep('limits');
    const salt = crypto.randomBytes(16), pass = await scrypt(password, salt);
    await db.runTransaction(async t => {
      if ((await t.get(nameRef)).exists) throw new Fail('taken');
      t.set(nameRef, { player: ref.id });
      t.set(ref, { username, salt, pass, xp: 0, animals: 0, fails: 0, chunks: 0, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    });
    return { username, token: await newSession(ref.id) };
  },
  // after 8 wrong passwords the account rests for 10 minutes
  async signin({ username, password }) {
    const key = String(username || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'x';
    const name = await db.doc('usernames/' + key).get();
    if (!name.exists) { await scrypt(String(password || ''), Buffer.alloc(16)); throw new Fail('wrong'); }
    const ref = db.doc('players/' + name.get('player')), p = await ref.get();
    if (!p.exists) throw new Fail('wrong');
    const locked = p.get('lockedUntil');
    if (locked && locked.toMillis() > Date.now()) throw new Fail('locked');
    const good = crypto.timingSafeEqual(await scrypt(String(password || ''), p.get('salt')), p.get('pass'));
    if (!good) {
      const fails = (p.get('fails') || 0) + 1;
      await ref.update({ fails, lockedUntil: fails >= MAX_FAILS ? Timestamp.fromMillis(Date.now() + LOCK_MS) : null });
      throw new Fail('wrong');
    }
    if (p.get('fails') || locked) await ref.update({ fails: 0, lockedUntil: null });
    await sweep('sessions');
    return { username: p.get('username'), token: await newSession(ref.id) };
  },
  async load({ token }) {
    const { ref, p } = await player(token), n = p.get('chunks') || 0;
    let save = null;
    if (n) {
      const parts = await db.getAll(...Array.from({ length: n }, (_, i) => ref.collection('save').doc(String(i))));
      save = JSON.parse(zlib.gunzipSync(Buffer.concat(parts.map(d => d.get('data')))).toString('utf8'));
    }
    return { username: p.get('username'), save, updated_at: p.get('updatedAt').toDate().toISOString() };
  },
  async save({ token, save, xp, animals }) {
    const { ref, p } = await player(token);
    if (!save || typeof save !== 'object' || Array.isArray(save)) throw new Fail('too_big');
    const json = Buffer.from(JSON.stringify(save), 'utf8');
    if (json.length > MAX_SAVE) throw new Fail('too_big');
    const gz = zlib.gzipSync(json), n = Math.ceil(gz.length / CHUNK), old = p.get('chunks') || 0, b = db.batch();
    for (let i = 0; i < n; i++) b.set(ref.collection('save').doc(String(i)), { data: gz.subarray(i * CHUNK, (i + 1) * CHUNK) });
    for (let i = n; i < old; i++) b.delete(ref.collection('save').doc(String(i)));
    b.update(ref, { chunks: n, xp: count(xp), animals: count(animals), updatedAt: FieldValue.serverTimestamp() });
    await b.commit();
    return { ok: true };
  },
  async signout({ token }) {
    if (typeof token === 'string' && token.length >= 20) await db.doc('sessions/' + sha(token)).delete();
    return { ok: true };
  },
  async delete({ token }) {
    const { ref, p } = await player(token);
    const sessions = await db.collection('sessions').where('player', '==', ref.id).get(), b = db.batch();
    sessions.forEach(s => b.delete(s.ref));
    b.delete(db.doc('usernames/' + p.get('username').toLowerCase()));
    await b.commit();
    await db.recursiveDelete(ref);     // the player and every piece of the saved zoo
    return { ok: true };
  },
};

// maxInstances keeps the bill small even if somebody hammers the address
exports.api = onRequest({ region: REGION, maxInstances: 5, memory: '256MiB', timeoutSeconds: 30, invoker: 'public' }, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const act = actions[String(req.path || '').split('/').filter(Boolean).pop()];
  if (req.method !== 'POST' || !act) { res.status(404).json({ error: 'not_found' }); return; }
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const ip = String(req.headers['fastly-client-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || req.ip || '').trim();
    res.json(await act(body, ip));
  } catch (e) {
    if (e instanceof Fail) res.status(400).json({ error: e.code });
    else { console.error(e); res.status(500).json({ error: 'server' }); }
  }
});
