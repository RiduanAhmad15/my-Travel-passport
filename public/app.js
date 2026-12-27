/* my-Travel-passport · v1.2.0 · Developed by MohdRiduan */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const APP_URL = 'https://my-travel-passport.listedin.org';
const CONT = { AS: 'Asia', EU: 'Europe', AF: 'Africa', NA: 'North America', SA: 'South America', OC: 'Oceania', AN: 'Antarctica' };
const CONT_ORDER = ['AS', 'EU', 'AF', 'NA', 'SA', 'OC'];
const RANGES = ['1970-1980', '1980-1990', '1990-2000', '2000-2010', '2010-2025'];
// v1.3.0 simple year picker
const QUICK_YEARS = ['2026', '2025', '2024', '2010-2025', '2000-2010', '1970-2000'];
const YLABEL = { '1970-2000': 'Before 2000', '2010-2025': '2010–2025', '2000-2010': '2000–2010' };
const yLab = (y) => YLABEL[y] || y;
const YEARS = Array.from({ length: 29 }, (_, i) => String(2000 + i));
const S = { hikes: [], me: null, catalog: null, cByCode: {}, view: 'home', viewEmail: null, owner: null, stamps: [], members: [], page: 0 };

const flag = (c) => (c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 127397 + x.charCodeAt(0))) : '🏳️');
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const fmtDate = (t) => (t ? new Date(t).toLocaleDateString('en-SG', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const words = (s) => (String(s || '').trim().match(/\S+/g) || []).length;
const yearKey = (y) => parseInt(String(y).split('-')[0], 10);
const sortYears = (ys) => [...ys].sort((a, b) => yearKey(a) - yearKey(b) || a.length - b.length);
const cname = (code) => S.cByCode[code]?.name || code;
const displayName = (u) => (u && (u.name || u.email)) || '';
const passNo = (email) => 'TP' + hash(email).toString(36).toUpperCase().padStart(7, '0').slice(0, 7);

/* ---------- Snow ❄ ---------- */
const Snow = (() => {
  const c = $('#snow'), x = c.getContext('2d');
  let W, H, D, fl = [], on = true, raf;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : -10 * D, r: (Math.random() * 2.4 + 0.8) * D, s: (Math.random() * 0.7 + 0.3) * D, w: Math.random() * 6.28, o: Math.random() * 0.5 + 0.35 });
  function size() { D = devicePixelRatio || 1; W = c.width = innerWidth * D; H = c.height = innerHeight * D; const n = Math.round(Math.min(150, innerWidth / 8) * (reduce ? 0.3 : 1)); fl = Array.from({ length: n }, () => mk(true)); }
  function tick() {
    x.clearRect(0, 0, W, H);
    for (const f of fl) {
      f.y += f.s; f.w += 0.012; f.x += Math.sin(f.w) * 0.45 * D;
      if (f.y > H + 10) Object.assign(f, mk(false));
      x.beginPath(); x.fillStyle = `rgba(255,255,255,${f.o})`; x.arc(f.x, f.y, f.r, 0, 6.283); x.fill();
    }
    raf = requestAnimationFrame(tick);
  }
  function set(v) {
    on = v; cancelAnimationFrame(raf); c.style.display = on ? '' : 'none'; if (on) tick();
    try { localStorage.setItem('tp_snow', on ? '1' : '0'); } catch {}
    $('#snowToggle')?.classList.toggle('off', !on);
  }
  addEventListener('resize', size); size();
  let pref = '1'; try { pref = localStorage.getItem('tp_snow') ?? '1'; } catch {}
  set(pref !== '0');
  return { toggle: () => set(!on) };
})();

/* ---------- API ---------- */
async function api(path, opts = {}) {
  const o = { method: opts.method || 'GET', headers: { 'X-TP': '1' }, credentials: 'same-origin' };
  if (opts.body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(opts.body); }
  const r = await fetch('/api' + path, o);
  let d = {}; try { d = await r.json(); } catch {}
  if (!r.ok) {
    if (r.status === 401 && !opts.quiet) showAuth('password');
    if (r.status === 403 && d.error === 'Please set a new password first') showAuth('setpw');
    throw new Error(d.error || 'Something went wrong');
  }
  return d;
}

/* ---------- UI helpers ---------- */
function toast(msg, err) { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 3600); }
function openModal(html) { $('#modalCard').innerHTML = '<button class="modal-x" data-act="close" aria-label="Close">×</button>' + html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').innerHTML = ''; }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
async function busy(btn, fn) { if (btn) btn.disabled = true; try { return await fn(); } catch (e) { toast(e.message, true); } finally { if (btn) btn.disabled = false; } }
const confirmBox = (msg) => window.confirm(msg);

/* ---------- Auth ---------- */
let authMode = 'password';
function showAuth(mode) { if (mode) authMode = mode; exitPreviewBar(); $('#app').classList.add('hidden'); $('#auth').classList.remove('hidden'); closeModal(); renderAuth(); }
/* v2.3.2 admin: preview the sign-in page exactly as a logged-out visitor sees it (stays signed in, nothing is sent) */
let PREVIEW = false;
function previewAsVisitor() {
  PREVIEW = true; authMode = 'password'; closeModal();
  $('#app').classList.add('hidden'); $('#auth').classList.remove('hidden'); renderAuth();
  if (!$('#previewBar')) document.body.insertAdjacentHTML('afterbegin', `<div id="previewBar" class="preview-bar"><span>👁 <b>Visitor preview</b> · this is what people see before signing in. Tap the tabs to try each screen; nothing is sent.</span><button type="button" class="btn btn-gold btn-sm" data-act="exit-preview">← Back to admin</button></div>`);
  window.scrollTo({ top: 0 });
}
function exitPreviewBar() { PREVIEW = false; $('#previewBar')?.remove(); }
function exitPreview() { exitPreviewBar(); authMode = 'password'; $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden'); render(); }
function renderAuth() {
  const p = $('#authPage');
  if (authMode === 'setpw') {
    p.innerHTML = `<h1>Set up your passport</h1><p class="sub">Choose the name shown on your passport and a new password.</p>
      <form id="setpwForm" autocomplete="on">
        <div class="field"><label for="spName">Your display name</label><input class="input" id="spName" maxlength="40" required value="${esc(S.me?.name || '')}" placeholder="e.g. Aisyah"></div>
        <div class="field"><label for="spPw">New password</label><input class="input" id="spPw" type="password" minlength="8" required autocomplete="new-password" placeholder="At least 8 characters"></div>
        <div class="field"><label for="spPw2">Confirm password</label><input class="input" id="spPw2" type="password" minlength="8" required autocomplete="new-password"></div>
        <button class="btn btn-primary btn-block" type="submit">Save & open my passport</button>
        <p class="form-msg" id="authMsg"></p>
      </form>
      <p class="hint">Signed in as <b>${esc(S.me?.email || '')}</b>. You can change your name later from the 👤 menu.</p>`;
    return;
  }
  const hints = {
    password: 'First time here? Tap <b>Family PIN</b> and enter the 8-digit PIN the admin gave you.',
    pin: 'Each PIN works once. Right after, you’ll set your own password and display name.',
    forgot: 'Your request goes to the admin, who will send you a new 8-digit Family PIN.',
  };
  if (authMode === 'check') {
    const j = loadJoin() || {};
    p.innerHTML = `<h1>Your access request ⏳</h1>
      <p class="sub">${j.claim ? 'Sent! As soon as the admin approves, this page signs you in and you set your own password. No PIN needed.' : 'Enter the email you used and your request code.'}</p>
      ${j.claim ? `<div class="claim-box"><small>Your request code</small><b>${esc(j.claim)}</b><span>Keep it if you’ll sign in from another phone or computer.</span></div>` : ''}
      <form id="checkForm" autocomplete="on">
        <div class="field"><label for="cEmail">Email</label><input class="input" id="cEmail" type="email" required value="${esc(j.email || '')}"></div>
        <div class="field"><label for="cCode">Request code</label><input class="input pin-input" id="cCode" required maxlength="14" placeholder="XXXX-XXXX-XXXX" value="${esc(j.claim || '')}" style="letter-spacing:.2em;font-size:1rem"></div>
        <button class="btn btn-primary btn-block" type="submit">Check if I’m approved</button>
        <p class="form-msg" id="authMsg"></p>
      </form>
      <p class="hint"><button type="button" class="linkish" data-mode="password">← Back to sign in</button></p>`;
    return;
  }
  if (authMode === 'join') {
    p.innerHTML = `<h1>Request access 🙋</h1><p class="sub">Send your details to the admin. Once approved, you’ll get an 8-digit Family PIN to sign in.</p>
      <form id="joinForm" autocomplete="on">
        <div class="field"><label for="jName">Your name</label><input class="input" id="jName" maxlength="40" required autocomplete="name" placeholder="e.g. Aisyah"></div>
        <div class="field"><label for="jEmail">Email</label><input class="input" id="jEmail" type="email" required autocomplete="email" placeholder="you@gmail.com"></div>
        <div class="field"><label for="jMsg">Message to the admin (optional)</label><input class="input" id="jMsg" maxlength="200" placeholder="Hi, it’s me from the family trip!"></div>
        <button class="btn btn-primary btn-block" type="submit">Send request</button>
        <p class="form-msg" id="authMsg"></p>
      </form>
      <p class="hint"><button type="button" class="linkish" data-mode="check">Already requested? Check my request</button><br><button type="button" class="linkish" data-mode="password">← Back to sign in</button></p>`;
    return;
  }
  p.innerHTML = `<h1>Welcome aboard ✈️</h1><p class="sub">Open your passport to continue.</p>
    <div class="seg" role="tablist">
      <button type="button" data-mode="password" class="${authMode === 'password' ? 'on' : ''}">Password</button>
      <button type="button" data-mode="pin" class="${authMode === 'pin' ? 'on' : ''}">Family PIN</button>
      <button type="button" data-mode="forgot" class="${authMode === 'forgot' ? 'on' : ''}">Forgot?</button>
    </div>
    <form id="authForm" autocomplete="on">
      <div class="field"><label for="aEmail">Email</label><input class="input" id="aEmail" type="email" required autocomplete="username" placeholder="you@gmail.com"></div>
      ${authMode === 'password' ? `<div class="field"><label for="aPw">Password</label><input class="input" id="aPw" type="password" required autocomplete="current-password"></div>` : ''}
      ${authMode === 'pin' ? `<div class="field"><label for="aPin">8-digit Family PIN</label><input class="input pin-input" id="aPin" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" required autocomplete="one-time-code" placeholder="••••••••"></div>` : ''}
      <button class="btn btn-primary btn-block" type="submit">${{ password: 'Open passport', pin: 'Continue with PIN', forgot: 'Request a new PIN' }[authMode]}</button>
      <p class="form-msg" id="authMsg"></p>
    </form>
    <p class="hint">${hints[authMode]}</p>
    <div class="join-cta"><span>🙋</span><div><b>New here?</b><small>Ask the admin for your own passport. Takes 30 seconds.</small></div><button type="button" class="btn btn-gold btn-sm join-link" data-mode="join">Request access</button></div>
    ${loadJoin() ? '<button type="button" class="linkish" data-mode="check" style="margin-top:8px">⏳ Check my access request</button>' : ''}`;
  if (!PREVIEW) try { const last = localStorage.getItem('tp_email'); if (last) $('#aEmail').value = last; } catch {}
}
$('#authPage').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { authMode = b.dataset.mode; renderAuth(); } });
$('#authPage').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (PREVIEW) { const m = $('#authMsg'); if (m) { m.className = 'form-msg ok'; m.textContent = '👁 Preview only: in real use this would continue. Nothing was sent.'; } return; }
  const msg = $('#authMsg'); const btn = e.target.querySelector('button[type=submit]'); msg.className = 'form-msg'; msg.textContent = '';
  btn.disabled = true;
  try {
    if (e.target.id === 'setpwForm') {
      const name = $('#spName').value.trim(), pw = $('#spPw').value, pw2 = $('#spPw2').value;
      if (!name) throw new Error('Please enter your display name');
      if (pw !== pw2) throw new Error('Passwords don’t match');
      await api('/change-password', { method: 'POST', body: { password: pw, name } });
      S.me.must_change = false; S.me.name = name; toast('Welcome, ' + name + '! 🎉'); startApp(); return;
    }
    if (e.target.id === 'checkForm') {
      const j = { email: $('#cEmail').value.trim().toLowerCase(), claim: $('#cCode').value.trim() };
      saveJoin(j); await checkJoin(true); return;
    }
    if (e.target.id === 'joinForm') {
      const jEmail = $('#jEmail').value.trim().toLowerCase();
      const r = await api('/access-request', { method: 'POST', body: { name: $('#jName').value, email: jEmail, message: $('#jMsg').value }, quiet: true });
      saveJoin({ email: jEmail, claim: r.claim });
      authMode = 'check'; renderAuth(); return;
    }
    const email = $('#aEmail').value.trim().toLowerCase();
    try { localStorage.setItem('tp_email', email); } catch {}
    if (authMode === 'forgot') {
      await api('/reset-request', { method: 'POST', body: { email } });
      msg.className = 'form-msg ok'; msg.textContent = 'Request sent. The admin will send you a new PIN — then use the Family PIN tab.'; return;
    }
    const d = authMode === 'pin'
      ? await api('/pin-login', { method: 'POST', body: { email, pin: $('#aPin').value }, quiet: true })
      : await api('/login', { method: 'POST', body: { email, password: $('#aPw').value }, quiet: true });
    S.me = d.user;
    if (S.me.must_change) showAuth('setpw'); else startApp();
  } catch (err) { msg.className = 'form-msg'; msg.textContent = err.message; }
  finally { btn.disabled = false; }
});

/* v2.1.0 access request: remember the request code on this device and sign in automatically once approved */
const loadJoin = () => { try { return JSON.parse(localStorage.getItem('tp_join') || 'null'); } catch { return null; } };
const saveJoin = (j) => { try { localStorage.setItem('tp_join', JSON.stringify(j)); } catch {} };
const dropJoin = () => { try { localStorage.removeItem('tp_join'); } catch {} };
async function checkJoin(manual) {
  const j = loadJoin(); if (!j || !j.claim) return false;
  const msg = $('#authMsg');
  try {
    const r = await api('/access-status', { method: 'POST', body: j, quiet: true });
    if (r.status === 'approved') { dropJoin(); S.me = r.user; toast('You’re approved! 🎉 Set your password to open your passport.'); showAuth('setpw'); return true; }
    const t = { pending: '⏳ Still waiting for the admin to approve. Check again later.', rejected: 'Sorry, this request was not approved. Ask the admin for help.', used: 'This request was already used. Sign in with your password, or tap Forgot? for a new PIN.', unknown: 'We couldn’t find a request with that email and code.' }[r.status];
    if (r.status === 'rejected' || r.status === 'used') dropJoin();
    if (msg && manual) { msg.className = 'form-msg' + (r.status === 'pending' ? ' ok' : ''); msg.textContent = t; }
    if (!manual && r.status === 'pending') { authMode = 'check'; renderAuth(); }
  } catch (e) { if (msg && manual) msg.textContent = e.message; }
  return false;
}

/* ---------- App ---------- */
async function boot() {
  try { const d = await api('/me', { quiet: true }); S.me = d.user; if (S.me.must_change) return showAuth('setpw'); startApp(); }
  catch { showAuth('password'); if (loadJoin()) checkJoin(false); }
}
async function startApp() {
  $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden');
  const admin = S.me.role === 'admin';
  $$('.admin-only').forEach((b) => b.classList.toggle('hidden', !admin));
  S.viewEmail = S.me.email; S.page = 0;
  $('#main').innerHTML = '<p class="empty" style="color:#9fb0cd">Opening your passport…</p>';
  try {
    await loadCatalog();
    if (admin) S.members = (await api('/members')).members;
    await loadPassport();
  } catch (e) { toast(e.message, true); return; }
  const v = location.hash.slice(1);
  go(['home', 'passport', 'rewards', 'cards', 'hikes', 'admin'].includes(v) && (v !== 'admin' || admin) ? v : 'home');
}
async function loadCatalog() {
  S.catalog = await api('/catalog');
  S.cByCode = Object.fromEntries(S.catalog.countries.map((c) => [c.code, c]));
}
async function loadPassport() {
  const d = await api('/passport?email=' + enc(S.viewEmail));
  S.owner = d.owner; S.stamps = d.stamps; S.hikes = d.hikes || [];
  if (S.viewEmail === S.me.email) checkNewAchievements();
}

/* ---------- Flying plane on page change (v1.2.0) ---------- */
let planeBusy = false;
function flyPlane(dir = 1) {
  if (planeBusy || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  planeBusy = true;
  const y = 18 + Math.random() * 40; // % of viewport height
  const el = document.createElement('div');
  el.className = 'fly-plane' + (dir < 0 ? ' rev' : '');
  el.style.setProperty('--y', y + 'vh');
  el.innerHTML = `<span class="fp-trail"></span><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M62 30c0-2-2-3-4-3H40L24 6h-6l8 21H13l-5-7H3l3 12-3 12h5l5-7h13l-8 21h6l16-21h18c2 0 4-1 4-3z" fill="#fff8e7" stroke="#7a2234" stroke-width="2.4" stroke-linejoin="round"/><path d="M44 30h10" stroke="#7a2234" stroke-width="2" stroke-linecap="round"/></svg>`;
  document.body.append(el);
  el.addEventListener('animationend', () => { el.remove(); planeBusy = false; }, { once: true });
  setTimeout(() => { el.remove(); planeBusy = false; }, 2200);
}
function go(view) {
  if (S.view && S.view !== view) flyPlane(1);
  S.view = view;
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
  if (location.hash.slice(1) !== view) history.replaceState(null, '', '#' + view);
  renderViewingBar(); render();
  window.scrollTo({ top: 0 });
}
function render() {
  const fn = { home: renderHome, passport: renderPassport, rewards: renderRewards, cards: renderCards, hikes: renderHikes, map: renderHome, admin: renderAdmin }[S.view];
  fn && fn();
}
function renderViewingBar() {
  const bar = $('#viewing');
  if (S.me.role !== 'admin' || S.view === 'admin') { bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  bar.innerHTML = `<div class="bar">👁 Viewing passport of
    <select id="viewSel" aria-label="Choose passport">${S.members.map((m) => `<option value="${esc(m.email)}" ${m.email === S.viewEmail ? 'selected' : ''}>${esc(m.name || m.email)}${m.email === S.me.email ? ' (me)' : ''}</option>`).join('')}</select>
    ${S.viewEmail !== S.me.email ? '<button class="btn btn-gold btn-sm" data-act="view-self">Back to mine</button>' : ''}</div>`;
}
async function setViewEmail(email) {
  S.viewEmail = email; S.page = 0;
  await busy(null, loadPassport); renderViewingBar(); render();
}
const isMine = () => S.viewEmail === S.me.email;
const ownerName = () => displayName(S.owner);

/* ---------- Stats & achievements ---------- */
let _HI = null;
const hikeIndex = () => (_HI ||= Object.fromEntries((window.TPHikes || []).map((h) => [h.id, h])));
function stats(stamps = S.stamps) {
  const cs = new Set(), ct = new Set(), c26 = new Set(); let p26 = 0, photos = 0;
  for (const s of stamps) {
    cs.add(s.country_code); if (s.continent) ct.add(s.continent);
    if (s.years.includes('2026')) { c26.add(s.country_code); p26++; }
    if (s.photo_v) photos++;
  }
  // v2.0.0: everything counts UNIQUE places / countries / hikes (repeat visits never add up)
  const H = hikeIndex(); const hk = S.hikes.filter((h) => H[h.hike_id]);
  const peak = hk.reduce((m, h) => Math.max(m, H[h.hike_id].m), 0);
  const notes = stamps.filter((s) => s.note).length;
  return { countries: cs.size, places: stamps.length, continents: ct, cont: ct.size, c26: c26.size, p26, photos, notes, hikes: hk.length, peak };
}
// v2.0.0: a much more generous ladder: something to unlock at almost every step
const ACH = [
  { id: 'p1', ico: '🛂', t: 'First Stamp', d: 'Stamp your very first place', k: 'places', n: 1 },
  { id: 'c1', ico: '🧳', t: 'Wheels Up', d: 'Visit your first country', k: 'countries', n: 1 },
  { id: 'p3', ico: '📍', t: 'Pin Dropper', d: 'Visit 3 places', k: 'places', n: 3 },
  { id: 'c2', ico: '✈️', t: 'Border Hopper', d: 'Visit 2 countries', k: 'countries', n: 2 },
  { id: 'ph1', ico: '📸', t: 'Snap Happy', d: 'Add your first photo', k: 'photos', n: 1 },
  { id: 'h1', ico: '🥾', t: 'Trail Starter', d: 'Complete your first hike', k: 'hikes', n: 1 },
  { id: 'p5', ico: '🗺️', t: 'Explorer', d: 'Visit 5 places', k: 'places', n: 5 },
  { id: 'c3', ico: '🌏', t: 'Triple Passport', d: 'Visit 3 countries', k: 'countries', n: 3 },
  { id: 'cont2', ico: '🌐', t: 'Two Continents', d: 'Cover 2 continents', k: 'cont', n: 2 },
  { id: 'y1', ico: '❄️', t: '2026 Traveller', d: 'Stamp a place in 2026', k: 'p26', n: 1 },
  { id: 'nt1', ico: '📝', t: 'Storyteller', d: 'Write a note on a stamp', k: 'notes', n: 1 },
  { id: 'p10', ico: '🏙️', t: 'City Hopper', d: 'Visit 10 places', k: 'places', n: 10 },
  { id: 'c5', ico: '🎒', t: 'Backpacker', d: 'Visit 5 countries', k: 'countries', n: 5 },
  { id: 'pk500', ico: '⛰️', t: 'Hill Climber', d: 'Hike a summit of 500 m or more', k: 'peak', n: 500 },
  { id: 'h3', ico: '🥾', t: 'Trail Buddy', d: 'Complete 3 hikes', k: 'hikes', n: 3 },
  { id: 'cont3', ico: '🧭', t: 'Tri-Continental', d: 'Cover 3 continents', k: 'cont', n: 3 },
  { id: 'y3', ico: '☃️', t: '2026 Explorer', d: 'Stamp 3 places in 2026', k: 'p26', n: 3 },
  { id: 'ph5', ico: '🖼️', t: 'Album Maker', d: 'Add 5 photos', k: 'photos', n: 5 },
  { id: 'p15', ico: '🚌', t: 'Road Tripper', d: 'Visit 15 places', k: 'places', n: 15 },
  { id: 'c7', ico: '🛫', t: 'Frequent Flyer', d: 'Visit 7 countries', k: 'countries', n: 7 },
  { id: 'p20', ico: '🚆', t: 'Rail Rider', d: 'Visit 20 places', k: 'places', n: 20 },
  { id: 'pk1000', ico: '🏔️', t: 'Mountain Goat', d: 'Hike a summit of 1,000 m or more', k: 'peak', n: 1000 },
  { id: 'h5', ico: '🌲', t: 'Trail Blazer', d: 'Complete 5 hikes', k: 'hikes', n: 5 },
  { id: 'c10', ico: '🌍', t: 'Globe Trotter', d: 'Visit 10 countries', k: 'countries', n: 10 },
  { id: 'y5', ico: '🎄', t: '2026 Superstar', d: 'Stamp 5 places in 2026', k: 'p26', n: 5 },
  { id: 'cont4', ico: '🌐', t: 'Four Corners', d: 'Cover 4 continents', k: 'cont', n: 4 },
  { id: 'p30', ico: '🧳', t: 'Suitcase Pro', d: 'Visit 30 places', k: 'places', n: 30 },
  { id: 'ph10', ico: '📷', t: 'Photographer', d: 'Add 10 photos', k: 'photos', n: 10 },
  { id: 'p40', ico: '🗽', t: 'Wanderer', d: 'Visit 40 places', k: 'places', n: 40 },
  { id: 'c15', ico: '🛳️', t: 'Voyager', d: 'Visit 15 countries', k: 'countries', n: 15 },
  { id: 'pk2000', ico: '🌄', t: 'Cloud Walker', d: 'Hike a summit of 2,000 m or more', k: 'peak', n: 2000 },
  { id: 'h10', ico: '🏕️', t: 'Peak Bagger', d: 'Complete 10 hikes', k: 'hikes', n: 10 },
  { id: 'p50', ico: '🎖️', t: 'Half Century', d: 'Visit 50 places', k: 'places', n: 50 },
  { id: 'c20', ico: '🌐', t: 'Atlas Ace', d: 'Visit 20 countries', k: 'countries', n: 20 },
  { id: 'cont5', ico: '🪐', t: 'Five Continents', d: 'Cover 5 continents', k: 'cont', n: 5 },
  { id: 'p60', ico: '🚀', t: 'Jet Stream', d: 'Visit 60 places', k: 'places', n: 60 },
  { id: 'c25', ico: '🛩️', t: 'Jet Setter', d: 'Visit 25 countries', k: 'countries', n: 25 },
  { id: 'pk3000', ico: '🗻', t: 'Sky High', d: 'Hike a summit of 3,000 m or more', k: 'peak', n: 3000 },
  { id: 'p80', ico: '🧭', t: 'Pathfinder', d: 'Visit 80 places', k: 'places', n: 80 },
  { id: 'h20', ico: '⛺', t: 'Summit Seeker', d: 'Complete 20 hikes', k: 'hikes', n: 20 },
  { id: 'p100', ico: '💯', t: 'Century Club', d: 'Visit 100 places', k: 'places', n: 100 },
  { id: 'cont6', ico: '🌏', t: 'Six Continents', d: 'Cover all 6 inhabited continents', k: 'cont', n: 6 },
  { id: 'c35', ico: '🏅', t: 'Passport Pro', d: 'Visit 35 countries', k: 'countries', n: 35 },
  { id: 'pk4000', ico: '🦅', t: 'Eagle’s Nest', d: 'Hike a summit of 4,000 m or more', k: 'peak', n: 4000 },
  { id: 'p150', ico: '⛵', t: 'Navigator', d: 'Visit 150 places', k: 'places', n: 150 },
  { id: 'c50', ico: '🌐', t: 'World Explorer', d: 'Visit 50 countries', k: 'countries', n: 50 },
  { id: 'p200', ico: '🏔️', t: 'Trailblazer', d: 'Visit 200 places', k: 'places', n: 200 },
  { id: 'p300', ico: '👑', t: 'Travel Legend', d: 'Visit 300 places', k: 'places', n: 300 },
];
const unlocked = (st) => ACH.filter((a) => st[a.k] >= a.n);
function rankTitle(st) { const u = unlocked(st); return u.length ? u[u.length - 1].t : 'Rookie Traveller'; }
function nextGoal(st) {
  const left = ACH.filter((a) => st[a.k] < a.n).sort((a, b) => (a.n - st[a.k]) / a.n - (b.n - st[b.k]) / b.n);
  return left[0] || null;
}
function checkNewAchievements() {
  const key = 'tp_ach_' + S.me.email, ids = unlocked(stats()).map((a) => a.id);
  let seen = null; try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}
  if (seen) ids.filter((i) => !seen.includes(i)).forEach((i, n) => { const a = ACH.find((x) => x.id === i); setTimeout(() => toast(`🏆 Achievement unlocked: ${a.ico} ${a.t}!`), 400 + n * 900); });
  try { localStorage.setItem(key, JSON.stringify(ids)); } catch {}
}

/* ---------- Stamp visuals ---------- */
function yearLabel(ys) { const s = sortYears(ys).map((y) => (y === '1970-2000' ? '<2000' : y)); return s.length === 1 ? s[0] : `${s[s.length - 1]} · ${s.length}×`; }
// v1.2.0: themed SVG stamps (landmark motif per place, 6 frame designs) – see stamps.js
function stampHTML(s, i = 0) {
  const h = hash(s.id + s.city);
  const ink = (h >>> 3) % 5 + 1, rot = ((h >>> 6) % 19) - 9;
  return `<button class="stamp ink-${ink}" style="--r:${rot}deg;--d:${(i * 0.06).toFixed(2)}s" data-act="open-stamp" data-id="${s.id}" aria-label="${esc(s.city)} stamp">
    ${window.TPStamps.stampSVG(s, { year: yearLabel(s.years) })}
    ${s.photo_v ? '<span class="cam" aria-label="has photo">📷</span>' : ''}</button>`;
}

// v1.2.0: guilloché security pattern for the data page
const globeWM = `<svg class="page-wm" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="3"/><ellipse cx="60" cy="60" rx="26" ry="56" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 60h112M12 32h96M12 88h96" stroke="currentColor" stroke-width="3" fill="none"/></svg>`;


/* ---------- Traveller types (v1.2.0) ----------
   Archetype (how you travel) × Vibe (what you're drawn to) = 8 × 8 = 64 permutations, e.g. "Sun-Kissed Flag Collector". */
const ARCH = [
  { id: 'rookie', e: '🧳', n: 'Packed Suitcase', c: '#ffd166', def: 'Bags packed, passport fresh, snacks ready. The big adventure starts with stamp number one!', power: 'Unlimited potential', quirk: 'Checks for the passport three times before leaving home', say: 'Are we there yet?!' },
  { id: 'globe', e: '🌍', n: 'Globe Trotter', c: '#4cc9f0', def: 'A continent-hopper. Time zones are just suggestions and jet lag is a lifestyle.', power: 'Sleeps anywhere: planes, trains, airport benches', quirk: 'Calls four different places "back home"', say: 'Which continent is next?' },
  { id: 'flag', e: '🚩', n: 'Flag Collector', c: '#ef476f', def: 'A new country always beats the same one twice. Forever chasing the next border crossing.', power: 'Knows every visa rule by heart', quirk: 'Counts a 2-hour transit as a visit (secretly)', say: 'One more flag for the wall!' },
  { id: 'deep', e: '🔍', n: 'Deep Diver', c: '#06d6a0', def: 'Why rush 10 countries when one has 10 hidden gems? Knows the back lanes and the best local stalls.', power: 'Finds the secret cafe locals love', quirk: 'Has a favourite bench in a foreign town', say: 'Wait, there is a shortcut here…' },
  { id: 'hiker', e: '🥾', n: 'Peak Bagger', c: '#2a9d8f', def: 'Hills, trails and summit selfies. Every trip needs at least one climb with a view.', power: 'Legs of steel, lungs of a mountain goat', quirk: 'Packs three snacks per kilometre', say: 'Just one more hill!' },
  { id: 'yes', e: '🚀', n: 'Year-of-Yes Adventurer', c: '#f15bb5', def: '2026 is THE year. Bags barely get unpacked before the next trip.', power: 'Packs a suitcase in 7 minutes flat', quirk: 'The calendar is mostly boarding times', say: 'Say yes to every trip!' },
  { id: 'regional', e: '🏡', n: 'Neighbourhood Navigator', c: '#80ed99', def: 'Master of the home region. Knows every border town, shortcut and snack nearby.', power: 'Plans a weekend trip in 10 minutes', quirk: 'Has strong opinions about the best laksa', say: 'Why fly far? It is all right here!' },
  { id: 'weekend', e: '🎒', n: 'Weekend Wanderer', c: '#ff9f1c', def: 'Short trips, big memories. Every school holiday and long weekend becomes a mini quest.', power: 'Turns a 3-day weekend into an epic', quirk: 'Always "just one more photo"', say: 'Long weekend? Let’s go!' },
];
const VIBES = [
  { id: 'beach', adj: 'Sun-Kissed', e: '🏝️', n: 'Beach Bum', c: '#ffd166', motifs: ['palm', 'wave', 'eagle'], def: 'Happiest with sand between the toes and a sunset on the horizon.' },
  { id: 'wild', adj: 'Wild-Hearted', e: '🏔️', n: 'Peak Chaser', c: '#06d6a0', motifs: ['mountain', 'volcano', 'fuji', 'dunes'], def: 'Mountains, volcanoes and deserts call. The view at the top is the reward.' },
  { id: 'snow', adj: 'Frosty', e: '❄️', n: 'Snow Seeker', c: '#a0e7ff', motifs: ['snow'], def: 'Thinks winter is the best season. Hot chocolate is a travel essential.' },
  { id: 'heritage', adj: 'Time-Travelling', e: '🏰', n: 'History Hunter', c: '#c08552', motifs: ['castle', 'cathedral', 'colosseum', 'pyramid', 'gate', 'tower', 'torii', 'pagoda', 'book'], def: 'Castles, temples and ancient stones. Every trip is a walk back in time.' },
  { id: 'city', adj: 'Neon City', e: '🏙️', n: 'City Slicker', c: '#7b6cff', motifs: ['skyline', 'burj', 'mbs', 'twin', 'ntower', 'eiffel', 'bigben', 'atomium', 'opera'], def: 'Skylines, subways and late-night food streets. The city never sleeps, and neither do they.' },
  { id: 'faith', adj: 'Soul-Seeking', e: '🕌', n: 'Peaceful Pilgrim', c: '#2ec4b6', motifs: ['mosque', 'kaaba'], def: 'Drawn to sacred places and calm journeys that fill the heart.' },
  { id: 'harbour', adj: 'Harbour-Hopping', e: '⚓', n: 'Harbour Hopper', c: '#118ab2', motifs: ['anchor', 'canal', 'windmill'], def: 'Ports, canals and riverside towns. Boats and bridges make the trip.' },
  { id: 'curious', adj: 'Curious', e: '🧭', n: 'Curious Explorer', c: '#ff9f1c', motifs: [], def: 'Goes wherever the map points. Every place is a surprise.' },
];
function travellerType(stamps = S.stamps) {
  const st = stats(stamps);
  const ratio = st.countries ? st.places / st.countries : 0;
  const repeat = stamps.length ? stamps.filter((s) => s.years.length > 1 || s.years.some((y) => y.includes('-'))).length / stamps.length : 0;
  const score = {
    rookie: st.places === 0 ? 9 : 0,
    globe: st.cont / 4,
    flag: (st.countries / 8) * (ratio < 2 ? 1 : 0.6),
    deep: (ratio / 3) * (st.places >= 6 ? 1 : 0.5),
    hiker: st.hikes / 3,
    yes: st.p26 / 5,
    regional: st.cont === 1 ? st.places / 3 : 0,
    weekend: 0.6,
  };
  const ranked = ARCH.map((a) => ({ a, v: score[a.id] })).sort((x, y) => y.v - x.v);
  const arch = ranked[0].a, also = ranked[1].v >= 0.8 && ranked[1].a.id !== 'weekend' ? ranked[1].a : null;
  const vc = {}; let themed = 0;
  for (const s of stamps) {
    const m = window.TPStamps.themeOf(s.country_code, s.city); const v = m && VIBES.find((x) => x.motifs.includes(m));
    if (v) { vc[v.id] = (vc[v.id] || 0) + 1; themed++; }
  }
  const vr = Object.entries(vc).sort((a, b) => b[1] - a[1]);
  const vibe = vr.length ? VIBES.find((v) => v.id === vr[0][0]) : VIBES.find((v) => v.id === 'curious');
  const vibe2 = vr[1] && vr[1][1] >= 2 ? VIBES.find((v) => v.id === vr[1][0]) : null;
  const meters = [
    ['Explorer', st.countries / 20], ['Collector', st.places / 50], ['Globetrotter', st.cont / 6],
    ['Hiker', st.hikes / 10], ['2026 energy', st.p26 / 10],
  ].map(([l, v]) => [l, Math.round(Math.min(1, v) * 100)]);
  const vibeMix = vr.map(([id, n]) => ({ v: VIBES.find((x) => x.id === id), pct: Math.round((n / themed) * 100) }));
  const name = arch.id === 'rookie' ? arch.n : `${vibe.adj} ${arch.n}`;
  return { arch, also, vibe, vibe2, vibeMix, meters, name, ratio, repeat, st };
}
const burst = (col) => `<svg class="burst" viewBox="0 0 100 100" aria-hidden="true"><path d="${(() => { let d = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 36 : 48; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); } return d + 'Z'; })()}" fill="${col}" stroke="#1b1b2f" stroke-width="3" stroke-linejoin="round"/></svg>`;
function typeCardHTML(t) {
  const a = t.arch, v = t.vibe;
  return `<div class="toon-card" style="--tc:${a.c};--tv:${v.c}">
    <div class="toon-top"><span class="toon-tag">TRAVELLER TYPE</span><span class="toon-tag alt">${v.e} ${esc(v.n)}</span></div>
    <div class="toon-hero">
      <div class="toon-mascot">${burst(a.c)}<span class="toon-emo">${a.e}</span><span class="toon-emo2">${v.e}</span></div>
      <div class="toon-bubble">${esc(a.say)}</div>
    </div>
    <h3 class="toon-name">${esc(t.name)}</h3>
    <p class="toon-def">${esc(a.def)}${a.id !== 'rookie' ? ' ' + esc(v.def) : ''}</p>
    <div class="toon-perks"><div><b>⚡ Superpower</b><span>${esc(a.power)}</span></div><div><b>😜 Funny habit</b><span>${esc(a.quirk)}</span></div></div>
    <div class="toon-meters">${t.meters.map(([l, n]) => `<div class="tm"><span>${l}</span><div class="tm-bar"><i style="width:${n}%"></i></div><b>${n}</b></div>`).join('')}</div>
    ${t.vibeMix.length ? `<div class="toon-mix">${t.vibeMix.map((m) => `<span style="--mc:${m.v.c}">${m.v.e} ${esc(m.v.n)} ${m.pct}%</span>`).join('')}</div>` : ''}
    ${t.also ? `<div class="toon-also">…with a dash of <b>${t.also.e} ${esc(t.also.n)}</b></div>` : ''}
  </div>`;
}
function deckHTML(t) {
  const card = (x, mine, kind) => `<div class="mini-toon ${mine ? 'mine' : ''}" style="--tc:${x.c}">${mine ? '<span class="you">YOU!</span>' : ''}
      <div class="mini-m">${burst(x.c)}<span>${x.e}</span></div><b>${esc(kind === 'v' ? x.adj : x.n)}</b><small>${esc(kind === 'v' ? x.n : '')}</small><p>${esc(x.def)}</p></div>`;
  return `<h4 class="deck-h">How you travel <small>(8 types)</small></h4>
    <div class="deck">${[...ARCH].sort((x, y) => (y.id === t.arch.id) - (x.id === t.arch.id)).map((x) => card(x, x.id === t.arch.id, 'a')).join('')}</div>
    <h4 class="deck-h">What you love <small>(8 vibes · 64 combos)</small></h4>
    <div class="deck">${[...VIBES].sort((x, y) => (y.id === t.vibe.id) - (x.id === t.vibe.id)).map((x) => card(x, x.id === t.vibe.id && t.arch.id !== 'rookie', 'v')).join('')}</div>`;
}
function travellerSummary(name, t, sm) {
  const st = t.st;
  if (!st.places) return `${esc(name)} is a <b>Packed Suitcase</b>: the passport is ready and waiting for its very first stamp. Add a place you’ve been to start the story!`;
  const missing = CONT_ORDER.filter((c) => !st.continents.has(c)).map((c) => CONT[c]);
  const busiest = sm.ys.length ? sm.ys.reduce((a, b) => (sm.years[b] > sm.years[a] ? b : a)) : null;
  const parts = [];
  parts.push(`${esc(name)} is a <b>${esc(t.name)}</b> ${t.arch.e}${t.vibe.e}, with <b>${st.places}</b> place${st.places > 1 ? 's' : ''} stamped across <b>${st.countries}</b> countr${st.countries > 1 ? 'ies' : 'y'} and <b>${st.cont}</b> continent${st.cont > 1 ? 's' : ''}${sm.ys[0] ? ` since ${sm.ys[0]}` : ''}.`);
  if (sm.fav) parts.push(`The favourite is <b>${flag(sm.fav)} ${esc(cname(sm.fav))}</b> (${sm.top[0][1]} place${sm.top[0][1] > 1 ? 's' : ''})${busiest ? `, and <b>${busiest}</b> was the busiest travel year with ${sm.years[busiest]} trip${sm.years[busiest] > 1 ? 's' : ''}` : ''}.`);
  if (t.vibeMix.length) parts.push(`Mostly drawn to <b>${esc(t.vibe.n.toLowerCase())}</b> spots${t.vibe2 ? `, with a soft spot for <b>${esc(t.vibe2.n.toLowerCase())}</b> places` : ''}.`);
  if (st.p26) parts.push(`In 2026 so far: ${st.p26} place${st.p26 > 1 ? 's' : ''} in ${st.c26} countr${st.c26 > 1 ? 'ies' : 'y'}.`);
  if (t.st.hikes) parts.push(`Has conquered ${t.st.hikes} hike${t.st.hikes > 1 ? 's' : ''}, topping out at ${t.st.peak.toLocaleString('en')} m. ⛰️`);
  parts.push(missing.length ? `Next quest 🗺️: first stamp in <b>${esc(missing[0])}</b>${missing.length > 1 ? ` (${missing.length} continents still to unlock)` : ''}.` : 'All six continents unlocked: a true world explorer! 🌏');
  return parts.join(' ');
}

/* ---------- World map (shared by Home and Map) ---------- */
async function ensureWorld() {
  if (!window.d3) await loadScript('https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js');
  if (!window.topojson) await loadScript('https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js');
  if (!WORLD) WORLD = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json')).json();
}
function drawWorld(card, codes, byCountry, { zoom = true, H = 500 } = {}) {
  const d3 = window.d3, W = 960;
  const visitedNum = new Map();
  for (const c of codes) { const cc = S.cByCode[c]; if (cc?.iso_num) visitedNum.set(String(cc.iso_num).padStart(3, '0'), c); }
  const feats = topojson.feature(WORLD, WORLD.objects.countries).features;
  const proj = d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'Sphere' }), path = d3.geoPath(proj);
  card.innerHTML = '';
  const svg = d3.select(card).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'World map of visited countries');
  const defs = svg.append('defs');
  const g1 = defs.append('linearGradient').attr('id', 'gold').attr('x1', 0).attr('y1', 0).attr('x2', 1).attr('y2', 1);
  g1.append('stop').attr('offset', '0%').attr('stop-color', '#f8e3a4'); g1.append('stop').attr('offset', '100%').attr('stop-color', '#cf9d43');
  svg.append('path').datum({ type: 'Sphere' }).attr('d', path).attr('fill', '#0f2342');
  const g = svg.append('g');
  g.append('path').datum(d3.geoGraticule10()).attr('d', path).attr('fill', 'none').attr('stroke', 'rgba(255,255,255,.06)').attr('stroke-width', 0.5);
  const tip = document.createElement('div'); tip.className = 'map-tip hidden'; card.append(tip);
  const showTip = (ev, text) => { const r = card.getBoundingClientRect(); tip.textContent = text; tip.style.left = (ev.clientX - r.left) + 'px'; tip.style.top = (ev.clientY - r.top) + 'px'; tip.classList.remove('hidden'); };
  g.selectAll('path.c').data(feats).join('path').attr('class', 'c').attr('d', path)
    .attr('fill', (d) => (visitedNum.has(String(d.id)) ? 'url(#gold)' : '#26385d'))
    .attr('stroke', '#0c1830').attr('stroke-width', 0.4)
    .on('pointermove click', (ev, d) => { const code = visitedNum.get(String(d.id)); showTip(ev, code ? `${flag(code)} ${cname(code)} · ${byCountry[code].length} place${byCountry[code].length > 1 ? 's' : ''}` : (d.properties?.name || '')); })
    .on('pointerleave', () => tip.classList.add('hidden'));
  const pins = codes.map((c) => S.cByCode[c]).filter((c) => c && c.lat != null && c.lng != null);
  const pg = g.append('g');
  const pin = pg.selectAll('g').data(pins).join('g').attr('transform', (c) => `translate(${proj([c.lng, c.lat])})`)
    .on('pointermove click', (ev, c) => showTip(ev, `${flag(c.code)} ${c.name} · ${byCountry[c.code].length} place${byCountry[c.code].length > 1 ? 's' : ''}`));
  pin.append('circle').attr('r', 7).attr('fill', 'rgba(255,213,107,.25)').append('animate').attr('attributeName', 'r').attr('values', '4;10;4').attr('dur', '2.6s').attr('repeatCount', 'indefinite');
  pin.append('circle').attr('class', 'dot').attr('r', 3.6).attr('fill', '#ffd56b').attr('stroke', '#7a2234').attr('stroke-width', 1.4);
  if (zoom) {
    const z = d3.zoom().scaleExtent([1, 10]).translateExtent([[0, 0], [W, H]])
      .filter((ev) => (ev.type === 'wheel' ? ev.ctrlKey || ev.metaKey : ev.type.startsWith('touch') ? ev.touches.length > 1 : !ev.button))
      .on('zoom', (ev) => {
        g.attr('transform', ev.transform);
        pin.attr('transform', (c) => `translate(${proj([c.lng, c.lat])}) scale(${1 / ev.transform.k})`);
      });
    svg.call(z).style('touch-action', 'pan-x pan-y');
    card._zoom = { svg, z };
  }
}
async function homeMap(codes, byCountry) {
  try { await ensureWorld(); } catch (e) { const c = $('#homeMap'); if (c) c.innerHTML = `<p class="empty" style="padding:20px;color:#f3b6b0">${esc(e.message)}</p>`; return; }
  const card = $('#homeMap'); if (S.view !== 'home' || !card) return;
  drawWorld(card, codes, byCountry, { zoom: true });
}


/* ---------- v1.3.0 travel cat (original character: grey kitty, red scarf, bobble hat) ---------- */
// v2.2.0 travel buddies (original characters): cat · duck · teddy bear, each rolling a suitcase
const SUITCASE = `<g class="suitcase"><path d="M44 50 L60 38" stroke="#3a3a4a" stroke-width="3" stroke-linecap="round"/>
    <rect x="6" y="46" width="44" height="46" rx="8" fill="#ffd166" stroke="#3a2a10" stroke-width="3"/>
    <path d="M16 48v42M40 48v42" stroke="#f4a261" stroke-width="4"/><rect x="20" y="40" width="16" height="8" rx="3" fill="none" stroke="#3a2a10" stroke-width="3"/>
    <circle cx="27" cy="62" r="6" fill="#ef476f" stroke="#3a2a10" stroke-width="1.5"/><path d="M27 58l1.2 2.6 2.8.2-2.1 1.8.7 2.7-2.6-1.5-2.6 1.5.7-2.7-2.1-1.8 2.8-.2z" fill="#fff"/>
    <rect x="18" y="74" width="16" height="9" rx="2" fill="#4cc9f0" stroke="#3a2a10" stroke-width="1.5" transform="rotate(-8 26 78)"/>
    <g class="wheel" style="transform-origin:14px 96px"><circle cx="14" cy="96" r="5" fill="#3a3a4a"/><path d="M14 92v8M10 96h8" stroke="#ddd" stroke-width="1.2"/></g>
    <g class="wheel" style="transform-origin:42px 96px"><circle cx="42" cy="96" r="5" fill="#3a3a4a"/><path d="M42 92v8M38 96h8" stroke="#ddd" stroke-width="1.2"/></g></g>`;
const BUDDY = {
  cat: `<g class="cat-body">
    <path class="tail" d="M96 64 q-22 -4 -20 -26 q1 -8 8 -6" fill="none" stroke="#8d99a6" stroke-width="7" stroke-linecap="round"/>
    <g class="leg l1"><rect x="98" y="74" width="9" height="22" rx="4.5" fill="#8d99a6"/><ellipse cx="102.5" cy="96" rx="6" ry="4" fill="#fff"/></g>
    <g class="leg l2"><rect x="128" y="74" width="9" height="22" rx="4.5" fill="#8d99a6"/><ellipse cx="132.5" cy="96" rx="6" ry="4" fill="#fff"/></g>
    <ellipse cx="117" cy="68" rx="25" ry="18" fill="#a3aebb"/><ellipse cx="120" cy="74" rx="14" ry="10" fill="#fff"/>
    <path d="M100 60q6 -4 10 0M104 66q5 -3 9 0" stroke="#8d99a6" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="leg l3"><rect x="106" y="76" width="9" height="21" rx="4.5" fill="#a3aebb"/><ellipse cx="110.5" cy="97" rx="6" ry="4" fill="#fff"/></g>
    <g class="leg l4"><rect x="134" y="76" width="9" height="21" rx="4.5" fill="#a3aebb"/><ellipse cx="138.5" cy="97" rx="6" ry="4" fill="#fff"/></g>
    <path d="M130 60 q-6 -8 -18 -8" stroke="#3a3a4a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g class="cat-head">
      <path d="M128 34 l2 -20 l14 13z" fill="#a3aebb"/><path d="M131 30 l1.5 -11 l7 7z" fill="#ffb3c6"/>
      <path d="M162 34 l-1 -20 l-14 12z" fill="#a3aebb"/><path d="M159 30 l-1 -11 l-7 6z" fill="#ffb3c6"/>
      <circle cx="145" cy="44" r="20" fill="#a3aebb"/><ellipse cx="146" cy="53" rx="11" ry="8" fill="#fff"/>
      <path d="M132 22 q13 -16 28 0 z" fill="#4361ee"/><rect x="130" y="20" width="32" height="6" rx="3" fill="#fff"/><circle cx="146" cy="8" r="5" fill="#fff"/>
      <g class="eyes"><ellipse cx="139" cy="42" rx="3.6" ry="4.6" fill="#24202e"/><ellipse cx="153" cy="42" rx="3.6" ry="4.6" fill="#24202e"/><circle cx="140.2" cy="40.4" r="1.3" fill="#fff"/><circle cx="154.2" cy="40.4" r="1.3" fill="#fff"/></g>
      <path d="M144 49 h4 l-2 2.4z" fill="#ff8fab"/><path d="M146 51.4 q-2.6 3 -5 1 M146 51.4 q2.6 3 5 1" stroke="#24202e" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path d="M134 50 h-10 M134 53 l-9 2 M158 50 h10 M158 53 l9 2" stroke="#6b7480" stroke-width="1"/>
      <ellipse cx="135" cy="50" rx="3" ry="1.8" fill="#ffb3c6" opacity=".7"/><ellipse cx="157" cy="50" rx="3" ry="1.8" fill="#ffb3c6" opacity=".7"/></g>
    <path d="M126 60 q20 8 36 -2 l2 6 q-20 10 -40 2z" fill="#e63946"/><path class="scarf" d="M132 64 q-8 6 -18 4 l2 8 q10 0 18 -6z" fill="#e63946"/>
    <path d="M130 63 l2 4 M136 64 l1 4 M142 64 v4 M148 63 v4 M154 62 v4" stroke="#fff" stroke-width="1.4" opacity=".7"/>
  </g>`,
  duck: `<path d="M60 38 Q82 42 100 63" stroke="#3a3a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g class="cat-body">
    <g class="leg l1"><path d="M106 86v9" stroke="#f77f00" stroke-width="4" stroke-linecap="round"/><path d="M100 97h13l-4-4z" fill="#f77f00" stroke="#c45d00" stroke-width="1"/></g>
    <g class="leg l2"><path d="M124 86v9" stroke="#f77f00" stroke-width="4" stroke-linecap="round"/><path d="M118 97h13l-4-4z" fill="#f77f00" stroke="#c45d00" stroke-width="1"/></g>
    <path class="tail" d="M92 70q-9-4-7-14q8 3 10 11z" fill="#ffd60a" stroke="#c9a000" stroke-width="1.3"/>
    <ellipse cx="114" cy="73" rx="26" ry="18" fill="#ffd60a" stroke="#c9a000" stroke-width="1.5"/><ellipse cx="118" cy="79" rx="14" ry="8" fill="#fff3b0"/>
    <path class="wing" d="M100 66q13-7 22 6q-11 8-22-1z" fill="#ffc300" stroke="#c9a000" stroke-width="1.3"/>
    <circle cx="138" cy="46" r="17" fill="#ffd60a" stroke="#c9a000" stroke-width="1.5"/>
    <path d="M134 30q2-9 8-3q0-7 6-4" fill="none" stroke="#c9a000" stroke-width="2.2" stroke-linecap="round"/>
    <g class="eyes"><ellipse cx="143" cy="42" rx="3.2" ry="4.2" fill="#24202e"/><circle cx="144.2" cy="40.6" r="1.2" fill="#fff"/></g>
    <path d="M151 46q11 0 13 5q-6 5-15 1z" fill="#f77f00" stroke="#c45d00" stroke-width="1.2"/><path d="M151 50q6 1 12 1" stroke="#c45d00" stroke-width="1"/>
    <ellipse cx="139" cy="51" rx="3.5" ry="2" fill="#ff8fab" opacity=".75"/>
    <path d="M123 58q15 9 30-1l2 6q-17 11-34 2z" fill="#4361ee"/><path class="scarf" d="M127 62q-8 6-17 4l2 7q10 0 17-5z" fill="#4361ee"/>
    <path d="M128 61l2 4M135 62v4M142 61v4M148 59v4" stroke="#fff" stroke-width="1.4" opacity=".75"/>
  </g>`,
  bear: `<path d="M60 38 Q72 44 82 52" stroke="#3a3a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g class="cat-body">
    <g class="leg l1"><rect x="108" y="80" width="11" height="17" rx="5.5" fill="#8b5a2b"/><ellipse cx="113.5" cy="97" rx="7" ry="3.6" fill="#e9c9a6"/></g>
    <g class="leg l2"><rect x="124" y="80" width="11" height="17" rx="5.5" fill="#8b5a2b"/><ellipse cx="129.5" cy="97" rx="7" ry="3.6" fill="#e9c9a6"/></g>
    <rect x="94" y="54" width="15" height="25" rx="6" fill="#2a9d8f" stroke="#1f1a2e" stroke-width="1.5"/><path d="M97 64h9" stroke="#1f1a2e" stroke-width="1.2"/>
    <ellipse cx="121" cy="68" rx="20" ry="21" fill="#a47148"/><ellipse cx="124" cy="73" rx="12" ry="13" fill="#e9c9a6"/>
    <path class="tail" d="M106 64Q94 58 83 52" stroke="#a47148" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="82" cy="51" r="4.5" fill="#8b5a2b"/>
    <path d="M136 64q8 6 6 16" stroke="#a47148" stroke-width="8" stroke-linecap="round" fill="none"/>
    <g class="cat-head">
      <circle cx="113" cy="25" r="7.5" fill="#a47148"/><circle cx="113" cy="25" r="3.8" fill="#e9c9a6"/>
      <circle cx="139" cy="25" r="7.5" fill="#a47148"/><circle cx="139" cy="25" r="3.8" fill="#e9c9a6"/>
      <circle cx="126" cy="39" r="18" fill="#a47148"/><ellipse cx="133" cy="46" rx="9.5" ry="7.5" fill="#e9c9a6"/>
      <g class="eyes"><ellipse cx="124" cy="36" rx="3" ry="3.8" fill="#24202e"/><ellipse cx="135" cy="35.5" rx="3" ry="3.8" fill="#24202e"/><circle cx="125" cy="34.6" r="1.1" fill="#fff"/><circle cx="136" cy="34.1" r="1.1" fill="#fff"/></g>
      <ellipse cx="137" cy="43" rx="3.8" ry="2.7" fill="#3a2416"/><path d="M137 45.5v2.5q-3 3-6 1M137 48q3 3 6 1" stroke="#3a2416" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="119" cy="45" rx="3.2" ry="1.9" fill="#ff8fab" opacity=".7"/></g>
    <path d="M108 54q18 8 34-2l2 7q-19 10-38 2z" fill="#e63946"/><path d="M114 57v5M122 58v5M130 58v5M138 56v5" stroke="#fff" stroke-width="2.2"/>
    <path class="scarf" d="M112 59q-8 7-16 6l2 7q10-1 16-7z" fill="#e63946"/>
  </g>`,
};
function buddyRun(kind) {
  const k = BUDDY[kind] ? kind : 'cat';
  return `<div class="cat-run buddy-${k}" aria-hidden="true"><div class="cat-sky">✈︎</div><div class="cat-walker"><svg viewBox="0 0 170 110" class="cat-svg">${SUITCASE}${BUDDY[k]}</svg></div><div class="cat-ground"></div></div>`;
}
const BUDDY_LABEL = { cat: '🐱 Cat', duck: '🦆 Duck', bear: '🧸 Teddy bear' };

/* v2.0.0 country stamp with a small caption under it */
function countryTile(c, n, i, uid = '') {
  const h = hash(c), rot = ((h >>> 6) % 15) - 7;
  return `<button class="ctile" style="--r:${rot}deg;--d:${(i * 0.06).toFixed(2)}s" data-act="open-country" data-code="${esc(c)}" aria-label="${esc(cname(c))}: ${n} places">
    <span class="stamp cstamp">${window.TPStamps.countryStampSVG(c, cname(c), n, uid)}</span><span class="ccap">${isFav(c) ? '⭐ ' : ''}${esc(cname(c))}</span></button>`;
}
function countryCounts() { const by = {}; for (const s of S.stamps) by[s.country_code] = (by[s.country_code] || 0) + 1; return Object.keys(by).sort((a, b) => cname(a).localeCompare(cname(b))).map((c) => [c, by[c]]); }

/* ---------- Home (data page) ---------- */
function mrz(o, st) {
  const nm = (o.name || o.email.split('@')[0]).toUpperCase().normalize('NFKD').replace(/[^A-Z ]/g, '').trim().replace(/\s+/g, '<');
  const l1 = ('P<TPF' + nm + '<<').padEnd(44, '<').slice(0, 44);
  const l2 = (passNo(o.email) + '<' + 'C' + String(st.countries).padStart(3, '0') + 'P' + String(st.places).padStart(3, '0') + 'K' + st.cont + '<<TPF2026').padEnd(44, '<').slice(0, 44);
  return esc(l1) + '<br>' + esc(l2);
}
// v1.2.0: guilloché security pattern for the data page
const GUILLOCHE = (() => {
  let d = '';
  for (let k = 0; k < 14; k++) {
    let p = `M0 ${20 + k * 14}`;
    for (let x = 0; x <= 640; x += 8) p += ` L${x} ${(20 + k * 14 + Math.sin(x / 38 + k * .7) * 9 + Math.sin(x / 13 + k) * 2.4).toFixed(1)}`;
    d += `<path d="${p}"/>`;
  }
  let r = '';
  for (let k = 0; k < 36; k++) r += `<ellipse cx="0" cy="0" rx="92" ry="34" transform="rotate(${k * 5})"/>`;
  return `<svg class="dp-guilloche" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".6">${d}</g></svg>
    <svg class="dp-rosette" viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".5">${r}<circle r="96"/><circle r="30"/></g></svg>`;
})();
function seal(n, label, cls = '', sub = '') {
  return `<div class="seal ${cls}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="2.2 2"/><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
    <div class="seal-n">${n}${sub ? `<small>${sub}</small>` : ''}</div><div class="seal-l">${label}</div></div>`;
}
function summary() {
  const byC = {}, years = {};
  for (const s of S.stamps) {
    (byC[s.country_code] ||= 0); byC[s.country_code]++;
    for (const y of s.years) if (/^\d{4}$/.test(y)) years[y] = (years[y] || 0) + 1;
  }
  const ys = Object.keys(years).sort();
  const top = Object.entries(byC).sort((a, b) => b[1] - a[1] || cname(a[0]).localeCompare(cname(b[0]))).slice(0, 5);
  const first = ys[0] || sortYears([...new Set(S.stamps.flatMap((s) => s.years))])[0] || '—';
  return { top, years, ys, first, fav: top[0] ? top[0][0] : null };
}
function renderHome() {
  const o = S.owner, st = stats(), name = displayName(o), sm = summary(), tt = travellerType();
  const byCountry = {}; for (const s of S.stamps) (byCountry[s.country_code] ||= []).push(s.city);
  const codes = Object.keys(byCountry).sort((a, b) => cname(a).localeCompare(cname(b)));
  const latest = [...S.stamps].sort((a, b) => b.updated_at - a.updated_at);
  const ng = nextGoal(st);
  const max = sm.top.length ? sm.top[0][1] : 1;
  const maxY = Math.max(1, ...Object.values(sm.years));
  const yrs = sm.ys.slice(-10);
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">${isMine() ? `Welcome back, ${esc(name)} ✈️` : `Passport of ${esc(name)}`}<small>${st.countries} countries · ${st.places} places</small></h2>
    ${newYearBanner()}
    <div class="section top-stamps">
      <h3 class="h-title" style="font-size:1.05rem">🛂 My country stamps<small>${st.countries} ${st.countries === 1 ? 'country' : 'countries'} · tap one to open its page</small></h3>
      ${codes.length ? `<div class="paper cstamps"><div class="ctile-grid">${codes.map((c, i) => countryTile(c, byCountry[c].length, i, 'h')).join('')}</div></div>`
        : `<div class="next-card">No stamps yet. <button class="btn btn-gold btn-sm" data-act="add-stamp">+ Add your first stamp</button></div>`}
      <div class="row" style="margin-top:12px"><button class="btn btn-primary" data-act="add-stamp">＋ Quick Stamp</button></div>
    </div>
    ${buddyRun(S.owner?.buddy)}
    <div class="datapage paper">
      ${GUILLOCHE}
      <div class="dp-head">
        <svg class="dp-emblem" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="44" fill="none" stroke="currentColor" stroke-width="5"/><ellipse cx="60" cy="60" rx="20" ry="44" fill="none" stroke="currentColor" stroke-width="4"/><path d="M16 60h88M22 38h76M22 82h76" stroke="currentColor" stroke-width="4" fill="none"/></svg>
        <div class="dp-title"><b>MY TRAVEL PASSPORT</b><span>MY TRAVEL STAMPS · PASPORT PERJALANAN SAYA</span></div>
        <div class="dp-type">P<small>TYPE</small></div>
      </div>
      <div class="dp-body">
        <div class="dp-photo">
          <div class="avatar">${esc(initials(name))}</div>
          <div class="sig">${esc(name)}</div>
        </div>
        <div class="dp-fields">
          <div class="dp-f wide"><span>Name</span><b>${esc(name.toUpperCase())}</b></div>
          <div class="dp-f"><span>Passport No.</span><b class="red">${passNo(o.email)}</b></div>
          <div class="dp-f"><span>Nationality</span><b>WORLD TRAVELLER</b></div>
          <div class="dp-f"><span>Travelling since</span><b>${esc(sm.first)}</b></div>
          <div class="dp-f"><span>Latest stamp</span><b>${latest[0] ? flag(latest[0].country_code) + ' ' + esc(latest[0].city) : '—'}</b></div>
          <div class="dp-f wide"><span>Favourite countries ⭐</span><b class="favs">${favs().length ? favs().map((c) => `${flag(c)} ${esc(cname(c))}`).join(' · ') : '<small>Tap ☆ on a country card to star up to 3</small>'}</b></div>
        </div>
        <div class="dp-ghost" aria-hidden="true">${esc(initials(name))}</div>
      </div>
      <div class="dp-band"><span>✦ TRAVEL RECORD ✦</span></div>
      <div class="seals">
        ${seal(st.countries, 'Countries', 'ink-2')}
        ${seal(st.places, 'Places', 'ink-1')}
        ${seal(st.cont, 'Continents', 'ink-3', '/6')}
        ${seal(st.c26, 'Countries 2026', 'ink-4 y26')}
        ${seal(st.p26, 'Places 2026', 'ink-4 y26')}
        ${seal(st.photos, 'Photos', 'ink-5')}
      </div>
      <div class="conts">${CONT_ORDER.map((c) => `<span class="cont ${st.continents.has(c) ? 'on' : ''}">${st.continents.has(c) ? '✓ ' : ''}${CONT[c]}</span>`).join('')}</div>
      ${sm.top.length ? `<div class="dp-sum">
        <div class="sum-box"><h4>Top countries</h4>${sm.top.map(([c, n]) => `<div class="sum-row"><span>${flag(c)} ${esc(cname(c))}</span><div class="sum-bar"><i style="width:${((n / max) * 100).toFixed(0)}%"></i></div><b>${n}</b></div>`).join('')}</div>
        <div class="sum-box"><h4>Trips by year</h4><div class="yr-chart">${yrs.map((y) => `<div class="yr-col ${y === '2026' ? 'now' : ''}"><i style="height:${Math.max(8, (sm.years[y] / maxY) * 100).toFixed(0)}%"></i><b>${sm.years[y]}</b><span>'${y.slice(2)}</span></div>`).join('') || '<small style="color:var(--muted)">Add visit years to see your timeline.</small>'}</div></div>
      </div>` : ''}
      <div class="mrz">${mrz(o, st)}</div>
    </div>
    <div class="section">
      <h3 class="h-title" style="font-size:1.05rem">🗺️ My travel map<small>${st.countries} highlighted · pinch with 2 fingers to zoom</small></h3>
      <div class="map-wrap"><div class="map-card home-map" id="homeMap"><p class="empty" style="color:#9fb0cd;padding:30px;text-align:center">Loading world map… 🌍</p></div>
        <div class="map-zoom"><button data-act="mz" data-k="1.6" aria-label="Zoom in">＋</button><button data-act="mz" data-k="0.625" aria-label="Zoom out">−</button><button data-act="mz" data-k="0" aria-label="Reset map">⟲</button></div></div>
    </div>
    ${ng ? `<div class="next-card"><b>Next reward:</b> ${ng.ico} ${esc(ng.t)} — ${esc(ng.d)}<div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, (st[ng.k] / ng.n) * 100).toFixed(0)}%"></div></div><small style="color:#9fb0cd">${st[ng.k]} / ${ng.n}</small></div>` : ''}
  </div>`;
  homeMap(codes, byCountry);
}

/* v2.4.0 favourites: up to 3 starred countries per member */
const favs = () => { try { return JSON.parse(S.owner?.favs || '[]'); } catch { return []; } };
const isFav = (c) => favs().includes(c);
async function toggleFav(code, btn) {
  let f = favs();
  if (f.includes(code)) f = f.filter((x) => x !== code);
  else { if (f.length >= 3) return toast('You can star up to 3 favourite countries. Remove one first.', true); f.push(code); }
  await busy(btn, async () => {
    const r = await api('/profile', { method: 'PUT', body: { email: S.viewEmail, favs: f } });
    S.owner.favs = JSON.stringify(r.favs); toast(r.favs.includes(code) ? `⭐ ${cname(code)} is a favourite` : `Removed ${cname(code)} from favourites`);
    if (!$('#modal').classList.contains('hidden') && $('#modalCard .bigcard')) openCountryCard(code);
    render();
  });
}
const favBtn = (code, cls = '') => `<button type="button" class="fav-btn ${isFav(code) ? 'on' : ''} ${cls}" data-act="fav" data-code="${code}" title="${isFav(code) ? 'Remove favourite' : 'Star as favourite (max 3)'}" aria-pressed="${isFav(code)}">${isFav(code) ? '★' : '☆'}</button>`;

/* v2.4.0 Welcome 2027: a little plane tows a banner across Home (until end of January 2027) */
function newYearBanner() {
  const now = new Date(); let hide = false; try { hide = localStorage.getItem('tp_ny2027') === '1'; } catch {}
  if (hide || now < new Date('2026-12-20T00:00:00') || now > new Date('2027-01-31T23:59:59')) return '';
  const fw = [[12, 30, '#ffd166'], [78, 22, '#ff6b9a'], [50, 14, '#8be9fd'], [90, 55, '#b8f28a']].map(([x, y, c], i) => `<span class="fw" style="left:${x}%;top:${y}%;--c:${c};animation-delay:${i * .7}s"></span>`).join('');
  return `<div class="ny-banner" role="img" aria-label="Welcome 2027, Happy New Year">${fw}
    <div class="ny-fly"><svg viewBox="0 0 330 70" class="ny-svg">
      <path d="M118 35 C100 33 96 33 84 34" stroke="#f6e7c1" stroke-width="1.6" fill="none" stroke-dasharray="3 3"/>
      <path class="ny-flag" d="M4 14 H82 Q78 35 82 56 H4 Q10 35 4 14Z" fill="#c1121f" stroke="#7a0c10" stroke-width="2"/>
      <text x="43" y="32" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="700" font-size="13" fill="#ffe8a3">Welcome</text>
      <text x="43" y="49" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="800" font-size="17" fill="#fff">2027 ✨</text>
      <g transform="translate(120 12)">
        <path d="M6 22 Q4 14 16 12 L70 10 Q92 10 98 22 Q92 34 70 34 L16 32 Q4 30 6 22Z" fill="#f4f1ea" stroke="#1f1a2e" stroke-width="2"/>
        <path d="M70 10 Q92 10 98 22 L80 22 Q76 14 70 10Z" fill="#c1121f"/>
        <circle cx="34" cy="20" r="3.4" fill="#8ecae6" stroke="#1f1a2e" stroke-width="1.2"/><circle cx="46" cy="20" r="3.4" fill="#8ecae6" stroke="#1f1a2e" stroke-width="1.2"/><circle cx="58" cy="20" r="3.4" fill="#8ecae6" stroke="#1f1a2e" stroke-width="1.2"/>
        <path d="M44 22 L30 44 L44 42 L60 24Z" fill="#c1121f" stroke="#1f1a2e" stroke-width="1.6"/><path d="M14 13 L6 0 L16 1 L26 12Z" fill="#c1121f" stroke="#1f1a2e" stroke-width="1.6"/>
        <g class="ny-prop" style="transform-origin:100px 22px"><ellipse cx="100" cy="22" rx="2.2" ry="12" fill="#1f1a2e" opacity=".75"/></g>
      </g></svg></div>
    <div class="ny-text"><b>Happy New Year 2027! 🎆</b><span>Selamat Tahun Baru: more stamps, more hikes, more memories.</span></div>
    <button class="ny-x" data-act="ny-hide" aria-label="Hide new year banner">×</button></div>`;
}

/* ---------- Passport flip-book ---------- */
function pages() {
  const by = {};
  for (const s of S.stamps) (by[s.country_code] ||= []).push(s);
  const codes = Object.keys(by).sort((a, b) => cname(a).localeCompare(cname(b)));
  return [{ type: 'owner' }, ...codes.map((c) => ({ type: 'country', code: c, stamps: by[c].sort((a, b) => a.city.localeCompare(b.city)) })), { type: 'blank' }];
}
function pageHTML(pg, i, total) {
  const no = `<div class="page-no">— ${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')} —</div>`;
  if (pg.type === 'owner') {
    const st = stats(), cc = countryCounts();
    return `${globeWM}<div class="owner-v2">
      <div class="belongs">This passport belongs to</div>
      <div class="sig-name">${esc(ownerName())}</div>
      <div class="sig-line"><span>${passNo(S.owner.email)}</span><span>🌍 ${st.countries} · 📍 ${st.places}${st.hikes ? ` · 🥾 ${st.hikes}` : ''}</span></div>
      ${cc.length ? `<div class="ctile-grid small">${cc.map(([c, n], i) => countryTile(c, n, i, 'o')).join('')}</div>`
        : '<p style="color:var(--muted);margin-top:30px">Your stamp pages are empty. Add your first stamp! 🛂</p>'}
    </div>${no}`;
  }
  if (pg.type === 'blank') {
    return `${globeWM}<div class="blank-page"><div class="visa">V I S A S</div><div style="font-size:3rem">🛫</div>
      <p>Been somewhere new? Stamp a new country or place.</p>
      <button class="btn btn-primary" data-act="add-stamp">+ Add stamp</button></div>${no}`;
  }
  const c = S.cByCode[pg.code] || { name: pg.code, continent: '' };
  return `${globeWM}<div class="pg-head"><span class="flag">${flag(pg.code)}</span>
      <div><h2>${esc(c.name)}</h2><div class="meta">${esc(CONT[c.continent] || '')} · ${pg.stamps.length} place${pg.stamps.length > 1 ? 's' : ''}</div></div>
      <div class="tools">${favBtn(pg.code, 'btn btn-ghost btn-sm')}<button class="btn btn-ghost btn-sm" data-act="ccard" data-code="${esc(pg.code)}" title="Country card">🃏</button><button class="btn btn-ghost btn-sm" data-act="add-stamp" data-code="${esc(pg.code)}" title="Add a place in ${esc(c.name)}">+ Place</button>
      <button class="btn btn-danger btn-sm" data-act="del-country" data-code="${esc(pg.code)}" title="Remove this country page">🗑</button></div></div>
    <div class="pg-sub"><span>ENTRY · ${esc(pg.code)}</span><span>${esc(sortYears([...new Set(pg.stamps.flatMap((s) => s.years))]).slice(-3).join(' · '))}</span></div>
    <div class="cmap" id="cmap-${esc(pg.code)}"><div class="cmap-load">🗺️ Drawing ${esc(c.name)}…</div></div>
    <div class="stamp-grid">${pg.stamps.map(stampHTML).join('')}</div>${no}`;
}
function renderPassport() {
  const P = pages(); S.page = Math.min(S.page, P.length - 1);
  $('#main').innerHTML = `<div class="view book-wrap">
    <h2 class="h-title" style="align-self:flex-start">🛂 ${isMine() ? 'My Passport' : esc(ownerName()) + '’s Passport'}<small>${stats().countries} countries · ${stats().places} places</small></h2>
    <div class="book" id="book"><div class="page paper" id="page"></div></div>
    <div class="book-nav"><button class="nav-btn" data-act="pg-prev" aria-label="Previous page">◀</button><span id="pgCount"></span><button class="nav-btn" data-act="pg-next" aria-label="Next page">▶</button></div>
    <div class="page-index" id="pgIndex"></div>
  </div>
  <button class="btn btn-primary fab" data-act="add-stamp">+ Add stamp</button>`;
  goPage(S.page, false);
  const book = $('#book'); let sx = null;
  book.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  book.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) goPage(S.page + (dx < 0 ? 1 : -1)); });
}
function goPage(i, animate = true) {
  const P = pages(); i = Math.max(0, Math.min(P.length - 1, i));
  const book = $('#book'), cur = $('#page'); if (!cur) return;
  if (animate && i === S.page) return;
  if (animate) {
    flyPlane(i > S.page ? 1 : -1);
    const clone = cur.cloneNode(true); clone.removeAttribute('id'); clone.classList.add('flip', i > S.page ? 'next' : 'prev');
    book.append(clone); clone.addEventListener('animationend', () => clone.remove());
  }
  S.page = i; cur.innerHTML = pageHTML(P[i], i, P.length);
  if (P[i].type === 'country') drawCountryMap(P[i].code, P[i].stamps);
  $('#pgCount').textContent = `${i + 1} / ${P.length}`;
  $('#pgIndex').innerHTML = P.map((p, n) => `<button data-act="pg-go" data-n="${n}" class="${n === i ? 'on' : ''}" title="${p.type === 'country' ? esc(cname(p.code)) : p.type === 'owner' ? 'Owner page' : 'New page'}">${p.type === 'country' ? flag(p.code) : p.type === 'owner' ? '👤' : '➕'}</button>`).join('');
}
document.addEventListener('keydown', (e) => {
  if (S.view !== 'passport' || !$('#modal').classList.contains('hidden') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight') goPage(S.page + 1); if (e.key === 'ArrowLeft') goPage(S.page - 1);
});

/* ---------- Stamp detail ---------- */
function openStamp(id) {
  const s = S.stamps.find((x) => x.id === +id); if (!s) return;
  const ink = (hash(s.id + s.city) >>> 3) % 5 + 1;
  openModal(`<div class="stamp-hero ink-${ink}">${window.TPStamps.stampSVG(s, { year: yearLabel(s.years), uid: 'm' })}</div>
    <h3>${flag(s.country_code)} ${esc(s.city)}</h3>
    <div style="color:var(--muted);font-size:.86rem">${esc(s.country_name || cname(s.country_code))} · ${esc(CONT[s.continent] || '')}</div>
    <div class="photo-box">${s.photo_v ? `<img src="/api/photo/${s.id}?v=${s.photo_v}" alt="Photo of ${esc(s.city)}">` : '<div>📷 No photo yet</div>'}</div>
    <div class="field"><label>Visited</label><div class="chips">${sortYears(s.years).map((y) => `<span class="chip static on">${esc(y)}</span>`).join('')}</div></div>
    ${s.note ? `<div class="note-view">“${esc(s.note)}”</div>` : ''}
    <div class="row" style="margin-top:14px">
      <label class="btn btn-gold btn-sm">📷 ${s.photo_v ? 'Replace photo' : 'Add photo'}<input type="file" accept="image/*" class="hidden" data-photo="${s.id}"></label>
      ${s.photo_v ? `<button class="btn btn-ghost btn-sm" data-act="photo-del" data-id="${s.id}">Remove photo</button>` : ''}
      <button class="btn btn-ghost btn-sm" data-act="edit-stamp" data-id="${s.id}">✏️ Edit</button>
      <button class="btn btn-danger btn-sm" data-act="del-stamp" data-id="${s.id}">🗑 Remove stamp</button>
    </div>`);
}
async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read this image')); i.src = url; });
    const max = 1280, sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let q = 0.82, data = c.toDataURL('image/jpeg', q);
    while (data.length > 1_200_000 && q > 0.4) { q -= 0.12; data = c.toDataURL('image/jpeg', q); }
    return data;
  } finally { URL.revokeObjectURL(url); }
}
async function uploadPhoto(id, file) {
  const data = await compressImage(file);
  await api('/photo/' + id, { method: 'PUT', body: { data } });
}


/* ---------- v1.3.0 Quick Stamp: country → tap places → when ---------- */
const QS = { code: '', sel: new Set(), q: '' };
function qsCountriesHTML() {
  const q = QS.q.trim().toLowerCase();
  const mine = new Set(S.stamps.map((s) => s.country_code));
  let list = S.catalog.countries.filter((c) => c.active && (!q || c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q));
  list.sort((a, b) => (mine.has(b.code) - mine.has(a.code)) || a.name.localeCompare(b.name));
  const more = list.length > 36 && !q; if (more) list = list.slice(0, 36);
  return list.map((c) => `<button type="button" class="qs-chip ${QS.code === c.code ? 'on' : ''}" data-act="qs-country" data-code="${c.code}">${flag(c.code)} ${esc(c.name)}${mine.has(c.code) ? ' <small>✓</small>' : ''}</button>`).join('')
    + (more ? '<span class="qs-more">Type to find more countries…</span>' : '') + (list.length ? '' : '<span class="qs-more">No match. Try another spelling.</span>');
}
function qsPlacesHTML() {
  const list = S.catalog.places[QS.code] || [];
  const mine = new Set(S.stamps.filter((s) => s.country_code === QS.code).map((s) => s.city));
  if (!list.length) return '<span class="qs-more">No places listed yet for this country.</span>';
  return list.map((p) => `<button type="button" class="qs-chip place ${QS.sel.has(p.name) ? 'on' : ''}" data-act="qs-place" data-name="${esc(p.name)}">${QS.sel.has(p.name) ? '✓ ' : ''}${esc(p.name)}${mine.has(p.name) ? ' <small>📍</small>' : ''}</button>`).join('');
}
function qsRefresh() {
  const wrap = $('#qsPlacesWrap'); if (!wrap) return;
  wrap.classList.toggle('hidden', !QS.code);
  if (QS.code) {
    $('#qsCName').textContent = `${flag(QS.code)} ${cname(QS.code)}`;
    $('#qsPlaces').innerHTML = qsPlacesHTML();
    const n = (S.catalog.places[QS.code] || []).length; $('#qsPlaceSearch').classList.toggle('hidden', n <= 12);
    qsFilterPlaces();
  }
  const n = QS.sel.size, btn = $('#qsGo');
  btn.disabled = !n; btn.textContent = n ? `Stamp ${n} place${n > 1 ? 's' : ''} 🛂` : 'Tap the places you went';
}
function qsFilterPlaces() {
  const q = ($('#qsPlaceSearch')?.value || '').trim().toLowerCase();
  $$('#qsPlaces .qs-chip').forEach((b) => b.classList.toggle('hidden', !!q && !b.dataset.name.toLowerCase().includes(q)));
}
function openQuickStamp(code = '') {
  QS.code = code; QS.sel = new Set(); QS.q = '';
  const admin = S.me.role === 'admin';
  const chip = (y) => `<button type="button" class="chip ${y === '2026' ? 'on' : ''}" data-act="yr" data-y="${y}">${yLab(y)}</button>`;
  openModal(`<h3>Quick Stamp 🛂</h3>
    <p style="color:var(--muted);font-size:.86rem;margin:0 0 10px">${isMine() ? 'Your passport' : 'Passport of ' + esc(ownerName())} · notes & photos can be added later on each stamp</p>
    <div class="qs-step"><span class="qs-n">1</span>Country</div>
    <input class="input" id="qsSearch" placeholder="🔍 Type a country…" autocomplete="off">
    <div class="qs-chips qs-countries" id="qsCountries">${qsCountriesHTML()}</div>
    <div id="qsPlacesWrap" class="hidden">
      <div class="qs-step"><span class="qs-n">2</span>Tap all the places you went in <b id="qsCName"></b><button type="button" class="linkish" data-act="qs-all" style="margin-left:auto">Select all</button></div>
      <input class="input hidden" id="qsPlaceSearch" placeholder="🔍 Find a place" autocomplete="off">
      <div class="qs-chips qs-places" id="qsPlaces"></div>
      <div style="margin-top:6px"><button type="button" class="linkish" data-act="req-toggle">${admin ? '➕ Add a new place' : 'Place not listed? Ask the admin to add it'}</button></div>
      <div id="reqBox" class="row hidden" style="margin-top:8px"><input class="input" id="reqName" maxlength="60" placeholder="Place name" style="flex:1"><button type="button" class="btn btn-ghost btn-sm" data-act="req-send">${admin ? '＋ Add' : 'Send request'}</button></div>
    </div>
    <div class="qs-step"><span class="qs-n">3</span>When?</div>
    <div class="chips qs-years">${QUICK_YEARS.map(chip).join('')}</div>
    <p class="form-msg" id="fMsg"></p>
    <button type="button" class="btn btn-primary btn-block qs-go" id="qsGo" data-act="qs-go" disabled>Tap the places you went</button>`);
  qsRefresh();
  if (!code) setTimeout(() => $('#qsSearch')?.focus(), 50);
}
async function qsSubmit(btn) {
  const years = $$('#modalCard .chip.on[data-y]').map((b) => b.dataset.y), msg = $('#fMsg');
  msg.textContent = '';
  if (!QS.code || !QS.sel.size) { msg.textContent = 'Choose a country and tap at least one place.'; return; }
  if (!years.length) { msg.textContent = 'Pick when you went.'; return; }
  btn.disabled = true;
  try {
    const code = QS.code, r = await api('/stamps/batch', { method: 'POST', body: { email: S.viewEmail, country_code: code, cities: [...QS.sel], years } });
    await loadPassport();
    if (S.view === 'passport') { const n = pages().findIndex((p) => p.code === code); S.page = Math.max(0, n); }
    render();
    const parts = [r.added ? `${r.added} new` : '', r.merged ? `${r.merged} updated` : ''].filter(Boolean).join(' · ');
    openModal(`<div class="qs-done"><div class="qs-done-stamp">${window.TPStamps.countryStampSVG(code, cname(code), S.stamps.filter((s) => s.country_code === code).length, 'done')}</div>
      <h3>Stamped! 🎉</h3><p style="color:var(--muted);margin:4px 0 14px">${flag(code)} ${esc(cname(code))} · ${parts}</p>
      <p style="font-weight:700;margin:0 0 8px">Add a photo or note? (optional)</p>
      <div class="qs-chips">${r.ids.map((x) => `<button type="button" class="qs-chip" data-act="open-stamp" data-id="${x.id}">📷 ${esc(x.city)}</button>`).join('')}</div>
      <button type="button" class="btn btn-ghost btn-block" data-act="close" style="margin-top:14px">Done</button></div>`);
  } catch (er) { msg.textContent = er.message; btn.disabled = false; }
}

/* ---------- Add / edit stamp form ---------- */
function countryOptions(sel) {
  const act = S.catalog.countries.filter((c) => c.active);
  return CONT_ORDER.map((ct) => {
    const list = act.filter((c) => c.continent === ct); if (!list.length) return '';
    return `<optgroup label="${CONT[ct]}">${list.map((c) => `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${flag(c.code)} ${esc(c.name)}</option>`).join('')}</optgroup>`;
  }).join('');
}
function cityOptions(code, sel) {
  const list = S.catalog.places[code] || [];
  const mine = new Set(S.stamps.filter((s) => s.country_code === code).map((s) => s.city));
  if (!list.length) return '<option value="">No places listed yet</option>';
  return '<option value="">Choose a place…</option>' + list.map((p) => `<option value="${esc(p.name)}" ${p.name === sel ? 'selected' : ''}>${esc(p.name)}${mine.has(p.name) ? ' ✓ stamped' : ''}</option>`).join('');
}
function openStampForm({ id, code } = {}) {
  if (!id) return openQuickStamp(code || '');
  const s = id ? S.stamps.find((x) => x.id === +id) : null;
  const ys = new Set(s?.years || []); const admin = S.me.role === 'admin';
  const chip = (y) => `<button type="button" class="chip ${ys.has(y) ? 'on' : ''}" data-act="yr" data-y="${y}">${y}</button>`;
  openModal(`<h3>${s ? 'Edit stamp' : 'New stamp 🛂'}</h3>
    <p style="color:var(--muted);font-size:.86rem;margin:0 0 14px">${isMine() ? 'Your passport' : 'Passport of ' + esc(ownerName())}</p>
    <form id="stampForm" data-id="${s ? s.id : ''}">
    ${s ? `<div class="field"><label>Place</label><div><b>${flag(s.country_code)} ${esc(s.city)}</b>, ${esc(cname(s.country_code))}</div></div>`
      : `<div class="field"><label for="fCountry">Country</label><select class="input" id="fCountry"><option value="">Choose a country…</option>${countryOptions(code)}</select></div>
         <div class="field"><label for="fCity">Place / city</label><select class="input" id="fCity" ${code ? '' : 'disabled'}>${code ? cityOptions(code) : '<option value="">Choose a country first</option>'}</select>
           <div style="margin-top:6px"><button type="button" class="linkish" data-act="req-toggle">${admin ? '➕ Add a new place to this country' : 'Place not listed? Ask the admin to add it'}</button></div>
           <div id="reqBox" class="row hidden" style="margin-top:8px"><input class="input" id="reqName" maxlength="60" placeholder="Place name" style="flex:1"><button type="button" class="btn btn-ghost btn-sm" data-act="req-send">${admin ? 'Add' : 'Send request'}</button></div>
         </div>`}
      <div class="field"><label>When did you go? Pick one or more</label>
        <div class="chips">${[...QUICK_YEARS, ...[...ys].filter((y) => !QUICK_YEARS.includes(y))].map((y) => chip(y).replace(`>${y}<`, `>${yLab(y)}<`)).join('')}</div></div>
      <div class="field"><label for="fNote">Short note (optional)</label>
        <textarea class="input" id="fNote" rows="3" maxlength="400" placeholder="A favourite memory, in 50 words or less…">${esc(s?.note || '')}</textarea>
        <div class="counter" id="fCount">${words(s?.note)}/50 words</div></div>
      ${s ? '' : '<div class="field"><label for="fPhoto">Photo (optional · 1 per place)</label><input type="file" accept="image/*" id="fPhoto" class="input"></div>'}
      <p class="form-msg" id="fMsg"></p>
      <div class="row end"><button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button type="submit" class="btn btn-primary">${s ? 'Save changes' : 'Stamp it! 🛂'}</button></div>
    </form>`);
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'ccSearch') { ccQ = e.target.value; const pos = e.target.selectionStart; renderCards(); const n = $('#ccSearch'); n.focus(); n.setSelectionRange(pos, pos); }
  if (e.target.id === 'hikeSearch') { hikeQ = e.target.value; const pos = e.target.selectionStart; renderHikes(); const n = $('#hikeSearch'); n.focus(); n.setSelectionRange(pos, pos); }
});
$('#modalCard').addEventListener('input', (e) => {
  if (e.target.id === 'qsSearch') { QS.q = e.target.value; $('#qsCountries').innerHTML = qsCountriesHTML(); }
  if (e.target.id === 'qsPlaceSearch') qsFilterPlaces();
  if (e.target.id === 'fNote') { const n = words(e.target.value); const c = $('#fCount'); c.textContent = `${n}/50 words`; c.classList.toggle('bad', n > 50); }
});
$('#modalCard').addEventListener('change', async (e) => {
  if (e.target.id === 'fCountry') { const sel = $('#fCity'); sel.disabled = !e.target.value; sel.innerHTML = e.target.value ? cityOptions(e.target.value) : '<option value="">Choose a country first</option>'; }
  if (e.target.dataset.photo && e.target.files[0]) {
    const id = +e.target.dataset.photo; toast('Uploading photo…');
    await busy(null, async () => { await uploadPhoto(id, e.target.files[0]); await loadPassport(); toast('Photo saved 📷'); openStamp(id); render(); });
  }
  if (e.target.id === 'catCountry') renderCatalogPlaces();
});
$('#modalCard').addEventListener('submit', async (e) => {
  if (e.target.id === 'stampForm') {
    e.preventDefault();
    const msg = $('#fMsg'), btn = e.target.querySelector('[type=submit]');
    const years = $$('#stampForm .chip.on[data-y]').map((b) => b.dataset.y), note = $('#fNote').value.trim(), id = e.target.dataset.id;
    msg.textContent = '';
    if (!years.length) { msg.textContent = 'Pick at least one year or range.'; return; }
    if (words(note) > 50) { msg.textContent = 'Keep the note to 50 words or fewer.'; return; }
    btn.disabled = true;
    try {
      if (id) {
        await api('/stamps/' + id, { method: 'PUT', body: { years, note } });
        toast('Stamp updated ✨'); closeModal(); await loadPassport(); render(); return;
      }
      const code = $('#fCountry').value, city = $('#fCity').value;
      if (!code || !city) throw new Error('Choose a country and a place.');
      const r = await api('/stamps', { method: 'POST', body: { email: S.viewEmail, country_code: code, city, years, note } });
      const file = $('#fPhoto')?.files[0];
      if (file) { try { await uploadPhoto(r.id, file); } catch (er) { toast('Stamp saved, but photo failed: ' + er.message, true); } }
      toast(r.merged ? 'Already stamped — visit years merged ✨' : `Stamped! ${flag(code)} ${city}`);
      closeModal(); await loadPassport();
      if (S.view === 'passport') { const n = pages().findIndex((p) => p.code === code); S.page = Math.max(0, n); }
      render();
    } catch (er) { msg.textContent = er.message; } finally { btn.disabled = false; }
  }
  if (e.target.id === 'nameForm') {
    e.preventDefault();
    const name = $('#nmName').value.trim(), email = e.target.dataset.email;
    await busy(e.target.querySelector('[type=submit]'), async () => {
      await api('/profile', { method: 'PUT', body: { name, email, buddy: $('#nmBuddy').value } });
      if (email === S.me.email) S.me.name = name;
      if (S.me.role === 'admin') S.members = (await api('/members')).members;
      await loadPassport(); closeModal(); toast('Name updated'); renderViewingBar(); render();
    });
  }
  if (e.target.id === 'pwForm') {
    e.preventDefault();
    const cur = $('#pwCur').value, pw = $('#pwNew').value, pw2 = $('#pwNew2').value;
    if (pw !== pw2) return toast('Passwords don’t match', true);
    await busy(e.target.querySelector('[type=submit]'), async () => { await api('/change-password', { method: 'POST', body: { current: cur, password: pw, name: S.me.name } }); closeModal(); toast('Password changed 🔐'); });
  }
});

/* ---------- Account ---------- */
function openAccount() {
  openModal(`<h3>👤 ${esc(S.me.name || S.me.email)}</h3><p style="color:var(--muted);margin:0 0 16px">${esc(S.me.email)} · <span class="tag ${S.me.role === 'admin' ? 'admin' : ''}">${esc(S.me.role)}</span></p>
    <div class="row"><button class="btn btn-ghost" data-act="edit-name" data-email="${esc(S.me.email)}">✏️ Name & travel buddy</button>
    <button class="btn btn-ghost" data-act="change-pw">🔐 Change password</button>
    ${S.me.role === 'admin' ? '<button class="btn btn-ghost" data-act="preview-visitor">👁 Preview as visitor</button>' : ''}
    <button class="btn btn-danger" data-act="logout">Log out</button></div>
    <p class="hint" style="margin-top:20px">My Travel Passport · Developed by MohdRiduan · v2.4.0</p>`);
}
function openNameForm(email) {
  const u = email === S.me.email ? S.me : S.members.find((m) => m.email === email) || S.owner;
  const bd = (S.owner?.email === email ? S.owner?.buddy : null) || u?.buddy || 'cat';
  openModal(`<h3>Name & travel buddy</h3><form id="nameForm" data-email="${esc(email)}">
    <div class="field"><label for="nmName">Name shown on the passport</label><input class="input" id="nmName" maxlength="40" required value="${esc(u?.name || '')}"></div>
    <div class="field"><label>Travel buddy on the home page</label><div class="buddy-pick">${Object.keys(BUDDY).map((k) => `<button type="button" class="bp ${k === bd ? 'on' : ''}" data-act="pick-buddy" data-k="${k}"><svg viewBox="80 0 90 110">${BUDDY[k]}</svg><span>${BUDDY_LABEL[k]}</span></button>`).join('')}</div><input type="hidden" id="nmBuddy" value="${bd}"></div>
    <div class="row end"><button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Save</button></div></form>`);
}
function openPwForm() {
  openModal(`<h3>Change password</h3><form id="pwForm">
    <div class="field"><label for="pwCur">Current password</label><input class="input" id="pwCur" type="password" required autocomplete="current-password"></div>
    <div class="field"><label for="pwNew">New password</label><input class="input" id="pwNew" type="password" minlength="8" required autocomplete="new-password"></div>
    <div class="field"><label for="pwNew2">Confirm new password</label><input class="input" id="pwNew2" type="password" minlength="8" required autocomplete="new-password"></div>
    <div class="row end"><button type="button" class="btn btn-ghost" data-act="close">Cancel</button><button class="btn btn-primary" type="submit">Change</button></div></form>`);
}

/* ---------- Rewards ---------- */
function renderRewards() {
  const st = stats(), name = ownerName(), u = unlocked(st);
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">🏆 ${isMine() ? 'My Rewards' : esc(name) + '’s Rewards'}<small>${u.length} of ${ACH.length} unlocked</small></h2>
    <div class="profile-card">
      <div class="pc-avatar">${esc(initials(name))}</div>
      <div class="pc-body">
        <div class="pc-title">${esc(name)} <button class="icon-btn" style="width:30px;height:30px;font-size:.8rem;vertical-align:middle" data-act="edit-name" data-email="${esc(S.owner.email)}" aria-label="Edit name">✏️</button></div>
        <div class="pc-rank">★ ${esc(rankTitle(st))}</div>
        <div class="pc-stats"><div><b>${st.countries}</b><span>Countries</span></div><div><b>${st.places}</b><span>Places</span></div><div><b>${st.cont}</b><span>Continents</span></div><div><b>${st.p26}</b><span>In 2026</span></div><div><b>${st.hikes}</b><span>Hikes</span></div></div>
      </div>
    </div>
    <div class="ach-grid">${ACH.map((a) => { const on = st[a.k] >= a.n; return `<div class="ach ${on ? 'on' : ''}">
      <div class="ico">${a.ico}</div><div class="t">${esc(a.t)}</div><div class="d">${esc(a.d)}</div>
      ${on ? '<div class="badge">✓ UNLOCKED</div>' : `<div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, (st[a.k] / a.n) * 100).toFixed(0)}%"></div></div><div class="d">${st[a.k]} / ${a.n}</div>`}
    </div>`; }).join('')}</div>
    <p style="color:#9fb0cd;font-size:.82rem;margin-top:16px">Only unique places, countries and hikes count: going back to the same place again never adds extra.</p>
  </div>`;
}

/* ---------- Map ---------- */
let WORLD = null;
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load map library')); document.head.append(s); });
async function renderMap() {
  const st = stats(); const byCountry = {};
  for (const s of S.stamps) (byCountry[s.country_code] ||= []).push(s.city);
  const codes = Object.keys(byCountry).sort((a, b) => cname(a).localeCompare(cname(b)));
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">🗺️ ${isMine() ? 'My Travel Map' : esc(ownerName()) + '’s Map'}<small>${st.countries} countries highlighted · pinch or scroll to zoom</small></h2>
    <div class="map-card" id="mapCard"><p class="empty" style="color:#9fb0cd;padding:40px;text-align:center">Loading world map… 🌍</p></div>
    <div class="legend"><span><i class="sw" style="background:linear-gradient(135deg,#f6dc93,#d1a24a)"></i>Visited</span><span><i class="sw" style="background:#26385d"></i>Not yet</span><span>📍 pin = visited country</span></div>
    <div class="country-chips">${codes.map((c) => `<span>${flag(c)} ${esc(cname(c))} · ${byCountry[c].length}</span>`).join('') || '<span>No countries yet — add a stamp to light up the map!</span>'}</div>
  </div>`;
  try { await ensureWorld(); } catch (e) { $('#mapCard').innerHTML = `<p class="empty" style="padding:30px;color:#f3b6b0">${esc(e.message)}</p>`; return; }
  if (S.view !== 'map') return;
  drawWorld($('#mapCard'), codes, byCountry);
}


/* ---------- v2.0.0 Hikes ---------- */
const HLEVEL = { easy: ['Easy', '🟢'], moderate: ['Moderate', '🟠'], hard: ['Hard', '🔴'], expert: ['Expert', '🟣'] };
let hikeFilter = 'all', hikeQ = '';
function renderHikes() {
  const H = window.TPHikes || [], done = Object.fromEntries(S.hikes.map((h) => [h.hike_id, h])), st = stats();
  const q = hikeQ.trim().toLowerCase();
  const list = H.filter((h) => (hikeFilter === 'all' || (hikeFilter === 'done' ? done[h.id] : h.level === hikeFilter)) && (!q || (h.name + ' ' + h.where + ' ' + cname(h.code)).toLowerCase().includes(q)));
  const by = {}; for (const h of list) (by[h.code] ||= []).push(h);
  const codes = Object.keys(by).sort((a, b) => cname(a).localeCompare(cname(b)));
  const climbed = S.hikes.reduce((t, h) => t + (hikeIndex()[h.hike_id]?.m || 0), 0);
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">🥾 ${isMine() ? 'My Hikes' : esc(ownerName()) + '’s Hikes'}<small>${H.length} well-known mountains, hills & treks</small></h2>
    <div class="hike-hero">
      <div><b>${st.hikes}</b><span>hikes done</span></div>
      <div><b>${st.peak ? st.peak.toLocaleString('en') + ' m' : '—'}</b><span>highest summit</span></div>
      <div><b>${climbed.toLocaleString('en')} m</b><span>summits stacked</span></div>
    </div>
    <input class="input hike-search" id="hikeSearch" placeholder="🔍 Search a mountain, hill or country" value="${esc(hikeQ)}" autocomplete="off">
    <div class="chips hike-filter">${[['all', 'All'], ['done', '✓ Done'], ...Object.entries(HLEVEL).map(([k, [n, e]]) => [k, `${e} ${n}`])].map(([k, n]) => `<button class="chip ${hikeFilter === k ? 'on' : ''}" data-act="hike-filter" data-k="${k}">${n}</button>`).join('')}</div>
    ${codes.map((c) => `<div class="hike-country">${flag(c)} ${esc(cname(c))}</div><div class="hike-grid">${by[c].map((h) => {
      const d = done[h.id], [ln, le] = HLEVEL[h.level];
      return `<div class="hike-card ${d ? 'done' : ''}">
        <div class="hike-badge">${window.TPStamps.hikeBadgeSVG(h, !!d)}</div>
        <div class="hike-info"><b>${esc(h.name)}</b><small>📍 ${esc(h.where)} · ${h.kind}</small>
          <span class="lvl lvl-${h.level}">${le} ${ln}</span><p>${esc(h.blurb)}</p>
          ${d ? `<div class="row"><span class="hk-done">✓ Hiked ${esc(sortYears(d.years).map(yLab).join(', '))}</span><button class="linkish" data-act="hike-undo" data-id="${h.id}">undo</button></div>`
            : `<button class="btn btn-primary btn-sm" data-act="hike-do" data-id="${h.id}">＋ I hiked it</button>`}</div></div>`;
    }).join('')}</div>`).join('') || '<p class="empty" style="color:#9fb0cd">No hike matches. Try another word.</p>'}
    <p style="color:#9fb0cd;font-size:.8rem;margin-top:14px">Heights are summit elevations (for treks: the base camp or highest pass). Check trail conditions, permits and seasons before you go.</p>
  </div>`;
}
function openHikeDone(id) {
  const h = hikeIndex()[id]; if (!h) return;
  openModal(`<div style="text-align:center"><div class="hike-hero-badge">${window.TPStamps.hikeBadgeSVG(h, false)}</div>
    <h3>${esc(h.name)}</h3><p style="color:var(--muted);margin:4px 0 12px">${flag(h.code)} ${esc(h.where)} · ${h.m.toLocaleString('en')} m</p></div>
    <div class="qs-step"><span class="qs-n">✓</span>When did you hike it?</div>
    <div class="chips qs-years">${QUICK_YEARS.map((y) => `<button type="button" class="chip ${y === '2026' ? 'on' : ''}" data-act="yr" data-y="${y}">${yLab(y)}</button>`).join('')}</div>
    <button class="btn btn-primary btn-block qs-go" data-act="hike-save" data-id="${h.id}">Add to my hikes 🥾</button>`);
}


/* ---------- v2.3.0 country geography helpers ---------- */
function placeLL(code, city) { // [lat, lng] — estimated; unknown places sit near the country centre
  const k = (window.TPCoords || {})[code + '|' + city]; if (k) return k;
  const c = S.cByCode[code] || { lat: 0, lng: 0 }, h = hash(code + city);
  return [(c.lat || 0) + ((h % 100) / 100 - 0.5) * 1.2, (c.lng || 0) + (((h >>> 8) % 100) / 100 - 0.5) * 1.2];
}
function countryFeature(code) {
  const iso = String(S.cByCode[code]?.iso_num || window.TPFacts?.[code]?.num || '').padStart(3, '0');
  if (!WORLD || iso === '000') return null;
  return (WORLD._feats ||= window.topojson.feature(WORLD, WORLD.objects.countries).features).find((x) => String(x.id) === iso) || null;
}
function mainBody(f, lnglats = []) { // drop far-away overseas parts (e.g. French Guiana) unless a stamp is there
  const d3 = window.d3; if (!f) return null;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const P = polys.map((c) => ({ type: 'Polygon', coordinates: c })), areas = P.map((g) => d3.geoArea(g));
  const big = P[areas.indexOf(Math.max(...areas))], bc = d3.geoCentroid(big);
  const keep = P.filter((g) => d3.geoDistance(d3.geoCentroid(g), bc) < 0.32 || lnglats.some((ll) => d3.geoContains(g, ll)));
  return { type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: keep.map((g) => g.coordinates) } };
}
function fitProjection(code, body, lnglats, W, H, pad) {
  const d3 = window.d3, cc = S.cByCode[code] || {};
  const ctr = body ? d3.geoCentroid(body) : [cc.lng || 0, cc.lat || 0];
  const proj = code === 'US' ? d3.geoAlbersUsa() : d3.geoMercator().rotate([-ctr[0], 0]);
  const feats = [];
  if (body) feats.push(body); else feats.push(d3.geoCircle().center(ctr).radius(0.5)());
  lnglats.forEach((ll) => feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: ll } }));
  if (body && d3.geoArea(body) < 2e-6) feats.push(d3.geoCircle().center(ctr).radius(0.25)()); // tiny states: zoom out a little
  proj.fitExtent([[pad, pad], [W - pad, H - pad]], { type: 'FeatureCollection', features: feats });
  return proj;
}
async function drawCountryMap(code, stamps) {
  const box = document.getElementById('cmap-' + code); if (!box) return;
  try { await ensureWorld(); } catch { box.innerHTML = '<div class="cmap-load">Map needs an internet connection</div>'; return; }
  if (!document.body.contains(box)) return;
  const d3 = window.d3, W = 600, H = 420, pal = window.TPStamps.flagPalette(code);
  const pts = stamps.map((s) => { const [la, ln] = placeLL(code, s.city); return { s, ll: [ln, la] }; });
  const f = countryFeature(code), body = mainBody(f, pts.map((p) => p.ll));
  const proj = fitProjection(code, body, pts.map((p) => p.ll), W, H, 62), path = d3.geoPath(proj);
  const others = (WORLD._feats || []).filter((x) => x !== f);
  // stamp layout: start above each pin, then gently push overlapping stamps apart
  const S2 = 78, L = pts.map((p) => { const xy = proj(p.ll) || proj([S.cByCode[code]?.lng || 0, S.cByCode[code]?.lat || 0]) || [W / 2, H / 2]; return { ...p, px: xy[0], py: xy[1], x: xy[0], y: xy[1] - 52 }; });
  for (let it = 0; it < 80; it++) for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
    const dx = L[b].x - L[a].x, dy = L[b].y - L[a].y, d = Math.hypot(dx, dy) || 0.01;
    if (d < S2 + 6) { const k = (S2 + 6 - d) / 2, ux = dx / d, uy = dy / d; L[a].x -= ux * k; L[a].y -= uy * k; L[b].x += ux * k; L[b].y += uy * k; }
  }
  L.forEach((p) => { p.x = Math.max(S2 / 2 + 4, Math.min(W - S2 / 2 - 4, p.x)); p.y = Math.max(S2 / 2 + 4, Math.min(H - S2 / 2 - 14, p.y)); });
  const tint = pal.blob;
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="cmap-svg" role="img" aria-label="Map of ${esc(cname(code))} with your stamps">
    <defs><filter id="cmsh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#1f1a2e" flood-opacity=".25"/></filter>
      <pattern id="cmdots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${pal.bg}" opacity=".18"/></pattern></defs>
    <rect width="${W}" height="${H}" rx="16" fill="#e6f1f7"/>
    <path d="${path(d3.geoGraticule10()) || ''}" fill="none" stroke="#b8d3e3" stroke-width=".6"/>
    ${others.map((o) => { const d = path(o); return d ? `<path d="${d}" fill="#f4eedf" stroke="#d3c6a6" stroke-width=".7"/>` : ''; }).join('')}
    ${body ? `<path d="${path(body)}" fill="${tint}" stroke="${pal.bg}" stroke-width="3" stroke-linejoin="round" filter="url(#cmsh)"/><path d="${path(body)}" fill="url(#cmdots)" stroke="#1f1a2e" stroke-width="1" stroke-dasharray="4 3" stroke-opacity=".55"/>`
      : `<circle cx="${W / 2}" cy="${H / 2}" r="60" fill="${tint}" stroke="${pal.bg}" stroke-width="3"/>`}
    <g class="cm-compass" transform="translate(${W - 40} 40)"><circle r="20" fill="#fffaf0" stroke="#c9a45c" stroke-width="1.5"/><path d="M0-16 5 0 0 16-5 0z" fill="${pal.bg}" stroke="#1f1a2e" stroke-width="1"/><text y="-22" text-anchor="middle" font-size="9" font-weight="800" fill="#1f1a2e">N</text></g>
    ${L.map((p) => `<line x1="${p.px.toFixed(1)}" y1="${p.py.toFixed(1)}" x2="${p.x.toFixed(1)}" y2="${(p.y + 10).toFixed(1)}" stroke="#1f1a2e" stroke-width="1.4" stroke-dasharray="3 2"/>`).join('')}
    ${L.map((p) => `<circle cx="${p.px.toFixed(1)}" cy="${p.py.toFixed(1)}" r="4.5" fill="${pal.acc}" stroke="#1f1a2e" stroke-width="1.6"/>`).join('')}
    ${L.map((p, i) => `<g class="cm-st" data-act="open-stamp" data-id="${p.s.id}" style="animation-delay:${(i * 0.08).toFixed(2)}s;transform-origin:${p.x.toFixed(0)}px ${p.y.toFixed(0)}px">
      ${window.TPStamps.stampSVG(p.s, { year: yearLabel(p.s.years), uid: 'cm' }).replace('<svg ', `<svg x="${(p.x - S2 / 2).toFixed(1)}" y="${(p.y - S2 / 2).toFixed(1)}" width="${S2}" height="${S2}" `)}
      <text x="${p.x.toFixed(1)}" y="${(p.y + S2 / 2 + 10).toFixed(1)}" text-anchor="middle" class="cm-lab">${esc(p.s.city)}</text></g>`).join('')}
  </svg><div class="cmap-note">📍 Places are shown at their approximate location.</div>`;
}

/* ---------- v2.3.0 Country Cards (collectible deck for every country) ---------- */
let ccFilter = 'all', ccQ = '';
const outlineCache = new Map();
function outlinePath(code, W = 160, H = 100) {
  const k = code + W + 'x' + H; if (outlineCache.has(k)) return outlineCache.get(k);
  if (!window.d3 || !WORLD) return '';
  const f = countryFeature(code), body = mainBody(f);
  let d = '';
  if (body) { const proj = fitProjection(code, body, [], W, H, 6); d = window.d3.geoPath(proj)(body) || ''; }
  outlineCache.set(k, d); return d;
}
function cardData(code) {
  const F = (window.TPFacts || {})[code] || {}, c = S.cByCode[code] || { name: code, continent: '' };
  const mine = S.stamps.filter((s) => s.country_code === code);
  const n = mine.length, rar = n >= 10 ? ['plat', 'Platinum Rose', '💎'] : n >= 5 ? ['gold', 'Gold', '★★★'] : n >= 3 ? ['silver', 'Silver', '★★'] : n >= 1 ? ['bronze', 'Bronze', '★'] : ['locked', 'Not yet visited', '☆'];
  return { F, c, mine, n, rar };
}
function ccArt(code, W, H) {
  const pal = window.TPStamps.flagPalette(code), d = outlinePath(code, W, H);
  return `<svg viewBox="0 0 ${W} ${H}" class="ccart-svg" data-outline="${code}" aria-hidden="true">
    <defs><linearGradient id="ccg${code}${W}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal.bg}"/><stop offset="1" stop-color="${pal.acc}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#ccg${code}${W})"/><circle cx="${W * .8}" cy="${H * .22}" r="${H * .45}" fill="#fff" opacity=".18"/>
    ${d ? `<path d="${d}" fill="#fffdf6" stroke="#1f1a2e" stroke-width="${W > 200 ? 2 : 1.4}" stroke-linejoin="round"/>` : `<text x="${W / 2}" y="${H / 2 + 12}" text-anchor="middle" font-size="${H * .5}">${flag(code)}</text>`}</svg>`;
}
function renderCards() {
  const all = S.catalog.countries.filter((c) => c.active || S.stamps.some((s) => s.country_code === c.code));
  const got = new Set(S.stamps.map((s) => s.country_code));
  const q = ccQ.trim().toLowerCase();
  let list = all.filter((c) => (ccFilter === 'all' || (ccFilter === 'got' ? got.has(c.code) : ccFilter === 'not' ? !got.has(c.code) : c.continent === ccFilter)) && (!q || c.name.toLowerCase().includes(q)));
  list.sort((a, b) => (got.has(b.code) - got.has(a.code)) || a.name.localeCompare(b.name));
  const nGot = all.filter((c) => got.has(c.code)).length;
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">🃏 ${isMine() ? 'My Country Cards' : esc(ownerName()) + '’s Country Cards'}<small>${nGot} of ${all.length} collected · tap a card to flip through its facts</small></h2>
    <div class="cc-prog"><div class="bar-track"><div class="bar-fill" style="width:${(nGot / all.length * 100).toFixed(1)}%"></div></div></div>
    <input class="input hike-search" id="ccSearch" placeholder="🔍 Find a country" value="${esc(ccQ)}" autocomplete="off">
    <div class="chips hike-filter">${[['all', 'All'], ['got', '✓ Collected'], ['not', 'Not yet'], ...CONT_ORDER.map((k) => [k, CONT[k]])].map(([k, n]) => `<button class="chip ${ccFilter === k ? 'on' : ''}" data-act="cc-filter" data-k="${k}">${n}</button>`).join('')}</div>
    <div class="ccard-grid">${list.map((c, i) => {
      const { F, n, rar } = cardData(c.code);
      return `<button class="ccard r-${rar[0]}" data-act="ccard" data-code="${c.code}" style="--d:${Math.min(i, 24) * 0.03}s">
        <span class="ccd-top">${isFav(c.code) ? '<span class="ccd-star">★</span>' : ''}<b>${esc(c.name)}</b><span class="ccd-hp">${n ? n + '📍' : ''}</span><span class="ccd-type" title="${esc(F.type || '')}">${F.te || '🌍'}</span></span>
        <span class="ccd-art">${ccArt(c.code, 160, 100)}<span class="ccd-flag">${flag(c.code)}</span></span>
        <span class="ccd-meta">${esc(F.type || '')} · ${esc(CONT[c.continent] || '')}</span>
        <span class="ccd-rar">${rar[2]} ${rar[1]}</span>
        <span class="ccd-holo" aria-hidden="true"></span></button>`;
    }).join('') || '<p class="empty" style="color:#9fb0cd">No country matches.</p>'}</div>
    <p style="color:#9fb0cd;font-size:.8rem;margin-top:14px">Capital, area, languages and currency come from the open world-countries dataset. Card lining: 🥉 Bronze 1–2 places · 🥈 Silver 3–4 · 🥇 Gold 5–9 · 💎 Platinum rose gold 10+.</p>
  </div>`;
  if (!WORLD) ensureWorld().then(() => { if (S.view === 'cards') $$('.ccart-svg').forEach((el) => { el.outerHTML = ccArt(el.dataset.outline, 160, 100); }); }).catch(() => {});
}
function openCountryCard(code) {
  const { F, c, mine, n, rar } = cardData(code);
  const yrs = sortYears([...new Set(mine.flatMap((s) => s.years))]).map(yLab);
  const areaBar = Math.min(100, Math.max(4, (Math.log10((F.area || 1) + 1) / Math.log10(17100000)) * 100));
  const nb = F.bor ? `${F.bor} neighbour${F.bor > 1 ? 's' : ''}${F.land ? ' · landlocked' : ''}` : F.land ? 'Landlocked' : 'Island nation (no land borders)';
  const idx = S.catalog.countries.findIndex((x) => x.code === code) + 1;
  openModal(`<div class="bigcard r-${rar[0]}">
    <div class="bc-top"><span class="bc-stage">${esc(F.sub || CONT[c.continent] || '')}</span><b>${esc(c.name)}</b><span class="bc-hp">${n ? `<small>PLACES</small>${n}` : '<small>NOT YET</small>—'}</span><span class="bc-type">${F.te || '🌍'}</span></div>
    <div class="bc-art">${ccArt(code, 320, 190)}${favBtn(code, 'bc-star')}<span class="bc-flag">${flag(code)}</span>${n ? '' : '<span class="bc-lock">NOT YET VISITED</span>'}</div>
    <div class="bc-strip">${esc(F.type || '')} type · ${esc(F.dem ? F.dem + ' · ' : '')}${esc(CONT[c.continent] || '')}</div>
    <div class="bc-moves">
      <div class="mv"><span class="mv-i">🏛️</span><span class="mv-n">Capital</span><span class="mv-v">${esc(F.cap || '—')}</span></div>
      <div class="mv"><span class="mv-i">🗣️</span><span class="mv-n">Language</span><span class="mv-v">${esc((F.lang || []).join(', ') || '—')}</span></div>
      <div class="mv"><span class="mv-i">💰</span><span class="mv-n">Currency</span><span class="mv-v">${esc(F.cur || '—')}</span></div>
      <div class="mv"><span class="mv-i">📐</span><span class="mv-n">Area</span><span class="mv-v">${(F.area || 0).toLocaleString('en')} km²<i class="mv-bar"><b style="width:${areaBar.toFixed(0)}%"></b></i></span></div>
      <div class="mv"><span class="mv-i">🧭</span><span class="mv-n">Borders</span><span class="mv-v">${nb}</span></div>
    </div>
    <div class="bc-fact"><b>⚡ Fun fact</b>${esc(F.fact || '')}</div>
    ${n ? `<div class="bc-mine"><b>Your stamps</b><div class="qs-chips">${mine.map((s) => `<button type="button" class="qs-chip" data-act="open-stamp" data-id="${s.id}">📍 ${esc(s.city)}</button>`).join('')}</div>${yrs.length ? `<small>Visited: ${esc(yrs.join(', '))}</small>` : ''}</div>`
      : `<div class="bc-mine"><button type="button" class="btn btn-primary btn-sm" data-act="add-stamp" data-code="${code}">＋ Stamp ${esc(c.name)}</button></div>`}
    <div class="bc-foot"><span>${rar[2]} ${rar[1]}</span><span>#${String(idx).padStart(3, '0')}/${S.catalog.countries.length}</span></div>
    <span class="ccd-holo" aria-hidden="true"></span></div>`);
  if (!WORLD) ensureWorld().then(() => { const el = $('#modalCard .ccart-svg'); if (el) el.outerHTML = ccArt(code, 320, 190); }).catch(() => {});
}

/* ---------- Admin ---------- */
async function renderAdmin() {
  $('#main').innerHTML = '<p class="empty" style="color:#9fb0cd">Loading admin…</p>';
  let d; try { d = await api('/admin/overview'); } catch (e) { return; }
  S.admin = d;
  const memberOpts = d.users.map((u) => `<option value="${esc(u.email)}">${esc(u.name || u.email)}</option>`).join('');
  const status = (u) => (!u.has_pw ? '<span class="tag warn">Needs PIN</span>' : u.must_change ? '<span class="tag warn">Setting up</span>' : '<span class="tag">Active</span>');
  $('#main').innerHTML = `<div class="view">
    <h2 class="h-title">🛡️ Admin<small>Members, PINs, resets & the places catalog</small></h2>
    <div class="card preview-card"><h3>👁 Visitor view</h3><p style="margin:0 0 10px;color:var(--muted);font-size:.88rem">See the sign-in page exactly as a person who isn’t logged in sees it, including Family PIN, Forgot password and Request access. You stay signed in and nothing is sent.</p>
      <button class="btn btn-primary" data-act="preview-visitor">Preview as visitor</button></div>

    <div class="card"><h3>👪 Members <span class="count-pill">${d.users.length}</span></h3>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Name</th><th class="hide-sm">Email</th><th>🌍</th><th>📍</th><th>Status</th><th></th></tr></thead><tbody>
      ${d.users.map((u) => `<tr><td><b>${esc(u.name || '—')}</b> ${u.role === 'admin' ? '<span class="tag admin">admin</span>' : ''}</td><td class="hide-sm">${esc(u.email)}</td><td>${u.countries}</td><td>${u.places}</td><td>${status(u)}</td>
        <td><div class="row" style="flex-wrap:nowrap"><button class="btn btn-ghost btn-sm" data-act="admin-view" data-email="${esc(u.email)}" title="View passport">👁</button>
        <button class="btn btn-ghost btn-sm" data-act="admin-pin" data-email="${esc(u.email)}" title="Send a PIN">🔑</button>
        <button class="btn btn-ghost btn-sm" data-act="edit-name" data-email="${esc(u.email)}" title="Rename">✏️</button>
        ${u.email !== S.me.email ? `<button class="btn btn-danger btn-sm" data-act="admin-remove" data-email="${esc(u.email)}" title="Remove member">✕</button>` : ''}</div></td></tr>`).join('')}
      </tbody></table></div>
      <form id="addMember" class="row" style="margin-top:14px"><input class="input" id="amEmail" type="email" placeholder="new.member@gmail.com" required style="flex:2;min-width:180px">
        <input class="input" id="amName" placeholder="Name" maxlength="40" style="flex:1;min-width:110px">
        <select class="input" id="amRole" style="flex:0 0 120px"><option value="member">Member</option><option value="admin">Admin</option></select>
        <button class="btn btn-primary" type="submit">Invite</button></form>
    </div>

    <div class="card"><h3>🙋 New access requests <span class="count-pill">${(d.joins || []).length}</span></h3>
      <p style="margin:-4px 0 10px;color:var(--muted);font-size:.84rem">Once you approve, the person is signed in automatically the next time they open the app on the device they requested from, then sets their own password. The PIN is only a backup.</p>
      ${(d.joins || []).length ? d.joins.map((r) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid #ece2c9;padding:8px 0">
        <div><b>${esc(r.name || r.email)}</b><br><small style="color:var(--muted)">${esc(r.email)} · ${fmtDate(r.created_at)}</small>${r.message ? `<br><small>“${esc(r.message)}”</small>` : ''}</div>
        <div class="row"><button class="btn btn-primary btn-sm" data-act="join-approve" data-id="${r.id}">Approve & send PIN</button><button class="btn btn-ghost btn-sm" data-act="join-reject" data-id="${r.id}">Reject</button></div></div>`).join('') : '<p class="empty">No one is waiting.</p>'}
    </div>

    <div class="card"><h3>🔁 Password reset requests <span class="count-pill">${d.resets.length}</span></h3>
      ${d.resets.length ? d.resets.map((r) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid #ece2c9;padding:8px 0">
        <div><b>${esc(r.name || r.email)}</b><br><small style="color:var(--muted)">${esc(r.email)} · ${fmtDate(r.created_at)}</small></div>
        <div class="row"><button class="btn btn-primary btn-sm" data-act="reset-approve" data-id="${r.id}">Approve & send PIN</button><button class="btn btn-ghost btn-sm" data-act="reset-reject" data-id="${r.id}">Reject</button></div></div>`).join('') : '<p class="empty">No pending requests.</p>'}
    </div>

    <div class="card"><h3>🔑 Family PINs</h3>
      <p style="margin:0 0 10px;color:var(--muted);font-size:.88rem">PINs are 8 digits, work once and expire after 14 days. Generate a set of 8 for anyone invited, or one PIN tied to a single member.</p>
      <div class="row"><select class="input" id="pinFor" style="flex:1;min-width:200px"><option value="">Any invited member (set of 8)</option>${memberOpts}</select>
        <button class="btn btn-gold" data-act="pin-gen">Generate</button></div>
      <h4 style="margin:16px 0 6px;font-size:.8rem;letter-spacing:.12em;color:var(--muted)">RECENT & ACTIVE PINS</h4>
      ${d.pins.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>PIN</th><th>For</th><th class="hide-sm">Expires</th><th>Status</th><th></th></tr></thead><tbody>
        ${d.pins.map((p) => { const st = p.used_at ? `Used by ${esc(p.used_by)}` : p.revoked ? 'Revoked' : p.expires_at < d.now ? 'Expired' : 'Active';
          return `<tr><td style="font-family:var(--mono)">••••••${esc(p.hint)}</td><td>${esc(p.email || 'Anyone invited')}</td><td class="hide-sm">${fmtDate(p.expires_at)}</td><td><span class="tag ${st === 'Active' ? 'admin' : ''}">${st}</span></td>
          <td>${st === 'Active' ? `<button class="btn btn-ghost btn-sm" data-act="pin-revoke" data-id="${p.id}">Revoke</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="empty">No PINs yet.</p>'}
    </div>

    <div class="card"><h3>📍 Place requests <span class="count-pill">${d.placeReqs.length}</span></h3>
      ${d.placeReqs.length ? d.placeReqs.map((r) => `<div class="row" style="justify-content:space-between;border-bottom:1px solid #ece2c9;padding:8px 0">
        <div>${flag(r.country_code)} <b>${esc(r.name)}</b>, ${esc(r.country_name || r.country_code)}<br><small style="color:var(--muted)">from ${esc(r.email)}</small></div>
        <div class="row"><button class="btn btn-primary btn-sm" data-act="preq-approve" data-id="${r.id}">Add to list</button><button class="btn btn-ghost btn-sm" data-act="preq-reject" data-id="${r.id}">Reject</button></div></div>`).join('') : '<p class="empty">No requests.</p>'}
    </div>

    <div class="card"><h3>🌍 Countries & places catalog</h3>
      <div class="row"><select class="input" id="catCountry" style="flex:1">${S.catalog.countries.map((c) => `<option value="${c.code}">${flag(c.code)} ${esc(c.name)}${c.active ? '' : ' (removed)'}</option>`).join('')}</select></div>
      <div id="catPlaces"></div>
      <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700">➕ Add a new country</summary>
        <form id="addCountry" style="margin-top:10px"><div class="grid2">
          <input class="input" id="acName" placeholder="Country name" required maxlength="60">
          <input class="input" id="acCode" placeholder="ISO code, 2 letters (e.g. SG)" required maxlength="2">
          <select class="input" id="acCont">${CONT_ORDER.map((c) => `<option value="${c}">${CONT[c]}</option>`).join('')}<option value="AN">Antarctica</option></select>
          <input class="input" id="acNum" placeholder="ISO numeric (optional, for the map)" maxlength="3">
          <input class="input" id="acLat" placeholder="Latitude (optional)"><input class="input" id="acLng" placeholder="Longitude (optional)">
        </div><button class="btn btn-primary" type="submit" style="margin-top:10px">Add country</button></form></details>
    </div>
  </div>`;
  renderCatalogPlaces();
}
function renderCatalogPlaces() {
  const code = $('#catCountry')?.value; if (!code) return;
  const c = S.cByCode[code], list = S.catalog.places[code] || [];
  $('#catPlaces').innerHTML = `<div class="place-chips">${list.map((p) => `<span>${esc(p.name)}<button data-act="cat-del-place" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">×</button></span>`).join('') || '<span class="empty">No places yet</span>'}</div>
    <form id="addPlace" class="row"><input class="input" id="apName" placeholder="New place in ${esc(c.name)}" maxlength="60" required style="flex:1"><button class="btn btn-gold" type="submit">Add place</button>
    ${c.active ? `<button type="button" class="btn btn-danger" data-act="cat-del-country" data-code="${code}">Remove country</button>` : `<button type="button" class="btn btn-ghost" data-act="cat-restore-country" data-code="${code}">Restore country</button>`}</form>`;
}
document.addEventListener('submit', async (e) => {
  const f = e.target;
  if (f.id === 'addMember') {
    e.preventDefault();
    await busy(f.querySelector('[type=submit]'), async () => {
      await api('/admin/users', { method: 'POST', body: { email: $('#amEmail').value, name: $('#amName').value, role: $('#amRole').value } });
      S.members = (await api('/members')).members; toast('Member invited — now send them a PIN 🔑'); renderAdmin();
    });
  }
  if (f.id === 'addPlace') {
    e.preventDefault(); const code = $('#catCountry').value;
    await busy(f.querySelector('[type=submit]'), async () => {
      await api('/admin/catalog/place', { method: 'POST', body: { country_code: code, name: $('#apName').value } });
      await loadCatalog(); $('#catCountry').value = code; renderCatalogPlaces(); toast('Place added');
    });
  }
  if (f.id === 'addCountry') {
    e.preventDefault();
    await busy(f.querySelector('[type=submit]'), async () => {
      const code = $('#acCode').value.toUpperCase();
      await api('/admin/catalog/country', { method: 'POST', body: { name: $('#acName').value, code, continent: $('#acCont').value, iso_num: $('#acNum').value, lat: $('#acLat').value || null, lng: $('#acLng').value || null } });
      await loadCatalog(); toast('Country added'); await renderAdmin(); $('#catCountry').value = code; renderCatalogPlaces();
    });
  }
});
function showPins(r, who) {
  const exp = fmtDate(r.expires_at);
  const name = who ? (S.admin?.users.find((u) => u.email === who)?.name || who) : '';
  const msg = (pin) => `Hi${name ? ' ' + name : ''}! Your My Travel Passport PIN is ${pin}. Open ${APP_URL}, tap "Family PIN", enter your email${who ? ' (' + who + ')' : ''} and this PIN, then set your own password and name. Valid until ${exp}. ✈️❄️`;
  openModal(`<h3>🔑 ${r.pins.length > 1 ? 'Your set of ' + r.pins.length + ' PINs' : 'PIN for ' + esc(name)}</h3>
    <p style="color:var(--muted);font-size:.86rem;margin:0">Shown only once — copy them now. Each works once, until ${esc(exp)}.</p>
    <div class="pin-out">${r.pins.map((p) => `<div>${p}</div>`).join('')}</div>
    <div class="row">
      <button class="btn btn-gold btn-sm" data-act="copy" data-text="${esc(r.pins.length > 1 ? r.pins.join('\n') : msg(r.pins[0]))}">📋 Copy${r.pins.length > 1 ? ' all' : ' message'}</button>
      ${who ? `<a class="btn btn-ghost btn-sm" href="mailto:${esc(who)}?subject=${enc('Your My Travel Passport PIN')}&body=${enc(msg(r.pins[0]))}">✉️ Email</a>
      <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(msg(r.pins[0]))}">💬 WhatsApp</a>` : ''}
    </div>`);
}

/* ---------- Global click actions ---------- */
document.addEventListener('click', async (e) => {
  const tab = e.target.closest('#tabs button'); if (tab) return go(tab.dataset.view);
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id, email = el.dataset.email;
  switch (a) {
    case 'close': closeModal(); break;
    case 'pick-buddy': $$('.buddy-pick .bp').forEach((b) => b.classList.toggle('on', b === el)); $('#nmBuddy').value = el.dataset.k; break;
    case 'fav': await toggleFav(el.dataset.code, el); break;
    case 'ny-hide': try { localStorage.setItem('tp_ny2027', '1'); } catch {} el.closest('.ny-banner')?.remove(); break;
    case 'preview-visitor': previewAsVisitor(); break;
    case 'exit-preview': exitPreview(); break;
    case 'open-country': { const n = pages().findIndex((p) => p.code === el.dataset.code); S.page = Math.max(0, n); go('passport'); break; }
    case 'mz': { const z = $('#homeMap')?._zoom; if (!z) break; const k = +el.dataset.k; if (k) z.svg.transition().duration(300).call(z.z.scaleBy, k); else z.svg.transition().duration(300).call(z.z.transform, window.d3.zoomIdentity); break; }
    case 'qs-country': QS.code = el.dataset.code; QS.sel = new Set(); $('#qsCountries').innerHTML = qsCountriesHTML(); qsRefresh(); $('#qsPlacesWrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); break;
    case 'qs-place': { const n = el.dataset.name; QS.sel.has(n) ? QS.sel.delete(n) : QS.sel.add(n); el.classList.toggle('on', QS.sel.has(n)); el.innerHTML = (QS.sel.has(n) ? '✓ ' : '') + esc(n) + (el.innerHTML.includes('📍') ? ' <small>📍</small>' : ''); qsRefresh(); break; }
    case 'qs-all': { const all = (S.catalog.places[QS.code] || []).map((p) => p.name); const every = all.every((n) => QS.sel.has(n)); QS.sel = new Set(every ? [] : all); qsRefresh(); el.textContent = every ? 'Select all' : 'Clear all'; break; }
    case 'qs-go': await qsSubmit(el); break;
    case 'cc-filter': ccFilter = el.dataset.k; renderCards(); break;
    case 'ccard': openCountryCard(el.dataset.code); break;
    case 'hike-filter': hikeFilter = el.dataset.k; renderHikes(); break;
    case 'hike-do': openHikeDone(id); break;
    case 'hike-save': {
      const years = $$('#modalCard .chip.on[data-y]').map((b) => b.dataset.y);
      if (!years.length) return toast('Pick when you hiked it', true);
      await busy(el, async () => { await api('/hikes', { method: 'POST', body: { email: S.viewEmail, hike_id: id, years } }); closeModal(); await loadPassport(); toast('Summit stamped! 🥾⛰️'); render(); });
      break;
    }
    case 'hike-undo': if (!confirmBox('Remove this hike from your list?')) return;
      await busy(el, async () => { await api(`/hikes?email=${enc(S.viewEmail)}&id=${enc(id)}`, { method: 'DELETE' }); await loadPassport(); render(); }); break;
    case 'view-self': setViewEmail(S.me.email); break;
    case 'open-stamp': openStamp(id); break;
    case 'add-stamp': openStampForm({ code: el.dataset.code }); break;
    case 'edit-stamp': openStampForm({ id }); break;
    case 'yr': el.classList.toggle('on'); break;
    case 'pg-prev': goPage(S.page - 1); break;
    case 'pg-next': goPage(S.page + 1); break;
    case 'pg-go': goPage(+el.dataset.n); break;
    case 'del-stamp': {
      const s = S.stamps.find((x) => x.id === +id);
      if (!confirmBox(`Remove the ${s.city} stamp${s.photo_v ? ' and its photo' : ''}?`)) return;
      await busy(el, async () => { await api('/stamps/' + id, { method: 'DELETE' }); closeModal(); await loadPassport(); toast('Stamp removed'); render(); });
      break;
    }
    case 'del-country': {
      const code = el.dataset.code;
      if (!confirmBox(`Remove the whole ${cname(code)} page and all its stamps?`)) return;
      await busy(el, async () => { await api(`/country-page?email=${enc(S.viewEmail)}&code=${code}`, { method: 'DELETE' }); await loadPassport(); S.page = Math.max(0, S.page - 1); toast('Country page removed'); render(); });
      break;
    }
    case 'photo-del':
      if (!confirmBox('Remove this photo?')) return;
      await busy(el, async () => { await api('/photo/' + id, { method: 'DELETE' }); await loadPassport(); openStamp(id); render(); });
      break;
    case 'req-toggle': $('#reqBox').classList.toggle('hidden'); $('#reqName')?.focus(); break;
    case 'req-send': {
      const code = QS.code || $('#fCountry')?.value, name = $('#reqName').value.trim();
      if (!code || !name) return toast('Choose the country and type the place name', true);
      await busy(el, async () => {
        if (S.me.role === 'admin') {
          await api('/admin/catalog/place', { method: 'POST', body: { country_code: code, name } });
          await loadCatalog(); QS.sel.add(name); qsRefresh(); $('#reqBox').classList.add('hidden'); $('#reqName').value = ''; toast('Place added & selected ✓');
        } else {
          await api('/place-request', { method: 'POST', body: { country_code: code, name } });
          $('#reqBox').classList.add('hidden'); $('#reqName').value = ''; toast('Request sent to the admin 📨');
        }
      });
      break;
    }
    case 'edit-name': openNameForm(email); break;
    case 'change-pw': openPwForm(); break;
    case 'logout': if (el.classList.contains('logout-btn') && !confirmBox('Log out of My Travel Passport?')) return;
      await api('/logout', { method: 'POST' }).catch(() => {}); S.me = null; history.replaceState(null, '', '/'); showAuth('password'); break;
    case 'copy': try { await navigator.clipboard.writeText(el.dataset.text); toast('Copied 📋'); } catch { toast('Copy failed — select and copy manually', true); } break;
    case 'admin-view': await setViewEmail(email); go('passport'); break;
    case 'admin-pin': await busy(el, async () => showPins(await api('/admin/pins', { method: 'POST', body: { email } }), email)); renderAdminQuiet(); break;
    case 'admin-remove':
      if (!confirmBox(`Remove ${email}? They will no longer be able to log in. Their stamps are kept.`)) return;
      await busy(el, async () => { await api('/admin/users/' + enc(email), { method: 'DELETE' }); S.members = (await api('/members')).members; toast('Member removed'); renderAdmin(); });
      break;
    case 'pin-gen': {
      const who = $('#pinFor').value;
      await busy(el, async () => showPins(await api('/admin/pins', { method: 'POST', body: { count: 8, email: who || undefined } }), who || null)); renderAdminQuiet();
      break;
    }
    case 'pin-revoke': await busy(el, async () => { await api(`/admin/pins/${id}/revoke`, { method: 'POST' }); renderAdmin(); }); break;
    case 'reset-approve': {
      const r = S.admin.resets.find((x) => x.id === +id);
      await busy(el, async () => showPins(await api(`/admin/reset/${id}/approve`, { method: 'POST' }), r.email)); renderAdminQuiet();
      break;
    }
    case 'join-approve': {
      const r = S.admin.joins.find((x) => x.id === +id);
      await busy(el, async () => { const out = await api(`/admin/access/${id}/approve`, { method: 'POST' }); S.members = (await api('/members')).members; await renderAdmin(); showPins(out, r.email); });
      break;
    }
    case 'join-reject': if (!confirmBox('Reject this access request?')) return; await busy(el, async () => { await api(`/admin/access/${id}/reject`, { method: 'POST' }); renderAdmin(); }); break;
    case 'reset-reject': await busy(el, async () => { await api(`/admin/reset/${id}/reject`, { method: 'POST' }); renderAdmin(); }); break;
    case 'preq-approve': case 'preq-reject':
      await busy(el, async () => { await api(`/admin/place-requests/${id}/${a === 'preq-approve' ? 'approve' : 'reject'}`, { method: 'POST' }); await loadCatalog(); toast(a === 'preq-approve' ? 'Place added to the list' : 'Request rejected'); renderAdmin(); });
      break;
    case 'cat-del-place': {
      const code = $('#catCountry').value;
      await busy(el, async () => { await api('/admin/catalog/place/' + id, { method: 'DELETE' }); await loadCatalog(); $('#catCountry').value = code; renderCatalogPlaces(); });
      break;
    }
    case 'cat-del-country': case 'cat-restore-country': {
      const code = el.dataset.code;
      if (a === 'cat-del-country' && !confirmBox(`Remove ${cname(code)} from the country list? Existing stamps stay.`)) return;
      await busy(el, async () => { await api('/admin/catalog/country/' + code, { method: a === 'cat-del-country' ? 'DELETE' : 'PUT' }); await loadCatalog(); await renderAdmin(); $('#catCountry').value = code; renderCatalogPlaces(); });
      break;
    }
  }
});
document.addEventListener('change', (e) => { if (e.target.id === 'viewSel') setViewEmail(e.target.value); if (e.target.id === 'catCountry' && !e.target.closest('#modalCard')) renderCatalogPlaces(); });
async function renderAdminQuiet() { // refresh admin lists behind the PIN modal
  if (S.view !== 'admin') return;
  const modal = $('#modalCard').innerHTML, hidden = $('#modal').classList.contains('hidden');
  await renderAdmin(); if (!hidden) { $('#modalCard').innerHTML = modal; $('#modal').classList.remove('hidden'); }
}
$('#snowToggle').addEventListener('click', () => Snow.toggle());
$('#menuBtn').addEventListener('click', openAccount);

/* v2.1.0: put the leading emoji of each title into a gold medallion */
const EMO = /^\s*((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Regional_Indicator})*)\s*/u;
function decorateTitles(root = document) {
  root.querySelectorAll('.h-title:not([data-deco])').forEach((h) => {
    h.dataset.deco = '1';
    const t = h.firstChild; if (!t || t.nodeType !== 3) return;
    const m = t.textContent.match(EMO); if (!m) return;
    t.textContent = t.textContent.slice(m[0].length);
    const i = document.createElement('span'); i.className = 'hicon'; i.setAttribute('aria-hidden', 'true'); i.textContent = m[1];
    h.insertBefore(i, t);
  });
}
new MutationObserver(() => decorateTitles()).observe(document.getElementById('main'), { childList: true, subtree: true });

boot();
