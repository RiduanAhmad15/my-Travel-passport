// my-Travel-passport — Cloudflare Worker API
// Developed by MohdRiduan · v1.2.0
import CATALOG from './catalog-data.js';
const VERSION = '2.4.0';
const ITER = 30000;                       // PBKDF2 iterations (fits Workers CPU budget)
const SESSION_MS = 30 * 864e5;            // 30 days
const PIN_MS = 14 * 864e5;                // PINs valid 14 days
const MAX_FAILS = 5, LOCK_MS = 15 * 60e3; // lockout after 5 bad attempts for 15 min
const RANGES = ['1970-1980', '1980-1990', '1990-2000', '1970-2000', '2000-2010', '2010-2025'];
const YEARS = Array.from({ length: 29 }, (_, i) => String(2000 + i)); // 2000–2028
const ALLOWED_YEARS = new Set([...RANGES, ...YEARS]);
const CONTINENTS = ['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA'];

const enc = new TextEncoder();
const now = () => Date.now();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const randHex = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); };
const eqConst = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const cleanEmail = (e) => String(e || '').trim().toLowerCase();
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 120;
const cityKey = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;

function randPin() { // uniform 8-digit PIN
  const a = new Uint32Array(1); let v;
  do { crypto.getRandomValues(a); v = a[0]; } while (v >= 4200000000);
  return String(v % 100000000).padStart(8, '0');
}
const pinHash = (pin) => sha256('tp-pin:' + pin);
async function pbkdf2(pw, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: ITER }, key, 256));
}

const SEC_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC_HEADERS, ...h } });
const err = (m, s = 400) => json({ error: m }, s);
class HttpError extends Error { constructor(m, s) { super(m); this.status = s; } }
const fail = (m, s = 400) => { throw new HttpError(m, s); };

function cookie(req, name) {
  const c = req.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const sessionCookie = (tok, maxAge) => `tp_s=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function body(req) { try { return await req.json(); } catch { return {}; } }

async function currentUser(req, env) {
  const t = cookie(req, 'tp_s');
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const u = await env.DB.prepare('SELECT u.email,u.name,u.role,u.must_change,u.created_at,u.buddy FROM sessions s JOIN users u ON u.email=s.email WHERE s.token_hash=? AND s.expires_at>? AND u.active=1')
    .bind(await sha256(t), now()).first();
  return u || null;
}
async function newSession(env, email) {
  const tok = randHex(32);
  await env.DB.prepare('INSERT INTO sessions(token_hash,email,created_at,expires_at) VALUES(?,?,?,?)').bind(await sha256(tok), email, now(), now() + SESSION_MS).run();
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now()).run();
  return sessionCookie(tok, SESSION_MS / 1000);
}
async function recordFail(env, u) {
  const fails = (u.fail_count || 0) + 1;
  const lock = fails >= MAX_FAILS ? now() + LOCK_MS : 0;
  await env.DB.prepare('UPDATE users SET fail_count=?, locked_until=? WHERE email=?').bind(lock ? 0 : fails, lock, u.email).run();
}
const publicUser = (u) => ({ email: u.email, name: u.name, role: u.role, must_change: !!u.must_change, created_at: u.created_at, buddy: u.buddy || 'cat' });

function canAccess(user, email) { return user.email === email || user.role === 'admin'; }
async function stampFor(env, user, id) {
  const s = await env.DB.prepare('SELECT * FROM stamps WHERE id=?').bind(id).first();
  if (!s) fail('Stamp not found', 404);
  if (!canAccess(user, s.email)) fail('Not allowed', 403);
  return s;
}
function cleanYears(arr) {
  if (!Array.isArray(arr)) fail('Pick at least one year');
  const ys = [...new Set(arr.map(String))].filter((y) => ALLOWED_YEARS.has(y));
  if (!ys.length) fail('Pick at least one year');
  return ys;
}
function cleanNote(n) {
  const note = String(n || '').trim().slice(0, 400);
  if (words(note) > 50) fail('Note must be 50 words or fewer');
  return note;
}
async function makePins(env, admin, count, email) {
  const batch = randHex(4), out = [];
  for (let i = 0; i < count; i++) {
    const pin = randPin();
    await env.DB.prepare('INSERT INTO pins(pin_hash,hint,email,batch,created_by,created_at,expires_at) VALUES(?,?,?,?,?,?,?)')
      .bind(await pinHash(pin), pin.slice(-2), email || null, batch, admin, now(), now() + PIN_MS).run();
    out.push(pin);
  }
  return { pins: out, expires_at: now() + PIN_MS, email: email || null };
}


// First run: load the countries & places catalog into D1 if it is empty.
let seeded = false;
const lit = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
// v1.2.0: places added after the first seed. Runs once per database (tracked in app_meta),
// so if an admin later removes one of these places it will not come back.
const NEW_COUNTRIES = [['HK', '344', 'Hong Kong', 'AS', 22.3, 114.17], ['MO', '446', 'Macau', 'AS', 22.17, 113.55]];
const NEW_PLACES = {
  'places-v1.2.0': [['KR', 'Paju'], ['KR', 'Jeju'], ['MY', 'Langkawi']],
  'places-v1.2.0b': [['ES', "Toledo"], ['ES', "Segovia"], ['ES', "Ávila"], ['ES', "El Escorial"], ['ES', "Córdoba"], ['AU', "Fremantle"], ['AU', "Mandurah"], ['AU', "Busselton"], ['AU', "York"], ['AU', "Rottnest Island"], ['AU', "Margaret River"], ['AU', "Broome"], ['AU', "Kalbarri"], ['AU', "Esperance"], ['AU', "Port Douglas"], ['AU', "Noosa"], ['AU', "Airlie Beach"], ['AU', "Agnes Water & 1770"], ['AU', "Longreach"], ['AU', "Mission Beach"], ['AU', "Cooktown"], ['AU', "Stanthorpe"], ['AU', "Toowoomba"], ['AU', "Tamborine Mountain"], ['AU', "Byron Bay"], ['AU', "Bowral"], ['AU', "Yamba"], ['AU', "Bellingen"], ['AU', "Broken Hill"], ['AU', "Kiama"], ['AU', "Thredbo"], ['AU', "Orange"], ['AU', "Echuca"], ['AU', "Port Fairy"], ['AU', "Beechworth"], ['AU', "Lorne"], ['AU', "Daylesford"], ['AU', "Torquay"], ['AU', "Bendigo"], ['AU', "Mildura"], ['AU', "Bicheno"], ['AU', "St Helens"], ['AU', "Stanley"], ['AU', "Richmond"], ['AU', "Launceston"], ['AU', "Port Arthur"], ['AU', "Willunga"], ['AU', "Hahndorf"], ['AU', "Robe"], ['AU', "Port Lincoln"], ['AU', "Clare"], ['AU', "Yulara"], ['AU', "Katherine"], ['AU', "Alice Springs"], ['GB', "Chester"], ['GB', "York"], ['GB', "Blackpool"], ['GB', "Conwy"], ['GB', "Llandudno"], ['GB', "Southport"], ['GB', "Windermere"], ['HK', "Hong Kong"], ['HK', "Tai O"], ['HK', "Lantau Island"], ['HK', "Cheung Chau"], ['HK', "Lamma Island"], ['HK', "Sai Kung"], ['MO', "Macau"], ['PA', "Taboga Island"], ['PA', "El Valle de Antón"], ['PA', "Portobelo"], ['PA', "Gamboa"], ['PA', "San Blas Islands"], ['PA', "Boquete"], ['US', "Austin"], ['US', "Fredericksburg"], ['US', "New Braunfels"], ['US', "Gruene"], ['US', "Wimberley"], ['US', "Lockhart"], ['US', "Galveston"], ['US', "Brenham"], ['US', "College Station"]],
  'places-v2.1.0': [['FR', "Mont-Saint-Michel"], ['FR', "Versailles"], ['FR', "Disneyland Paris"], ['FR', "Giverny"], ['FR', "Chartres"], ['FR', "Reims"], ['FR', "Amiens"], ['FR', "Arras"], ['FR', "Roubaix"], ['FR', "Calais"], ['FR', "Dunkirk"], ['FR', "Rouen"], ['FR', "Étretat"], ['FR', "Honfleur"], ['FR', "Le Havre"], ['FR', "Bayeux"], ['FR', "Saint-Malo"], ['FR', "Rennes"], ['FR', "Tours"], ['FR', "Amboise"], ['FR', "Colmar"], ['FR', "Metz"], ['FR', "Nancy"], ['FR', "Dijon"], ['FR', "Annecy"], ['FR', "Chamonix"], ['FR', "Grenoble"], ['FR', "Avignon"], ['FR', "Arles"], ['FR', "Aix-en-Provence"], ['FR', "Cannes"], ['FR', "Antibes"], ['FR', "Menton"], ['FR', "Èze"], ['FR', "Saint-Tropez"], ['FR', "Carcassonne"], ['FR', "Lourdes"], ['FR', "Biarritz"], ['FR', "La Rochelle"], ['BE', "Dinant"]],
};
async function addNewPlaces(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS app_meta (k TEXT PRIMARY KEY, v TEXT)').run();
  const cdone = await env.DB.prepare('SELECT v FROM app_meta WHERE k=?').bind('countries-v1.2.0b').first();
  if (!cdone) await env.DB.batch([
    ...NEW_COUNTRIES.map((c) => env.DB.prepare('INSERT OR IGNORE INTO countries(code,iso_num,name,continent,lat,lng) VALUES(?,?,?,?,?,?)').bind(...c)),
    env.DB.prepare('INSERT OR REPLACE INTO app_meta(k,v) VALUES(?,?)').bind('countries-v1.2.0b', String(Date.now())),
  ]);
  for (const [key, list] of Object.entries(NEW_PLACES)) {
    const done = await env.DB.prepare('SELECT v FROM app_meta WHERE k=?').bind(key).first();
    if (done) continue;
    await env.DB.batch([
      ...list.map(([c, n]) => env.DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES(?,?)').bind(c, n)),
      env.DB.prepare('INSERT OR REPLACE INTO app_meta(k,v) VALUES(?,?)').bind(key, String(Date.now())),
    ]);
  }
}
async function ensureCatalog(env) {
  if (seeded) return;
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM countries').first();
  if (r && r.n > 0) { await addNewPlaces(env); seeded = true; return; }
  const stmts = [env.DB.prepare('INSERT OR IGNORE INTO countries(code,iso_num,name,continent,lat,lng) VALUES ' +
    CATALOG.map((c) => `(${lit(c[0])},${lit(c[1])},${lit(c[2])},${lit(c[3])},${lit(c[4])},${lit(c[5])})`).join(','))];
  for (const cont of ['AS', 'AF', 'EU', 'NA', 'SA', 'OC']) {
    const vals = CATALOG.filter((c) => c[3] === cont).flatMap((c) => c[6].map((p) => `(${lit(c[0])},${lit(p)})`));
    if (vals.length) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES ' + vals.join(',')));
  }
  await env.DB.batch(stmts);
  seeded = true;
}

async function api(req, env, url) {
  const p = url.pathname.replace(/\/+$/, '');
  const m = req.method;
  const DB = env.DB;
  if (m !== 'GET' && req.headers.get('X-TP') !== '1') return err('Bad request', 400); // CSRF guard

  if (p === '/api/version') return json({ version: VERSION });

  // ---------- auth (public) ----------
  if (p === '/api/login' && m === 'POST') {
    const b = await body(req); const email = cleanEmail(b.email); const pw = String(b.password || '');
    const u = await DB.prepare('SELECT * FROM users WHERE email=? AND active=1').bind(email).first();
    if (!u || !u.pass_hash) return err('Wrong email or password. First time? Use your Family PIN.', 401);
    if (u.locked_until > now()) return err('Too many attempts. Try again in 15 minutes.', 429);
    if (!eqConst(await pbkdf2(pw, u.pass_salt), u.pass_hash)) { await recordFail(env, u); return err('Wrong email or password.', 401); }
    await DB.prepare('UPDATE users SET fail_count=0, locked_until=0 WHERE email=?').bind(email).run();
    return json({ user: publicUser(u) }, 200, { 'Set-Cookie': await newSession(env, email) });
  }
  if (p === '/api/pin-login' && m === 'POST') {
    const b = await body(req); const email = cleanEmail(b.email); const pin = String(b.pin || '').replace(/\D/g, '');
    const u = await DB.prepare('SELECT * FROM users WHERE email=? AND active=1').bind(email).first();
    if (!u) return err('This email is not invited. Ask the admin.', 401);
    if (u.locked_until > now()) return err('Too many attempts. Try again in 15 minutes.', 429);
    const row = pin.length === 8 ? await DB.prepare('SELECT id FROM pins WHERE pin_hash=? AND used_at IS NULL AND revoked=0 AND expires_at>? AND (email IS NULL OR email=?)')
      .bind(await pinHash(pin), now(), email).first() : null;
    if (!row) { await recordFail(env, u); return err('PIN not valid, used or expired.', 401); }
    await DB.batch([
      DB.prepare('UPDATE pins SET used_at=?, used_by=? WHERE id=?').bind(now(), email, row.id),
      DB.prepare('UPDATE users SET must_change=1, fail_count=0, locked_until=0 WHERE email=?').bind(email),
      DB.prepare("UPDATE reset_requests SET status='done' WHERE email=? AND status IN ('pending','approved')").bind(email),
    ]);
    return json({ user: { ...publicUser(u), must_change: true } }, 200, { 'Set-Cookie': await newSession(env, email) });
  }
  if (p === '/api/reset-request' && m === 'POST') {
    const email = cleanEmail((await body(req)).email);
    const u = await DB.prepare('SELECT email FROM users WHERE email=? AND active=1').bind(email).first();
    if (u) {
      const recent = await DB.prepare("SELECT id FROM reset_requests WHERE email=? AND status='pending' AND created_at>?").bind(email, now() - 3600e3).first();
      if (!recent) await DB.prepare('INSERT INTO reset_requests(email,created_at) VALUES(?,?)').bind(email, now()).run();
    }
    return json({ ok: true }); // same answer either way (no account enumeration)
  }

  // v1.3.0: a new person asks to join (admin approves in the Admin tab)
  if (p === '/api/access-request' && m === 'POST') {
    const b = await body(req); const email = cleanEmail(b.email);
    const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const msg = String(b.message || '').trim().slice(0, 200);
    if (!validEmail(email)) return err('Enter a valid email');
    if (!name) return err('Please enter your name');
    // v2.1.0: a private request code lets the requester sign in by themselves once approved (no email needed)
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rb = new Uint8Array(12); crypto.getRandomValues(rb);
    const raw = [...rb].map((x) => A[x % 32]).join(''), claim = raw.match(/.{4}/g).join('-');
    const ch = await sha256('tp-claim:' + raw);
    const exists = await DB.prepare('SELECT email FROM users WHERE email=? AND active=1').bind(email).first();
    if (!exists) {
      const dup = await DB.prepare("SELECT id FROM access_requests WHERE email=? AND status='pending'").bind(email).first();
      const open = await DB.prepare("SELECT COUNT(*) AS n FROM access_requests WHERE status='pending'").first();
      if (dup) await DB.prepare('UPDATE access_requests SET claim_hash=?, name=?, message=? WHERE id=?').bind(ch, name, msg, dup.id).run();
      else if ((open?.n || 0) < 100) await DB.prepare('INSERT INTO access_requests(email,name,message,created_at,claim_hash) VALUES(?,?,?,?,?)').bind(email, name, msg, now(), ch).run();
    }
    return json({ ok: true, claim }); // same answer either way
  }
  if (p === '/api/access-status' && m === 'POST') {
    const b = await body(req); const email = cleanEmail(b.email);
    const raw = String(b.claim || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!validEmail(email) || raw.length !== 12) return err('Check your email and request code');
    const r = await DB.prepare('SELECT * FROM access_requests WHERE email=? AND claim_hash=? ORDER BY id DESC').bind(email, await sha256('tp-claim:' + raw)).first();
    if (!r) return json({ status: 'unknown' });
    if (r.status === 'pending') return json({ status: 'pending' });
    if (r.status === 'rejected') return json({ status: 'rejected' });
    if (r.claimed_at) return json({ status: 'used' });
    const u = await DB.prepare('SELECT * FROM users WHERE email=? AND active=1').bind(email).first();
    if (!u) return json({ status: 'unknown' });
    await DB.batch([
      DB.prepare('UPDATE access_requests SET claimed_at=? WHERE id=?').bind(now(), r.id),
      DB.prepare('UPDATE users SET must_change=1, fail_count=0, locked_until=0 WHERE email=?').bind(email),
    ]);
    return json({ status: 'approved', user: { ...publicUser(u), must_change: true } }, 200, { 'Set-Cookie': await newSession(env, email) });
  }

  // ---------- everything below needs a session ----------
  const user = await currentUser(req, env);
  if (!user) return err('Please log in', 401);
  const isAdmin = user.role === 'admin';

  if (p === '/api/me' && m === 'GET') return json({ user: publicUser(user), version: VERSION });
  if (p === '/api/logout' && m === 'POST') {
    const t = cookie(req, 'tp_s'); if (t) await DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(t)).run();
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (p === '/api/change-password' && m === 'POST') {
    const b = await body(req); const pw = String(b.password || '');
    if (pw.length < 8 || pw.length > 128) return err('Password needs at least 8 characters');
    if (/^\d+$/.test(pw)) return err('Use letters too, not only numbers');
    const full = await DB.prepare('SELECT * FROM users WHERE email=?').bind(user.email).first();
    if (!full.must_change) {
      if (!full.pass_hash || !eqConst(await pbkdf2(String(b.current || ''), full.pass_salt), full.pass_hash)) return err('Current password is wrong', 401);
    }
    const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 40) || full.name || user.email.split('@')[0];
    const salt = randHex(16);
    await DB.prepare('UPDATE users SET pass_hash=?, pass_salt=?, must_change=0, name=? WHERE email=?').bind(await pbkdf2(pw, salt), salt, name, user.email).run();
    const t = cookie(req, 'tp_s');
    await DB.prepare('DELETE FROM sessions WHERE email=? AND token_hash<>?').bind(user.email, await sha256(t)).run();
    return json({ ok: true });
  }
  if (user.must_change) return err('Please set a new password first', 403);

  if (p === '/api/profile' && m === 'PUT') {
    const b = await body(req); const email = cleanEmail(b.email) || user.email;
    if (!canAccess(user, email)) return err('Not allowed', 403);
    if (b.favs !== undefined) { // v2.4.0 up to 3 starred favourite countries
      const favs = [...new Set((Array.isArray(b.favs) ? b.favs : []).map((c) => String(c).toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c)))];
      if (favs.length > 3) return err('Pick up to 3 favourite countries');
      await DB.prepare('UPDATE users SET favs=? WHERE email=?').bind(JSON.stringify(favs), email).run();
      return json({ ok: true, favs });
    }
    if (b.buddy !== undefined) { // v2.2.0 travel buddy: cat · duck · bear
      if (!['cat', 'duck', 'bear'].includes(b.buddy)) return err('Pick a buddy');
      await DB.prepare('UPDATE users SET buddy=? WHERE email=?').bind(b.buddy, email).run();
      if (b.name === undefined) return json({ ok: true });
    }
    const name = String(b.name || '').trim().slice(0, 40);
    if (!name) return err('Name required');
    await DB.prepare('UPDATE users SET name=? WHERE email=?').bind(name, email).run();
    return json({ ok: true });
  }

  if (p === '/api/catalog' && m === 'GET') {
    const cs = await DB.prepare('SELECT code,iso_num,name,continent,lat,lng,active FROM countries ORDER BY name').all();
    const ps = await DB.prepare('SELECT id,country_code,name FROM catalog_places ORDER BY name').all();
    const places = {};
    for (const r of ps.results) (places[r.country_code] ||= []).push({ id: r.id, name: r.name });
    return json({ countries: cs.results, places });
  }

  if (p === '/api/members' && m === 'GET') {
    if (!isAdmin) return json({ members: [publicUser(user)] });
    const r = await DB.prepare('SELECT email,name,role,buddy FROM users WHERE active=1 ORDER BY role, name').all();
    return json({ members: r.results });
  }

  if (p === '/api/passport' && m === 'GET') {
    const email = cleanEmail(url.searchParams.get('email')) || user.email;
    if (!canAccess(user, email)) return err('Not allowed', 403);
    const owner = await DB.prepare('SELECT email,name,role,created_at,buddy,favs FROM users WHERE email=?').bind(email).first();
    if (!owner) return err('Not found', 404);
    const r = await DB.prepare(`SELECT s.id,s.country_code,s.city,s.years,s.note,s.created_at,s.updated_at,
        c.name AS country_name, c.continent, c.iso_num, c.lat, c.lng,
        (SELECT p.updated_at FROM photos p WHERE p.stamp_id=s.id) AS photo_v
      FROM stamps s LEFT JOIN countries c ON c.code=s.country_code WHERE s.email=? ORDER BY c.name, s.city`).bind(email).all();
    const stamps = r.results.map((s) => ({ ...s, years: JSON.parse(s.years || '[]') }));
    const hk = (await DB.prepare('SELECT hike_id,years,updated_at FROM hikes_done WHERE email=?').bind(email).all()).results.map((h) => ({ ...h, years: JSON.parse(h.years || '[]') }));
    return json({ owner, stamps, hikes: hk });
  }

  // ---------- stamps ----------
  // v2.0.0 hikes: mark a well-known hike as done (catalog lives in public/hikes.js)
  if (p === '/api/hikes' && (m === 'POST' || m === 'DELETE')) {
    const b = m === 'POST' ? await body(req) : {};
    const email = cleanEmail(b.email || url.searchParams.get('email')) || user.email;
    if (!canAccess(user, email)) return err('Not allowed', 403);
    const id = String(b.hike_id || url.searchParams.get('id') || '');
    if (!/^[a-z0-9-]{2,40}$/.test(id)) return err('Unknown hike');
    if (m === 'DELETE') { await DB.prepare('DELETE FROM hikes_done WHERE email=? AND hike_id=?').bind(email, id).run(); return json({ ok: true }); }
    const years = cleanYears(b.years);
    const ex = await DB.prepare('SELECT years FROM hikes_done WHERE email=? AND hike_id=?').bind(email, id).first();
    const ys = ex ? [...new Set([...JSON.parse(ex.years || '[]'), ...years])] : years;
    await DB.prepare(`INSERT INTO hikes_done(email,hike_id,years,created_at,updated_at) VALUES(?,?,?,?,?)
      ON CONFLICT(email,hike_id) DO UPDATE SET years=excluded.years, updated_at=excluded.updated_at`).bind(email, id, JSON.stringify(ys), now(), now()).run();
    return json({ ok: true, years: ys });
  }
  // v1.3.0 Quick Stamp: many places in one country at once (same visit years)
  if (p === '/api/stamps/batch' && m === 'POST') {
    const b = await body(req);
    const email = cleanEmail(b.email) || user.email;
    if (!canAccess(user, email)) return err('Not allowed', 403);
    const code = String(b.country_code || '').toUpperCase();
    const country = await DB.prepare('SELECT * FROM countries WHERE code=? AND active=1').bind(code).first();
    if (!country) return err('Choose a country from the list');
    const cities = [...new Set((Array.isArray(b.cities) ? b.cities : []).map((c) => String(c || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean))];
    if (!cities.length) return err('Tap at least one place');
    if (cities.length > 60) return err('Up to 60 places at a time');
    const years = cleanYears(b.years); const note = cities.length === 1 ? cleanNote(b.note) : '';
    const cat = new Set((await DB.prepare('SELECT name FROM catalog_places WHERE country_code=?').bind(code).all()).results.map((r) => r.name));
    const missing = cities.filter((c) => !cat.has(c));
    if (missing.length && !isAdmin) return err('Not in the list: ' + missing.join(', ') + ' — ask the admin to add it');
    const existing = (await DB.prepare('SELECT id,city_key,years,note FROM stamps WHERE email=? AND country_code=?').bind(email, code).all()).results;
    const byKey = new Map(existing.map((r) => [r.city_key, r]));
    const stmts = missing.map((c) => DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES(?,?)').bind(code, c));
    let added = 0, merged = 0;
    for (const city of cities) {
      const key = cityKey(city), ex = byKey.get(key);
      if (ex && ex.id) {
        merged++;
        const ys = [...new Set([...JSON.parse(ex.years || '[]'), ...years])];
        stmts.push(DB.prepare('UPDATE stamps SET years=?, note=?, updated_at=? WHERE id=?').bind(JSON.stringify(ys), note || ex.note, now(), ex.id));
      } else if (!ex) {
        added++; byKey.set(key, {});
        stmts.push(DB.prepare('INSERT INTO stamps(email,country_code,city,city_key,years,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
          .bind(email, code, city, key, JSON.stringify(years), note, now(), now()));
      }
    }
    if (stmts.length) await DB.batch(stmts);
    const rows = (await DB.prepare('SELECT id,city FROM stamps WHERE email=? AND country_code=?').bind(email, code).all()).results;
    const want = new Set(cities.map(cityKey));
    return json({ added, merged, ids: rows.filter((r) => want.has(cityKey(r.city))).map((r) => ({ id: r.id, city: r.city })) });
  }
  if (p === '/api/stamps' && m === 'POST') {
    const b = await body(req);
    const email = cleanEmail(b.email) || user.email;
    if (!canAccess(user, email)) return err('Not allowed', 403);
    const code = String(b.country_code || '').toUpperCase();
    const country = await DB.prepare('SELECT * FROM countries WHERE code=? AND active=1').bind(code).first();
    if (!country) return err('Choose a country from the list');
    let city = String(b.city || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    if (!city) return err('Choose a place');
    const inCat = await DB.prepare('SELECT name FROM catalog_places WHERE country_code=? AND name=?').bind(code, city).first();
    if (!inCat) {
      if (!isAdmin) return err('Place not in the list — send a request to the admin');
      await DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES(?,?)').bind(code, city).run();
    }
    const years = cleanYears(b.years); const note = cleanNote(b.note); const key = cityKey(city);
    const ex = await DB.prepare('SELECT * FROM stamps WHERE email=? AND country_code=? AND city_key=?').bind(email, code, key).first();
    if (ex) {
      const merged = [...new Set([...JSON.parse(ex.years || '[]'), ...years])];
      await DB.prepare('UPDATE stamps SET years=?, note=?, updated_at=? WHERE id=?').bind(JSON.stringify(merged), note || ex.note, now(), ex.id).run();
      return json({ id: ex.id, merged: true });
    }
    const r = await DB.prepare('INSERT INTO stamps(email,country_code,city,city_key,years,note,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)')
      .bind(email, code, city, key, JSON.stringify(years), note, now(), now()).run();
    return json({ id: r.meta.last_row_id, merged: false });
  }
  let mm;
  if ((mm = p.match(/^\/api\/stamps\/(\d+)$/))) {
    const s = await stampFor(env, user, +mm[1]);
    if (m === 'PUT') {
      const b = await body(req);
      await DB.prepare('UPDATE stamps SET years=?, note=?, updated_at=? WHERE id=?').bind(JSON.stringify(cleanYears(b.years)), cleanNote(b.note), now(), s.id).run();
      return json({ ok: true });
    }
    if (m === 'DELETE') {
      await DB.batch([DB.prepare('DELETE FROM photos WHERE stamp_id=?').bind(s.id), DB.prepare('DELETE FROM stamps WHERE id=?').bind(s.id)]);
      return json({ ok: true });
    }
  }
  if (p === '/api/country-page' && m === 'DELETE') {
    const email = cleanEmail(url.searchParams.get('email')) || user.email;
    const code = String(url.searchParams.get('code') || '').toUpperCase();
    if (!canAccess(user, email)) return err('Not allowed', 403);
    await DB.batch([
      DB.prepare('DELETE FROM photos WHERE stamp_id IN (SELECT id FROM stamps WHERE email=? AND country_code=?)').bind(email, code),
      DB.prepare('DELETE FROM stamps WHERE email=? AND country_code=?').bind(email, code),
    ]);
    return json({ ok: true });
  }

  // ---------- photos (1 per place) ----------
  if ((mm = p.match(/^\/api\/photo\/(\d+)$/))) {
    const s = await stampFor(env, user, +mm[1]);
    if (m === 'GET') {
      const ph = await DB.prepare('SELECT data FROM photos WHERE stamp_id=?').bind(s.id).first();
      if (!ph) return err('No photo', 404);
      const [, mime, b64] = ph.data.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/) || [];
      if (!b64) return err('Bad photo', 500);
      const bin = atob(b64); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new Response(bytes, { headers: { 'Content-Type': mime, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (m === 'PUT') {
      const data = String((await body(req)).data || '');
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data)) return err('Photo must be an image');
      if (data.length > 1_400_000) return err('Photo too large');
      await DB.prepare('INSERT OR REPLACE INTO photos(stamp_id,data,updated_at) VALUES(?,?,?)').bind(s.id, data, now()).run();
      return json({ ok: true, v: now() });
    }
    if (m === 'DELETE') { await DB.prepare('DELETE FROM photos WHERE stamp_id=?').bind(s.id).run(); return json({ ok: true }); }
  }

  if (p === '/api/place-request' && m === 'POST') {
    const b = await body(req); const code = String(b.country_code || '').toUpperCase(); const name = String(b.name || '').trim().slice(0, 60);
    if (!name || !(await DB.prepare('SELECT code FROM countries WHERE code=?').bind(code).first())) return err('Pick a country and type the place');
    await DB.prepare('INSERT INTO place_requests(email,country_code,name,created_at) VALUES(?,?,?,?)').bind(user.email, code, name, now()).run();
    return json({ ok: true });
  }

  // ---------- admin ----------
  if (p.startsWith('/api/admin/')) {
    if (!isAdmin) return err('Admins only', 403);
    if (p === '/api/admin/overview' && m === 'GET') {
      const users = (await DB.prepare(`SELECT u.email,u.name,u.role,u.must_change,(u.pass_hash IS NOT NULL) AS has_pw,
          (SELECT COUNT(DISTINCT country_code) FROM stamps s WHERE s.email=u.email) AS countries,
          (SELECT COUNT(*) FROM stamps s WHERE s.email=u.email) AS places
        FROM users u WHERE u.active=1 ORDER BY u.role, u.name`).all()).results;
      const resets = (await DB.prepare("SELECT r.id,r.email,r.created_at,u.name FROM reset_requests r LEFT JOIN users u ON u.email=r.email WHERE r.status='pending' ORDER BY r.created_at DESC").all()).results;
      const pins = (await DB.prepare('SELECT id,hint,email,batch,created_at,expires_at,used_at,used_by,revoked FROM pins WHERE (used_at IS NULL AND revoked=0 AND expires_at>?) OR created_at>? ORDER BY created_at DESC LIMIT 60').bind(now(), now() - 7 * 864e5).all()).results;
      const placeReqs = (await DB.prepare("SELECT r.id,r.email,r.country_code,r.name,r.created_at,c.name AS country_name FROM place_requests r LEFT JOIN countries c ON c.code=r.country_code WHERE r.status='pending' ORDER BY r.created_at DESC").all()).results;
      const joins = (await DB.prepare("SELECT id,email,name,message,created_at FROM access_requests WHERE status='pending' ORDER BY created_at DESC").all()).results;
      return json({ users, resets, pins, placeReqs, joins, now: now() });
    }
    if (p === '/api/admin/pins' && m === 'POST') {
      const b = await body(req); const count = Math.min(Math.max(parseInt(b.count) || 8, 1), 8);
      const email = cleanEmail(b.email);
      if (email && !(await DB.prepare('SELECT email FROM users WHERE email=? AND active=1').bind(email).first())) return err('Unknown member');
      return json(await makePins(env, user.email, email ? 1 : count, email));
    }
    if ((mm = p.match(/^\/api\/admin\/pins\/(\d+)\/revoke$/)) && m === 'POST') {
      await DB.prepare('UPDATE pins SET revoked=1 WHERE id=?').bind(+mm[1]).run(); return json({ ok: true });
    }
    if ((mm = p.match(/^\/api\/admin\/access\/(\d+)\/(approve|reject)$/)) && m === 'POST') {
      const r = await DB.prepare("SELECT * FROM access_requests WHERE id=? AND status='pending'").bind(+mm[1]).first();
      if (!r) return err('Request not found', 404);
      if (mm[2] === 'reject') {
        await DB.prepare("UPDATE access_requests SET status='rejected', handled_by=?, handled_at=? WHERE id=?").bind(user.email, now(), r.id).run();
        return json({ ok: true });
      }
      await DB.prepare(`INSERT INTO users(email,name,role,must_change,active,created_at) VALUES(?,?,'member',1,1,?)
        ON CONFLICT(email) DO UPDATE SET active=1`).bind(r.email, r.name, now()).run();
      const out = await makePins(env, user.email, 1, r.email);
      await DB.prepare("UPDATE access_requests SET status='approved', handled_by=?, handled_at=? WHERE id=?").bind(user.email, now(), r.id).run();
      return json(out);
    }
    if ((mm = p.match(/^\/api\/admin\/reset\/(\d+)\/(approve|reject)$/)) && m === 'POST') {
      const r = await DB.prepare("SELECT * FROM reset_requests WHERE id=? AND status='pending'").bind(+mm[1]).first();
      if (!r) return err('Request not found', 404);
      if (mm[2] === 'reject') {
        await DB.prepare("UPDATE reset_requests SET status='rejected', handled_by=?, handled_at=? WHERE id=?").bind(user.email, now(), r.id).run();
        return json({ ok: true });
      }
      const out = await makePins(env, user.email, 1, r.email);
      await DB.prepare("UPDATE reset_requests SET status='approved', handled_by=?, handled_at=? WHERE id=?").bind(user.email, now(), r.id).run();
      return json(out);
    }
    if (p === '/api/admin/users' && m === 'POST') {
      const b = await body(req); const email = cleanEmail(b.email);
      if (!validEmail(email)) return err('Enter a valid email');
      const role = b.role === 'admin' ? 'admin' : 'member';
      const name = String(b.name || email.split('@')[0]).trim().slice(0, 40);
      await DB.prepare(`INSERT INTO users(email,name,role,must_change,active,created_at) VALUES(?,?,?,1,1,?)
        ON CONFLICT(email) DO UPDATE SET active=1, role=excluded.role, name=excluded.name`).bind(email, name, role, now()).run();
      return json({ ok: true });
    }
    if ((mm = p.match(/^\/api\/admin\/users\/(.+)$/)) && m === 'DELETE') {
      const email = cleanEmail(decodeURIComponent(mm[1]));
      if (email === user.email) return err('You cannot remove yourself');
      await DB.batch([
        DB.prepare('UPDATE users SET active=0 WHERE email=?').bind(email),
        DB.prepare('DELETE FROM sessions WHERE email=?').bind(email),
      ]);
      return json({ ok: true });
    }
    if (p === '/api/admin/catalog/country' && m === 'POST') {
      const b = await body(req); const code = String(b.code || '').toUpperCase().trim();
      if (!/^[A-Z]{2}$/.test(code)) return err('Country code must be 2 letters (ISO), e.g. SG');
      const name = String(b.name || '').trim().slice(0, 60); if (!name) return err('Name required');
      const cont = CONTINENTS.includes(b.continent) ? b.continent : fail('Pick a continent');
      const iso = /^\d{3}$/.test(String(b.iso_num || '')) ? String(b.iso_num) : null;
      const lat = Number.isFinite(+b.lat) ? +b.lat : null, lng = Number.isFinite(+b.lng) ? +b.lng : null;
      await DB.prepare(`INSERT INTO countries(code,iso_num,name,continent,lat,lng,active) VALUES(?,?,?,?,?,?,1)
        ON CONFLICT(code) DO UPDATE SET active=1, name=excluded.name, continent=excluded.continent,
        iso_num=COALESCE(excluded.iso_num, countries.iso_num), lat=COALESCE(excluded.lat, countries.lat), lng=COALESCE(excluded.lng, countries.lng)`)
        .bind(code, iso, name, cont, lat, lng).run();
      return json({ ok: true });
    }
    if ((mm = p.match(/^\/api\/admin\/catalog\/country\/([A-Za-z]{2})$/))) {
      const active = m === 'DELETE' ? 0 : m === 'PUT' ? 1 : null;
      if (active === null) return err('Bad method', 405);
      await DB.prepare('UPDATE countries SET active=? WHERE code=?').bind(active, mm[1].toUpperCase()).run();
      return json({ ok: true });
    }
    if (p === '/api/admin/catalog/place' && m === 'POST') {
      const b = await body(req); const code = String(b.country_code || '').toUpperCase(); const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
      if (!name || !(await DB.prepare('SELECT code FROM countries WHERE code=?').bind(code).first())) return err('Pick a country and type the place');
      await DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES(?,?)').bind(code, name).run();
      return json({ ok: true });
    }
    if ((mm = p.match(/^\/api\/admin\/catalog\/place\/(\d+)$/)) && m === 'DELETE') {
      await DB.prepare('DELETE FROM catalog_places WHERE id=?').bind(+mm[1]).run(); return json({ ok: true });
    }
    if ((mm = p.match(/^\/api\/admin\/place-requests\/(\d+)\/(approve|reject)$/)) && m === 'POST') {
      const r = await DB.prepare("SELECT * FROM place_requests WHERE id=? AND status='pending'").bind(+mm[1]).first();
      if (!r) return err('Request not found', 404);
      if (mm[2] === 'approve') await DB.prepare('INSERT OR IGNORE INTO catalog_places(country_code,name) VALUES(?,?)').bind(r.country_code, r.name).run();
      await DB.prepare('UPDATE place_requests SET status=? WHERE id=?').bind(mm[2] === 'approve' ? 'approved' : 'rejected', r.id).run();
      return json({ ok: true });
    }
  }
  return err('Not found', 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { await ensureCatalog(env); return await api(req, env, url); }
    catch (e) {
      if (e instanceof HttpError) return err(e.message, e.status);
      console.error(e); return err('Something went wrong', 500);
    }
  },
};
