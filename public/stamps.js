/* my-Travel-passport · v1.3.0 · cartoon sticker stamps · Developed by MohdRiduan */
/* Each stamp is drawn as SVG: a frame shape + a landmark motif that matches the place. */
(function () {
  // ---- Landmark motifs (40×40 line art, ink = currentColor) ----
  const I = {
    eiffel: 'M20 3v4M17 7h6M17 7 13 37M23 7l4 30M15 20h10M14 27h12M10 37h20M16 37q4-8 8 0',
    bigben: 'M15 37V13h10v24M15 13l5-8 5 8M20 5V2M15 23h10M11 37h18M20 17v-1.6M20 17l1.4 1|c20,17,3.2',
    windmill: 'M15.5 37 18 19h4l2.5 18zM20 16 9 5M20 16 31 5M20 16 9 27M20 16l11 11M9 5l3.5-1.5 1.5 3.5M31 5l1.5 3.5-3.5 1.5M9 27l-1.5-3.5 3.5-1.5M31 27l-3.5 1.5-1.5-3.5M19 37v-5h2v5M7 37h26|c20,16,1.6',
    twin: 'M10 37V14l3-4 3 4v23M24 37V14l3-4 3 4v23M13 10V3M27 10V3M16 22h8M10 20h6M24 20h6M10 28h6M24 28h6M6 37h28',
    mbs: 'M8 37V15l4 .8V37M18 37V15l4 .8V37M28 37V15l4 .8V37M4 11q16-4 32 0v3H4zM3 37h34M33 12.5 37 10',
    pagoda: 'M20 2v5M12 11q8-5 16 0M14 11v4h12v-4M9 19q11-6 22 0M12 19v5h16v-5M6 28q14-7 28 0M10 28v9h20v-9M18 37v-5h4v5M4 37h32',
    torii: 'M5 9q15-5 30 0M5 9l-1-2M35 9l1-2M9 14h22M12 9v28M28 9v28M20 9v5M9 37h6M25 37h6',
    fuji: 'M3 34 16 12h8l13 22zM16 12l3 5 2-3 2 3 1-5M2 37h36|c31,7,3',
    mosque: 'M10 24q0-12 10-15 10 3 10 15zM20 9V4M18.5 5.5q1.5 2 3 0M8 24h24v13H8zM4 37V15M36 37V15M3 15h2M35 15h2M4 15l0-4M36 15v-4M17 37v-6a3 3 0 0 1 6 0v6M2 37h36',
    kaaba: 'M9 14 20 9l11 5v18l-11 5-11-5zM9 14l11 5 11-5M20 19v18M9 18.5l11 5 11-5M14 30.5v-4.5',
    eagle: 'M3 15q8-7 14-1l3 4 3-4q6-6 14 1-8-1-13 5l-4 7-4-7q-5-6-13-5zM20 18v-4M17 32h6M18 32v4h4v-4M3 37q4-2 8 0t8 0 8 0 8 0',
    palm: 'M18 35q1-12 4-21M22 14q-7-4-13 0M22 14q-2-7-8-9M22 14q6-6 11-3M22 14q8 1 10 7M22 14q-4 3-6 8M6 35q14-6 28 0M2 38q4-2 8 0t8 0 8 0 8 0|c8,7,3',
    ntower: 'M20 1v8M15.5 11h9l-1.5 5h-6zM18 16l-1 15h6l-1-15M3 37q8-9 17-5 9-4 17 5',
    book: 'M20 12q-7-4-15-2v22q8-2 15 2 7-4 15-2V10q-8-2-15 2zM20 12v22M9 15q4-1 8 1M9 20q4-1 8 1M9 25q4-1 8 1M23 16q4-2 8-1M23 21q4-2 8-1M23 26q4-2 8-1',
    volcano: 'M2 33 13 19q7-3 14 0l11 14zM13 19q7 3 14 0M7 33l4-5 3 2M33 33l-4-5-3 2M2 37q4-2 8 0t8 0 8 0 8 0|c17,12,2.6|c22,9,3.2|c27,5,2.2',
    wave: 'M3 27q5-9 11-3-4 6 2 6 6-8 12-4t9-2M3 33q4-3 8 0t8 0 8 0 8 0M3 38q4-3 8 0t8 0 8 0 8 0|c30,9,3.5',
    castle: 'M8 37V18M14 37V18M8 18l3-7 3 7M26 37V18M32 37V18M26 18l3-7 3 7M14 24h12v13M17 24v-8h6v8M17 16l3-7 3 7M20 9V6M18 37v-5a2 2 0 0 1 4 0v5M5 37h30',
    gate: 'M5 15h30M7 15v-4h26v4M15 11l5-5 5 5M8 15v20M13 15v20M18 15v20M22 15v20M27 15v20M32 15v20M4 35h32M4 38h32',
    cathedral: 'M9 37V14l3-12 3 12v23M25 37V14l3-12 3 12v23M15 37V22l5-5 5 5v15M18 37v-6a2 2 0 0 1 4 0v6M5 37h30M9 22h6M25 22h6',
    colosseum: 'M4 34V16q16-7 32 0v18zM4 22q16-6 32 0M4 28h32M10 15v19M16 13v21M22 13v21M28 14v20M3 37h34',
    pyramid: 'M3 35 16 12l13 23M16 12l6 23M22 35l7-11 8 11M2 35h36|c31,8,3',
    burj: 'M20 1v36M17 37V18l3-10 3 10v19M14 37V27h12v10M11 37v-5h18v5M4 37h32',
    atomium: 'M20 6 11 14M20 6l9 8M11 14l9 8 9-8M20 22v14M14 37l6-5 6 5|c20,6,2.8|c11,14,2.8|c29,14,2.8|c20,22,2.8',
    canal: 'M3 34V18l4-5 4 5v16M11 34V14l4-5 4 5v20M19 34V18l4-5 4 5v16M27 34V15l4-5 4 5v19M6 22h2M14 19h2M22 22h2M30 20h2M6 28h2M14 26h2M22 28h2M30 27h2M2 34h36M2 38q4-2.5 8 0t8 0 8 0 8 0',
    skyline: 'M3 37V22h6v15M9 37V12h7v25M16 37V18h5v19M21 37V8h7v29M28 37V20h4v17M32 37V26h5v11M24.5 8V3M12 17h3M12 22h3M24 13h3M24 18h3M2 37h36',
    opera: 'M6 32q4-16 12-20-4 10-2 20M14 32q5-14 13-18-4 10-2 18M23 32q5-10 11-12-3 6-1 12M3 32h34M3 37q4-2.5 8 0t8 0 8 0 8 0',
    mountain: 'M2 34 13 14l7 10 7-12 11 22zM10 19l3 2 2-2M24 17l3 2 3-2M2 37h36',
    dunes: 'M2 33q10-10 20-1 8-7 16-1M2 37h36M10 24q1-5 4-2 2-4 5 0l3-3 2 1-2 3v4M12 23v5M14 23v5M19 23v5M21 23v5|c30,8,3.5',
    anchor: 'M20 9v26M13 15h14M8 26q2 9 12 9t12-9M8 26l-2 3M8 26l3 2M32 26l2 3M32 26l-3 2|c20,6,3',
    snow: 'M20 3v34M5.3 11.5l29.4 17M5.3 28.5l29.4-17M16 5l4 4 4-4M16 35l4-4 4 4M5 16l5-1-1-5M35 24l-5 1 1 5M5 24l5 1-1 5M35 16l-5-1 1-5',
    tower: 'M16 37V14h8v23M16 14l4-10 4 10M20 4V1M18 19h4v4h-4zM12 37h16M10 37V27h6M30 37V27h-6',
    plane: 'M20 3q2 0 2 5v8l14 8v3l-14-5v9l4 3v2l-6-1.5-6 1.5v-2l4-3v-9L4 27v-3l14-8V8q0-5 2-5z',
    compass: 'M20 7l3 13-3 13-3-13zM7 20l13-3 13 3-13 3z|c20,20,15',
  };

  // Places with a well-known landmark (key = "CC:City" or "City")
  const CITY = {
    'Paris': 'eiffel', 'London': 'bigben', 'Kuala Lumpur': 'twin', 'SG:Singapore': 'mbs', 'Mecca': 'kaaba', 'Medina': 'mosque',
    'Istanbul': 'mosque', 'Dubai': 'burj', 'Abu Dhabi': 'mosque', 'Seoul': 'ntower', 'Busan': 'wave', 'Incheon': 'anchor',
    'Paju': 'book', 'Jeju': 'volcano', 'Langkawi': 'eagle', 'Kyoto': 'torii', 'Tokyo': 'fuji', 'Osaka': 'pagoda', 'Sapporo': 'snow',
    'Hiroshima': 'torii', 'Berlin': 'gate', 'Cologne': 'cathedral', 'Munich': 'castle', 'Frankfurt': 'skyline', 'Hamburg': 'anchor',
    'Düsseldorf': 'tower', 'Amsterdam': 'canal', 'Rotterdam': 'skyline', 'Groningen': 'tower', 'Utrecht': 'tower', 'The Hague': 'castle',
    'Eindhoven': 'windmill', 'Brussels': 'atomium', 'Bruges': 'canal', 'Antwerp': 'cathedral', 'Ghent': 'castle', 'Liège': 'tower',
    'Rome': 'colosseum', 'Venice': 'canal', 'Milan': 'cathedral', 'Florence': 'cathedral', 'Athens': 'colosseum', 'Cairo': 'pyramid',
    'Giza': 'pyramid', 'Luxor': 'pyramid', 'Sydney': 'opera', 'New York City': 'skyline', 'Malacca City': 'anchor',
    'George Town': 'palm', 'Kota Kinabalu': 'mountain', 'Kuching': 'palm', 'Johor Bahru': 'skyline', 'Bangkok': 'pagoda',
    'Phuket': 'palm', 'Pattaya': 'palm', 'Denpasar': 'palm', 'Jakarta': 'skyline', 'Doha': 'skyline', 'Riyadh': 'skyline',
    'Jeddah': 'anchor', 'Jerusalem': 'mosque', 'Zurich': 'mountain', 'Geneva': 'mountain', 'Lucerne': 'mountain', 'Bern': 'tower',
    'Salzburg': 'castle', 'Innsbruck': 'mountain', 'Vienna': 'castle', 'Prague': 'castle', 'Edinburgh': 'castle',
    'Reykjavík': 'snow', 'Helsinki': 'snow', 'Oslo': 'snow', 'Stockholm': 'anchor', 'Copenhagen': 'anchor', 'Beijing': 'pagoda',
    'Shanghai': 'skyline', 'Hanoi': 'pagoda', 'Ho Chi Minh City': 'skyline', 'Siem Reap': 'pagoda', 'Marrakesh': 'mosque',
    'Barcelona': 'cathedral', 'Lisbon': 'anchor', 'Male': 'palm', 'Malé': 'palm', 'Bandar Seri Begawan': 'mosque',
    'Kathmandu': 'pagoda', 'Pokhara': 'mountain', 'Auckland': 'skyline', 'Queenstown': 'mountain', 'Vancouver': 'mountain',
    // v1.2.0b list
    'Toledo': 'castle', 'Segovia': 'colosseum', 'Ávila': 'castle', 'El Escorial': 'cathedral', 'ES:Córdoba': 'mosque',
    'Fremantle': 'anchor', 'Mandurah': 'wave', 'Busselton': 'anchor', 'Rottnest Island': 'palm', 'Broome': 'palm', 'Esperance': 'wave',
    'Kalbarri': 'wave', 'Port Douglas': 'palm', 'Noosa': 'wave', 'Airlie Beach': 'palm', 'Agnes Water & 1770': 'wave', 'Mission Beach': 'palm',
    'Tamborine Mountain': 'mountain', 'Byron Bay': 'wave', 'Yamba': 'wave', 'Kiama': 'wave', 'Thredbo': 'snow', 'Torquay': 'wave', 'Lorne': 'wave',
    'Port Fairy': 'anchor', 'Echuca': 'anchor', 'Bicheno': 'wave', 'St Helens': 'wave', 'Stanley': 'mountain', 'Port Arthur': 'castle',
    'Port Lincoln': 'anchor', 'Robe': 'wave', 'Yulara': 'dunes', 'Alice Springs': 'dunes', 'Katherine': 'mountain', 'Darwin': 'palm',
    'Perth': 'skyline', 'Chester': 'castle', 'GB:York': 'cathedral', 'Blackpool': 'tower', 'Conwy': 'castle', 'Llandudno': 'wave',
    'Southport': 'anchor', 'Windermere': 'mountain', 'Liverpool': 'anchor', 'Manchester': 'skyline', 'Hong Kong': 'skyline', 'Macau': 'cathedral',
    'Lantau Island': 'mountain', 'Tai O': 'anchor', 'Cheung Chau': 'palm', 'Lamma Island': 'palm', 'Sai Kung': 'anchor', 'Shenzhen': 'skyline',
    'Panama City': 'skyline', 'Taboga Island': 'palm', 'El Valle de Antón': 'volcano', 'Portobelo': 'castle', 'Colón': 'anchor', 'Gamboa': 'palm',
    'San Blas Islands': 'palm', 'Boquete': 'mountain', 'Austin': 'skyline', 'Houston': 'skyline', 'Galveston': 'wave', 'New Braunfels': 'wave',
    'San Antonio': 'tower', 'Fredericksburg': 'windmill',
    'Toronto': 'skyline', 'Chicago': 'skyline', 'Los Angeles': 'palm', 'Washington D.C.': 'gate',
  };
  // Country default motif
  const COUNTRY = {
    JP: 'fuji', CN: 'pagoda', KR: 'pagoda', VN: 'pagoda', TH: 'pagoda', KH: 'pagoda', LA: 'pagoda', MM: 'pagoda', NP: 'mountain', BT: 'mountain',
    HK: 'skyline', MO: 'cathedral', PA: 'palm', MY: 'palm', ID: 'palm', PH: 'palm', MV: 'palm', LK: 'palm', FJ: 'palm', SG: 'mbs', BN: 'mosque',
    SA: 'mosque', AE: 'burj', QA: 'skyline', KW: 'skyline', BH: 'skyline', OM: 'mosque', JO: 'dunes', IR: 'mosque', IQ: 'mosque', TR: 'mosque',
    PK: 'mosque', UZ: 'mosque', EG: 'pyramid', MA: 'mosque', TN: 'mosque', DZ: 'dunes', LY: 'dunes', SD: 'dunes',
    NL: 'windmill', BE: 'canal', DE: 'castle', FR: 'eiffel', GB: 'castle', IE: 'castle', IT: 'colosseum', GR: 'colosseum', ES: 'cathedral', PT: 'anchor',
    CH: 'mountain', AT: 'mountain', CZ: 'castle', IS: 'snow', FI: 'snow', NO: 'snow', SE: 'snow', DK: 'anchor', RU: 'cathedral',
    AU: 'opera', NZ: 'mountain', US: 'skyline', CA: 'mountain', MX: 'pyramid', PE: 'mountain', CL: 'mountain', BR: 'palm',
  };
  const FALLBACK = ['plane', 'compass', 'skyline', 'wave', 'mountain', 'tower'];

  // Entry word by country – a little local flavour
  const WORD = {
    MY: 'MASUK', ID: 'MASUK', BN: 'MASUK', KR: '입국 · ENTRY', JP: '入国 · ENTRY', CN: '入境 · ENTRY', TH: 'ขาเข้า · ENTRY',
    DE: 'EINREISE', AT: 'EINREISE', CH: 'EINREISE', NL: 'AANKOMST', BE: 'ENTRÉE', FR: 'ENTRÉE', LU: 'ENTRÉE', IT: 'INGRESSO',
    ES: 'ENTRADA', PT: 'ENTRADA', BR: 'ENTRADA', MX: 'ENTRADA', TR: 'GİRİŞ', SA: 'ARRIVAL · وصول', AE: 'ARRIVAL · وصول',
    QA: 'ARRIVAL · وصول', EG: 'ARRIVAL · وصول', VN: 'NHẬP CẢNH', HK: '入境 · ARRIVAL', MO: '入境 · ENTRADA', PH: 'ARRIVAL', SG: 'ARRIVED',
  };
  const WORDS = ['ARRIVED', 'ADMITTED', 'ENTRY', 'VISITED', 'IMMIGRATION'];
  const SHAPES = ['circle', 'postage', 'oval', 'octagon', 'ribbon', 'arch'];
  // v1.3.0 cartoon palettes: bg = outer band, inner = card colour, blob = motif sun, acc = ribbon/stars, ink = outlines & text
  const PAL = [
    { bg: '#ff6b6b', inner: '#fff4e0', blob: '#ffd166', acc: '#ff6b6b', star: '#ffd166', ink: '#2b2140' },
    { bg: '#4cc9f0', inner: '#f1fbff', blob: '#ffd166', acc: '#4361ee', star: '#ffd166', ink: '#1d2a5b' },
    { bg: '#06d6a0', inner: '#f0fff8', blob: '#ffe66d', acc: '#118ab2', star: '#ffe66d', ink: '#123a33' },
    { bg: '#ffd166', inner: '#fffbea', blob: '#ff9f68', acc: '#ef476f', star: '#ef476f', ink: '#3d2a12' },
    { bg: '#b388eb', inner: '#f8f3ff', blob: '#ffd6e8', acc: '#7b2cbf', star: '#ffd166', ink: '#2e1a47' },
    { bg: '#ff9f1c', inner: '#fff6ea', blob: '#ffe66d', acc: '#2ec4b6', star: '#2ec4b6', ink: '#3a2310' },
    { bg: '#f72585', inner: '#fff0f7', blob: '#ffd166', acc: '#7209b7', star: '#4cc9f0', ink: '#3a0c2a' },
    { bg: '#90be6d', inner: '#f5fbef', blob: '#f9c74f', acc: '#277da1', star: '#f9c74f', ink: '#1f3a1a' },
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  function motifFor(code, city, h) {
    return CITY[code + ':' + city] || CITY[city] || COUNTRY[code] || FALLBACK[h % FALLBACK.length];
  }
  // Draw one motif at x,y with size px
  function icon(name, x, y, size, sw = 2.2) {
    const k = size / 40, parts = (I[name] || I.plane).split('|');
    let out = `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="currentColor" stroke-width="${(sw / k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round">`;
    for (const p of parts) {
      if (p.startsWith('c')) { const [cx, cy, r] = p.slice(1).split(',').map(Number); out += `<circle cx="${cx}" cy="${cy}" r="${r}"/>`; }
      else out += `<path d="${p}"/>`;
    }
    return out + '</g>';
  }
  // Font size so text fits a width (mono ≈ 0.62em per Latin char, ≈1em for Korean/Japanese/Thai etc.)
  const ems = (t) => [...t].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x24f ? 1 : 0.62), 0) || 1;
  const fit = (txt, width, max) => Math.max(4.6, Math.min(max, width / ems(txt))).toFixed(1);
  let STAR_FILL = 'currentColor';
  const star = (x, y, r = 3) => `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} .3-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z" fill="${STAR_FILL}" stroke="currentColor" stroke-width=".8"/>`;

  function stampSVG(s, opts = {}) {
    const h = hash(s.id + s.city);
    const code = s.country_code, city = String(s.city || '').toUpperCase();
    const shape = SHAPES[h % SHAPES.length];
    const m = motifFor(code, s.city, h >>> 4);
    const word = WORD[code] || WORDS[(h >>> 9) % WORDS.length];
    const yr = opts.year || '';
    const uid = 'sp' + (opts.uid || '') + s.id;
    const P = PAL[(opts.pal ?? (h >>> 14)) % PAL.length];
    STAR_FILL = P.star;
    // motif sits on a coloured "sun" blob for the cartoon look
    const ic = (name, x, y, size) => `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${(size * .5).toFixed(1)}" fill="${P.blob}" stroke="none"/>` + icon(name, x, y, size, 2.6);
    let g = '', fills = '';
    if (shape === 'circle') {
      const fs = fit(city, 108, 12);
      fills = `<circle cx="60" cy="60" r="56" fill="${P.bg}"/><circle cx="60" cy="60" r="49.5" fill="${P.inner}"/>`;
      g = `<circle cx="60" cy="60" r="56" stroke-width="3"/><circle cx="60" cy="60" r="49.5" stroke-width="1.3"/>
        <path id="${uid}t" d="M19 60a41 41 0 0 1 82 0" fill="none" stroke="none"/><path id="${uid}b" d="M13 60a47 47 0 0 0 94 0" fill="none" stroke="none"/>
        <text font-size="${fs}" class="st-b"><textPath href="#${uid}t" startOffset="50%" text-anchor="middle">${esc(city)}</textPath></text>
        <text font-size="${fit(code + ' · ' + word, 84, 7.4)}" class="st-s"><textPath href="#${uid}b" startOffset="50%" text-anchor="middle">${esc(code + ' · ' + word)}</textPath></text>
        ${star(12.5, 60, 3)}${star(107.5, 60, 3)}${ic(m, 41, 36, 38)}
        <text x="60" y="88" font-size="9" text-anchor="middle" class="st-b">${esc(yr)}</text>`;
    } else if (shape === 'postage') {
      const fs = fit(city, 80, 12.5);
      fills = `<rect x="9" y="5" width="102" height="110" rx="3" fill="${P.bg}"/><rect x="16" y="12" width="88" height="96" rx="2" fill="${P.inner}"/>`;
      g = `<rect x="9" y="5" width="102" height="110" rx="3" stroke-width="4.2" stroke-dasharray=".1 6.6" stroke-linecap="round"/>
        <rect x="16" y="12" width="88" height="96" rx="2" stroke-width="2.2"/>
        <text x="21" y="24" font-size="${fit(word, 56, 7)}" class="st-s">${esc(word)}</text><text x="99" y="24" font-size="7.6" text-anchor="end" class="st-b">${esc(code)}</text>
        ${ic(m, 41, 29, 38)}
        <text x="60" y="84" font-size="${fs}" text-anchor="middle" class="st-b">${esc(city)}</text>
        <path d="M24 90h72" stroke-width="1.2"/><text x="60" y="101" font-size="8.6" text-anchor="middle" class="st-b">${esc(yr)}</text>`;
    } else if (shape === 'oval') {
      const fs = fit(city, 74, 12.5);
      fills = `<ellipse cx="60" cy="60" rx="57" ry="43" fill="${P.bg}"/><ellipse cx="60" cy="60" rx="51" ry="37.5" fill="${P.inner}"/>`;
      g = `<ellipse cx="60" cy="60" rx="57" ry="43" stroke-width="3"/><ellipse cx="60" cy="60" rx="51" ry="37.5" stroke-width="1.2"/>
        ${ic(m, 46, 23, 28)}
        <text x="60" y="66" font-size="${fs}" text-anchor="middle" class="st-b">${esc(city)}</text>
        <path d="M30 71h60" stroke-width="1"/>
        <text x="60" y="80" font-size="${fit(code + ' · ' + word, 66, 7.4)}" text-anchor="middle" class="st-s">${esc(code + ' · ' + word)}</text>
        ${star(16, 60, 2.6)}${star(104, 60, 2.6)}
        <text x="60" y="91" font-size="7.8" text-anchor="middle" class="st-b">${esc(yr)}</text>`;
    } else if (shape === 'octagon') {
      const fs = fit(city, 86, 12.5);
      fills = `<path d="M37 4h46l33 33v46l-33 33H37L4 83V37z" fill="${P.bg}"/><path d="M39.5 10h41L110 39.5v41L80.5 110h-41L10 80.5v-41z" fill="${P.inner}"/>`;
      g = `<path d="M37 4h46l33 33v46l-33 33H37L4 83V37z" stroke-width="3"/><path d="M39.5 10h41L110 39.5v41L80.5 110h-41L10 80.5v-41z" stroke-width="1.2"/>
        <text x="60" y="26" font-size="${fit(word, 60, 7)}" text-anchor="middle" class="st-s">${esc(word)}</text>
        ${ic(m, 43, 31, 34)}
        <text x="60" y="84" font-size="${fs}" text-anchor="middle" class="st-b">${esc(city)}</text>
        <text x="60" y="98" font-size="8.4" text-anchor="middle" class="st-b">${esc(code)} · ${esc(yr)}</text>`;
    } else if (shape === 'ribbon') {
      const fs = fit(city, 88, 11.5);
      fills = `<circle cx="60" cy="60" r="55" fill="${P.bg}"/><circle cx="60" cy="60" r="48" fill="${P.inner}"/>`;
      g = `<circle cx="60" cy="60" r="55" stroke-width="2.4" stroke-dasharray="3 2.4"/><circle cx="60" cy="60" r="48" stroke-width="2"/>
        ${ic(m, 44, 16, 32)}
        <path d="M2 56h14l-4 8 4 8H2l5-8zM118 56h-14l4 8-4 8h14l-5-8z" fill="${P.acc}" stroke="currentColor" stroke-width="1.2"/>
        <rect x="12" y="53" width="96" height="22" rx="2" fill="${P.acc}" stroke="currentColor" stroke-width="1.6"/>
        <text x="60" y="${(64 + fs * .36).toFixed(1)}" font-size="${fs}" text-anchor="middle" class="st-b st-rev">${esc(city)}</text>
        <text x="60" y="89" font-size="8.4" text-anchor="middle" class="st-b">${esc(yr)}</text>
        <text x="60" y="100" font-size="6.6" text-anchor="middle" class="st-s">${esc(code)}</text>`;
    } else { // arch
      const fs = fit(city, 82, 12);
      fills = `<path d="M10 114V50a50 50 0 0 1 100 0v64z" fill="${P.bg}"/><path d="M16 108V51a44 44 0 0 1 88 0v57z" fill="${P.inner}"/>`;
      g = `<path d="M10 114V50a50 50 0 0 1 100 0v64z" stroke-width="3"/><path d="M16 108V51a44 44 0 0 1 88 0v57z" stroke-width="1.2"/>
        ${ic(m, 42, 16, 36)}
        <path d="M22 60h76" stroke-width="1"/>
        <text x="60" y="77" font-size="${fs}" text-anchor="middle" class="st-b">${esc(city)}</text>
        <text x="60" y="90" font-size="${fit(word, 72, 7)}" text-anchor="middle" class="st-s">${esc(word)}</text>
        <text x="60" y="102" font-size="8.4" text-anchor="middle" class="st-b">${esc(code)} · ${esc(yr)}</text>`;
    }
    return `<svg class="st-svg cartoon" viewBox="0 0 120 120" aria-hidden="true" style="color:${P.ink}"><g stroke="none">${fills}</g><g fill="none" stroke="currentColor">${g}</g></svg>`;
  }

  // Shared ink texture filters (3 variants so stamps don't look identical)
  function installDefs() {
    if (document.getElementById('stampDefs')) return;
    const f = (i, seed) => `<filter id="inkf${i}" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="${seed + 7}" result="n2"/>
      <feColorMatrix in="n2" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 0 0 0 2.15" result="m"/>
      <feComposite in="d" in2="m" operator="in"/></filter>`;
    document.body.insertAdjacentHTML('afterbegin', `<svg id="stampDefs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${f(0, 3)}${f(1, 11)}${f(2, 23)}</defs></svg>`);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installDefs); else installDefs();

  // Theme of a place for traveller-type vibes (null when there is no known landmark/country theme)
  const themeOf = (code, city) => CITY[code + ':' + city] || CITY[city] || COUNTRY[code] || null;
  // v1.3.0: one big cartoon stamp per country (home page)
  function countryStampSVG(code, name, places, uid = '') {
    return stampSVG({ id: 'C' + code, city: name, country_code: code }, { year: places + (places === 1 ? ' PLACE' : ' PLACES'), uid: 'c' + uid + code });
  }
  window.TPStamps = { stampSVG, countryStampSVG, motifFor, themeOf, icons: Object.keys(I) };
})();
