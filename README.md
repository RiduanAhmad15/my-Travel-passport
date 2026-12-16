# ✈️ My Travel Passport ❄️

A personal travel passport app. Each country gets its own page, and each place visited shows up as an ink stamp you flip through. Every place can hold visit years, one photo and a short note.

**Developed by MohdRiduan · v1.2.0 (themed stamps edition)**
Live: https://my-travel-passport.listedin.org

## Features
- **Passport flip-book.** Page 1 is the owner page, then one page per country, each holding stamped cities. Tap a stamp to see the visit years, the note (50 words max) and the photo (one per place), or to add or replace the photo.
- **Visit years.** Pick one or more from 2000–2028, or from the ranges 1970-1980, 1980-1990, 1990-2000, 2000-2010 and 2010-2025.
- **Home data page.** Countries visited, places visited, continents covered, and countries and places visited in 2026.
- **No double counting.** Visiting the same place again counts once (the visit years are merged). Several places in one country count as one country.
- **Rewards.** A profile card plus achievement cards: 10/25/50 countries; 20/40/60/80/100/150/200/300 places; continent and 2026 bonuses.
- **Map.** Countries the passport holder has visited are highlighted in gold, with a pin on each (zoom and pan supported).
- **Snow effect** on the login page and every other page (❄ button to toggle it).
- **Themed stamps (v1.2.0).** Each stamp is drawn in ink with a landmark that fits the place (Eiffel Tower for Paris, Petronas Towers for Kuala Lumpur, windmill for the Netherlands, N Seoul Tower, Jeju volcano, Langkawi eagle and more), in one of six frame designs with a local entry word (MASUK, 입국, EINREISE, AANKOMST…). Stamps are smaller, three across.
- **Passport data page (v1.2.0).** Home page styled like a real passport data page: guilloché security pattern, signature, ink-seal stats, top countries and trips-by-year summaries, MRZ.
- **Traveller Type (v1.2.0).** Cartoon-style card on the home page. Type = how you travel (8 archetypes: Packed Suitcase, Globe Trotter, Flag Collector, Deep Diver, Comeback Kid, Year-of-Yes Adventurer, Neighbourhood Navigator, Weekend Wanderer) × what you love (8 vibes from your stamps' landmarks: Sun-Kissed, Wild-Hearted, Frosty, Time-Travelling, Neon City, Soul-Seeking, Harbour-Hopping, Curious) = 64 combinations, e.g. "Sun-Kissed Flag Collector". Includes superpower, funny habit, meters, vibe mix, a written traveller summary and a deck of all type cards.
- **Home map + logout (v1.2.0).** Visited-countries map on the home page; logout button in the header.
- **Catalog.** 197 countries (incl. Hong Kong and Macau) and 1,295 places from `places-source.txt`, loaded into D1 automatically on first run. Members pick stamps from this catalog and can request a missing place.

## Access
- **Admins:** rid.learn@gmail.com, riduan76@gmail.com. Admins have their own passports, can view and edit any member's passport, add or remove places and countries in the catalog, invite or remove members, generate Family PINs, and approve reset requests.
- **Members:** aasyifaasma@gmail.com, aisyahnurhumyra@gmail.com, zuhyra.aliya@gmail.com, sitimariamk@gmail.com, zsqyahmad@gmail.com
- **First login:** email plus an 8-digit **Family PIN** (single use, valid 14 days). The member must then set a new password and choose a display name.
- **Forgot password:** the member sends a request. An admin approves it, which generates a PIN to share by email, WhatsApp or copy.
- Passwords are stored as PBKDF2-SHA256 hashes, and PINs as SHA-256 hashes. Sessions use HttpOnly cookies. Five failed attempts lock the account for 15 minutes. Changing data requires a CSRF header, and a CSP is set.

## Stack
Cloudflare Workers (static assets + API) · Cloudflare D1 (`my-travel-passport-db`) · vanilla JS · d3 + world-atlas for the map.

```
src/index.js          Worker API
public/stamps.js      stamp designs & landmark motifs (v1.2.0)
src/catalog-data.js   bundled countries & places (first-run seed)
public/               UI (index.html, app.css, app.js)
schema.sql            D1 schema
seed.sql              optional manual seed (catalog + invited users)
wrangler.toml         Worker, D1 binding, custom domain
```

## Deploy
Import this repo in Cloudflare (Workers & Pages → Create → Import a repository). The included `wrangler.toml` sets the Worker name, the D1 binding and the custom domain `my-travel-passport.listedin.org`.
