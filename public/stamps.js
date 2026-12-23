/* my-Travel-passport · v2.0.0 · cartoon sticker stamps, country & hike stamps · Developed by MohdRiduan */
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
    crescent: 'M25 5a15 15 0 1 0 9 26 12 12 0 1 1-9-26zM30 13l1.4 3.6 3.8.2-3 2.4 1 3.7-3.2-2.1-3.2 2.1 1-3.7-3-2.4 3.8-.2z',
    acacia: 'M20 37V19M20 24l-7-6M20 22l6-5M5 15q15-11 30 0q-15 5-30 0zM2 37h36|c31,7,3',
    cedar: 'M20 3 9 15h6L6 25h8L4 34h32l-10-9h8l-9-10h6zM20 34v4M14 38h12',
    temple: 'M20 3 5 13h30zM8 13v2h24v-2M10 15v18M16 15v18M24 15v18M30 15v18M6 33h28v4H6z',
    mountains2: 'M2 34 12 18l6 8 9-15 11 23zM24 15l3 3 3-3M2 37h36|c8,8,2.5',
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
  // v2.0.0: a motif for every country (overrides the v1 COUNTRY map where both exist)
  const CM = {
    // Asia
    AF: 'mountains2', AM: 'cathedral', AZ: 'skyline', BH: 'skyline', BD: 'mosque', BT: 'temple', BN: 'mosque', KH: 'temple', CN: 'pagoda', CY: 'wave',
    GE: 'mountain', IN: 'mosque', ID: 'volcano', IR: 'mosque', IQ: 'mosque', IL: 'colosseum', JP: 'fuji', JO: 'dunes', KZ: 'mountains2', KW: 'skyline',
    KG: 'mountains2', LA: 'temple', LB: 'cedar', MY: 'twin', MV: 'palm', MN: 'mountains2', MM: 'pagoda', NP: 'mountain', KP: 'tower', OM: 'mosque',
    PK: 'mosque', PS: 'mosque', PH: 'palm', QA: 'skyline', SA: 'kaaba', SG: 'mbs', KR: 'pagoda', LK: 'palm', SY: 'colosseum', TJ: 'mountains2',
    TH: 'temple', TL: 'palm', TR: 'mosque', TM: 'dunes', AE: 'burj', UZ: 'mosque', VN: 'pagoda', YE: 'tower', HK: 'skyline', MO: 'cathedral', TW: 'skyline',
    // Africa
    DZ: 'dunes', AO: 'acacia', BJ: 'palm', BW: 'acacia', BF: 'acacia', BI: 'acacia', CV: 'wave', CM: 'acacia', CF: 'acacia', TD: 'dunes', KM: 'palm',
    CD: 'acacia', CG: 'acacia', CI: 'palm', DJ: 'dunes', EG: 'pyramid', GQ: 'palm', ER: 'dunes', SZ: 'mountain', ET: 'mountains2', GA: 'palm', GM: 'palm',
    GH: 'castle', GN: 'acacia', GW: 'palm', KE: 'acacia', LS: 'mountains2', LR: 'palm', LY: 'colosseum', MG: 'palm', MW: 'wave', ML: 'mosque', MR: 'dunes',
    MU: 'palm', MA: 'crescent', MZ: 'wave', NA: 'dunes', NE: 'dunes', NG: 'acacia', RW: 'mountains2', ST: 'palm', SN: 'mosque', SC: 'palm', SL: 'palm',
    SO: 'wave', ZA: 'mountain', SS: 'acacia', SD: 'pyramid', TZ: 'volcano', TG: 'palm', TN: 'crescent', UG: 'acacia', ZM: 'acacia', ZW: 'acacia',
    // Europe
    AL: 'castle', AD: 'mountain', AT: 'mountain', BY: 'castle', BE: 'atomium', BA: 'mosque', BG: 'cathedral', HR: 'wave', CZ: 'castle', DK: 'anchor',
    EE: 'castle', FI: 'snow', FR: 'eiffel', DE: 'castle', GR: 'colosseum', HU: 'castle', IS: 'volcano', IE: 'castle', IT: 'colosseum', LV: 'cathedral',
    LI: 'castle', LT: 'castle', LU: 'castle', MT: 'anchor', MD: 'cathedral', MC: 'anchor', ME: 'mountain', NL: 'windmill', MK: 'mountain', NO: 'snow',
    PL: 'castle', PT: 'anchor', RO: 'castle', RU: 'cathedral', SM: 'castle', RS: 'cathedral', SK: 'castle', SI: 'mountain', ES: 'cathedral', SE: 'snow',
    CH: 'mountain', UA: 'cathedral', GB: 'bigben', VA: 'cathedral',
    // North America
    AG: 'palm', BS: 'palm', BB: 'palm', BZ: 'pyramid', CA: 'mountain', CR: 'volcano', CU: 'palm', DM: 'palm', DO: 'palm', SV: 'volcano', GD: 'palm',
    GT: 'pyramid', HT: 'palm', HN: 'pyramid', JM: 'palm', MX: 'pyramid', NI: 'volcano', PA: 'anchor', KN: 'palm', LC: 'mountain', VC: 'palm', TT: 'palm',
    US: 'skyline',
    // South America
    AR: 'mountain', BO: 'mountains2', BR: 'palm', CL: 'mountain', CO: 'palm', EC: 'volcano', GY: 'palm', PY: 'palm', PE: 'mountains2', SR: 'palm',
    UY: 'wave', VE: 'mountain',
    // Oceania
    AU: 'opera', FJ: 'palm', KI: 'palm', MH: 'palm', FM: 'palm', NR: 'palm', NZ: 'mountain', PW: 'palm', PG: 'volcano', WS: 'palm', SB: 'palm', TO: 'palm',
    TV: 'palm', VU: 'volcano',
  };
  // v2.0.0: flag colours [main, second] so each country stamp looks like its country
  const FLAG = Object.fromEntries(('AF:000000,d32011 AM:d90012,0033a0 AZ:00b5e2,ef3340 BH:ce1126,ffffff BD:006a4e,f42a41 BT:ffd520,ff4e12 BN:f7e017,000000 KH:032ea1,e00025 CN:de2910,ffde00 CY:d47600,4e5b31 '
    + 'GE:ff0000,ffffff IN:ff9933,138808 ID:ce1126,ffffff IR:239f40,da0000 IQ:ce1126,007a3d IL:0038b8,ffffff JP:bc002d,ffffff JO:007a3d,ce1126 KZ:00afca,fec50c KW:007a3d,ce1126 '
    + 'KG:e8112d,ffef00 LA:ce1126,002868 LB:ed1c24,00a651 MY:010066,cc0001 MV:d21034,007e3a MN:c4272f,015197 MM:fecb00,34b233 NP:dc143c,003893 KP:024fa2,ed1c27 OM:db161b,008000 '
    + 'PK:01411c,ffffff PS:007a3d,ce1126 PH:0038a8,ce1126 QA:8d1b3d,ffffff SA:006c35,ffffff SG:ef3340,ffffff KR:cd2e3a,0047a0 LK:ffb700,8d153a SY:ce1126,007a3d TJ:cc0000,006600 '
    + 'TH:a51931,2d2a4a TL:dc241f,ffc726 TR:e30a17,ffffff TM:00843d,d22630 AE:00732f,ff0000 UZ:1eb53a,0099b5 VN:da251d,ffff00 YE:ce1126,000000 HK:de2910,ffffff MO:00785e,ffffff TW:fe0000,000095 '
    + 'DZ:006233,d21034 AO:cc092f,ffcb00 BJ:008751,fcd116 BW:6da9d2,000000 BF:ef2b2d,009e49 BI:ce1126,1eb53a CV:003893,cf2027 CM:007a5e,fcd116 CF:003082,fcd116 TD:002664,c60c30 '
    + 'KM:3a75c4,fcd116 CD:007fff,f7d618 CG:009543,fbde4a CI:f77f00,009e60 DJ:6ab2e7,12ad2b EG:ce1126,000000 GQ:3e9a00,e32118 ER:ea0437,4189dd SZ:3e5eb9,ffd900 ET:078930,fcdd09 '
    + 'GA:009e60,3a75c4 GM:ce1126,0c1c8c GH:ce1126,006b3f GN:ce1126,009460 GW:ce1126,009e49 KE:006600,bb0000 LS:00209f,009543 LR:bf0a30,002868 LY:e70013,239e46 MG:fc3d32,007e3a '
    + 'MW:ce1126,339e35 ML:14b53a,fcd116 MR:006233,d01c1f MU:ea2839,1a206d MA:c1272d,006233 MZ:007168,d21034 NA:003580,009543 NE:e05206,0db02b NG:008751,ffffff RW:20603d,fad201 '
    + 'ST:12ad2b,d21034 SN:00853f,fdef42 SC:003f87,d62828 SL:1eb53a,0072c6 SO:4189dd,ffffff ZA:007a4d,de3831 SS:078930,0f47af SD:d21034,007229 TZ:1eb53a,00a3dd TG:006a4e,d21034 '
    + 'TN:e70013,ffffff UG:fcdc04,d90000 ZM:198a00,ef7d00 ZW:006400,ffd200 '
    + 'AL:e41e20,000000 AD:10069f,fedf00 AT:ed2939,ffffff BY:c8313e,4aa657 BE:000000,fdda24 BA:002395,fecb00 BG:00966e,d62612 HR:ff0000,171796 CZ:11457e,d7141a DK:c8102e,ffffff '
    + 'EE:0072ce,000000 FI:002f6c,ffffff FR:0055a4,ef4135 DE:000000,dd0000 GR:0d5eaf,ffffff HU:ce2939,477050 IS:02529c,dc1e35 IE:169b62,ff883e IT:009246,ce2b37 LV:9e3039,ffffff '
    + 'LI:002b7f,ce1126 LT:fdb913,006a44 LU:ed2939,00a1de MT:cf142b,ffffff MD:0046ae,ffd200 MC:ce1126,ffffff ME:c40308,d3ae3b NL:ae1c28,21468b MK:d20000,ffe600 NO:ba0c2f,00205b '
    + 'PL:dc143c,ffffff PT:046a38,da291c RO:002b7f,fcd116 RU:0039a6,d52b1e SM:5eb6e4,ffffff RS:c6363c,0c4076 SK:0b4ea2,ee1c25 SI:005da4,ed1c24 ES:aa151b,f1bf00 SE:006aa7,fecc00 '
    + 'CH:da291c,ffffff UA:0057b7,ffd700 GB:012169,c8102e VA:ffe000,ffffff '
    + 'AG:ce1126,0072c6 BS:00778b,ffc72c BB:00267f,ffc726 BZ:003f87,ce1126 CA:d52b1e,ffffff CR:002b7f,ce1126 CU:002a8f,cf142b DM:006b3f,d41c30 DO:002d62,ce1126 SV:0047ab,ffffff '
    + 'GD:ce1126,007a5e GT:4997d0,ffffff HT:00209f,d21034 HN:0073cf,ffffff JM:009b3a,fed100 MX:006847,ce1126 NI:0067c6,ffffff PA:da121a,072357 KN:009e49,ce1126 LC:66ccff,fcd116 '
    + 'VC:0072c6,fcd116 TT:ce1126,000000 US:b22234,3c3b6e AR:74acdf,f6b40e BO:d52b1e,007934 BR:009c3b,ffdf00 CL:0039a6,d52b1e CO:fcd116,003893 EC:ffdd00,034ea2 GY:009e49,fcd116 '
    + 'PY:d52b1e,0038a8 PE:d91023,ffffff SR:377e3f,b40a2d UY:0038a8,ffffff VE:ffcc00,cf142b AU:012169,e4002b FJ:68bfe5,002868 KI:ce1126,003f87 MH:003893,dd7500 FM:75b2dd,ffffff '
    + 'NR:002b7f,ffc61e NZ:012169,c8102e PW:4aadd6,ffde00 PG:000000,ce1126 WS:ce1126,002b7f SB:0051ba,215b33 TO:c10000,ffffff TV:5b97b1,012169 VU:d21034,009543').split(' ').map((x) => { const [k, v] = x.split(':'); return [k, v.split(',').map((c) => '#' + c)]; }));
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const tint = (h, k = .72) => { const n = parseInt(h.slice(1), 16); const m = (v) => Math.round(v + (255 - v) * k); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(m).map((v) => v.toString(16).padStart(2, '0')).join(''); };
  function flagPalette(code) {
    let [a, b] = FLAG[code] || ['#4cc9f0', '#ffd166'];
    if (lum(a) > .92) [a, b] = [b, a];          // never a white outer band
    if (lum(b) > .92) b = '#ffd166';            // white second colour → sunny accent
    return { bg: a, inner: '#fffaf0', blob: tint(b, .55), acc: b, star: b, ink: '#1f1a2e' };
  }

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
    { bg: '#3a86ff', inner: '#f0f6ff', blob: '#ffbe0b', acc: '#ff006e', star: '#ffbe0b', ink: '#16203f' },
    { bg: '#ff006e', inner: '#fff0f6', blob: '#8ecae6', acc: '#fb5607', star: '#ffbe0b', ink: '#3a0c2a' },
    { bg: '#00b4d8', inner: '#effcff', blob: '#ffd166', acc: '#06d6a0', star: '#ef476f', ink: '#0b2d3a' },
    { bg: '#fb5607', inner: '#fff4ec', blob: '#ffe66d', acc: '#8338ec', star: '#3a86ff', ink: '#3a1a08' },
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  function motifFor(code, city, h) {
    return CITY[code + ':' + city] || CITY[city] || CM[code] || COUNTRY[code] || FALLBACK[h % FALLBACK.length];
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
    const m = opts.motif || motifFor(code, s.city, h >>> 4);
    const word = WORD[code] || WORDS[(h >>> 9) % WORDS.length];
    const yr = opts.year || '';
    const uid = 'sp' + (opts.uid || '') + s.id;
    const P = opts.palette || PAL[(opts.pal ?? (h >>> 14)) % PAL.length];
    STAR_FILL = P.star;
    // motif sits on a coloured "sun" blob for the cartoon look
    const ic = (name, x, y, size) => `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${(size * .5).toFixed(1)}" fill="url(#gs${uid})" stroke="none"/>` + icon(name, x, y, size, 2.6);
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
    // v2.3.0 extra colour: gradient band, glowing paper centre, sunny motif blob, confetti sparkles
    const f2 = fills.replace(`fill="${P.bg}"`, `fill="url(#gb${uid})"`).replace(`fill="${P.inner}"`, `fill="url(#gi${uid})"`);
    const sp = [P.acc, P.star, P.bg], spark = (x, y, r, c) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="${c}"/>`;
    const conf = shape === 'postage' ? '' : spark(22, 22, 4, sp[h % 3]) + spark(99, 24, 3.2, sp[(h >> 2) % 3]) + spark(100, 98, 3.6, sp[(h >> 4) % 3]) + spark(20, 96, 3, sp[(h >> 6) % 3]);
    const defs = `<defs><linearGradient id="gb${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.bg}"/><stop offset=".55" stop-color="${P.bg}"/><stop offset="1" stop-color="${P.acc}"/></linearGradient>
      <radialGradient id="gi${uid}" cx=".5" cy=".42" r=".65"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="${P.inner}"/><stop offset="1" stop-color="${P.blob}" stop-opacity=".55"/></radialGradient>
      <radialGradient id="gs${uid}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${P.blob}"/><stop offset="1" stop-color="${P.star}"/></radialGradient></defs>`;
    return `<svg class="st-svg cartoon" viewBox="0 0 120 120" aria-hidden="true" style="color:${P.ink}">${defs}<g stroke="none">${f2}</g><g stroke="#1f1a2e" stroke-width=".6">${conf}</g><g fill="none" stroke="currentColor">${g}</g></svg>`;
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
    return stampSVG({ id: 'C' + code, city: name, country_code: code }, { year: places + (places === 1 ? ' PLACE' : ' PLACES'), uid: 'c' + uid + code, palette: flagPalette(code), motif: CM[code] || COUNTRY[code] || 'compass' });
  }
  // v2.0.0 hike badge: round mountain patch, colour by level, snow cap above 2,500 m
  const LEVEL = { easy: ['#2a9d8f', '#e9f5db'], moderate: ['#f4a261', '#fff1e0'], hard: ['#e76f51', '#ffe8e0'], expert: ['#6a4c93', '#efe7ff'] };
  function hikeBadgeSVG(h, done) {
    const [c, bg] = LEVEL[h.level] || LEVEL.moderate, snow = h.m >= 2500, volc = h.kind === 'volcano';
    const peak = volc ? 'M14 78 L44 34 h12 L86 78Z' : 'M10 78 L38 36 L50 52 L62 28 L90 78Z';
    const cap = snow ? (volc ? '<path d="M44 34h12l6 10-6-3-6 4-6-4-6 3z" fill="#fff"/>' : '<path d="M62 28l9 15-5-2-4 4-4-4-5 2z" fill="#fff"/><path d="M38 36l6 9-4-1-3 3-3-3-3 1z" fill="#fff"/>') : '';
    const smoke = volc ? '<path d="M50 30q-4-6 1-10t0-10" fill="none" stroke="#8d99ae" stroke-width="3" stroke-linecap="round" opacity=".7"/>' : '';
    return `<svg viewBox="0 0 100 100" class="hike-svg${done ? ' done' : ''}" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill="${c}" stroke="#1f1a2e" stroke-width="3"/><circle cx="50" cy="50" r="39" fill="${bg}" stroke="#1f1a2e" stroke-width="1.5"/>
      <clipPath id="hc${h.id}"><circle cx="50" cy="50" r="38"/></clipPath><g clip-path="url(#hc${h.id})">
      <circle cx="72" cy="30" r="8" fill="#ffd166"/>${smoke}<path d="${peak}" fill="${c}" stroke="#1f1a2e" stroke-width="2.4" stroke-linejoin="round"/>${cap}
      <path d="M0 80h100v20H0z" fill="#7cb518" stroke="#1f1a2e" stroke-width="2"/><path d="M50 80l-6-10h12z" fill="#2b9348"/></g>
      ${done ? '<path d="M34 50l10 10 22-22" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 50l10 10 22-22" fill="none" stroke="#1b7f4b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
      <rect x="18" y="80" width="64" height="15" rx="7.5" fill="#fff" stroke="#1f1a2e" stroke-width="2"/><text x="50" y="91.5" text-anchor="middle" font-size="10" font-weight="800" fill="#1f1a2e" font-family="Baloo 2,Inter,sans-serif">${h.m.toLocaleString('en')} m</text></svg>`;
  }
  window.TPStamps = { stampSVG, countryStampSVG, hikeBadgeSVG, flagPalette, motifFor, themeOf, icons: Object.keys(I) };
})();
