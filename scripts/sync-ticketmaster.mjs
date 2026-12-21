// Pull upcoming shows for the artists in public/data/<city>-watchlist.json from the
// Ticketmaster Discovery API and write public/data/<city>-auto.json.
// The site merges these with the hand-picked shows in <city>.json (hand-picked wins).
//
//   TM_API_KEY=xxxx node scripts/sync-ticketmaster.mjs stl
//   node scripts/sync-ticketmaster.mjs stl --mock test/tm-sample.json   (offline test)
import { readFile, writeFile } from 'node:fs/promises';

const city = process.argv[2] || 'stl';
const mockIdx = process.argv.indexOf('--mock');
const mock = mockIdx > 0 ? JSON.parse(await readFile(process.argv[mockIdx + 1], 'utf8')) : null;
const key = process.env.TM_API_KEY;
if (!key && !mock) {
  const msg = 'TM_API_KEY is not set. Get a free Consumer Key at developer.ticketmaster.com, then add it as a repository secret named TM_API_KEY (Settings > Secrets and variables > Actions).';
  console.error(process.env.GITHUB_ACTIONS ? `::error title=Missing TM_API_KEY::${msg}` : msg);
  process.exit(1);
}

const watch = JSON.parse(await readFile(`public/data/${city}-watchlist.json`, 'utf8'));
const cityData = JSON.parse(await readFile(`public/data/${city}.json`, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const today = new Date().toISOString().slice(0, 10);

const venueKey = (name) => {
  const n = norm(name);
  for (const [k, v] of Object.entries(cityData.venues)) if (n.includes(norm(v.n)) || norm(v.n).includes(n)) return k;
  return null;
};
const fmtTime = (t) => {
  if (!t) return undefined;
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

async function search(artist) {
  if (mock) return mock[artist] || { _embedded: { events: [] } };
  const u = new URL('https://app.ticketmaster.com/discovery/v2/events.json');
  u.search = new URLSearchParams({
    apikey: key, keyword: artist, latlong: watch.latlong, radius: String(watch.radiusMiles), unit: 'miles',
    classificationName: 'music', size: '50', sort: 'date,asc',
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(u);
    if (r.status === 429) { await sleep(2000); continue; }
    if (!r.ok) throw new Error(`${artist}: HTTP ${r.status}`);
    return r.json();
  }
  throw new Error(`${artist}: rate limited`);
}

const shows = [];
const seen = new Set();
for (const artist of watch.artists) {
  let data;
  try { data = await search(artist); } catch (e) { console.warn(e.message); continue; }
  for (const ev of data?._embedded?.events || []) {
    const acts = (ev._embedded?.attractions || []).map((a) => a.name);
    if (!acts.some((a) => norm(a) === norm(artist))) continue; // keyword matches can be loose
    const date = ev.dates?.start?.localDate;
    if (!date || date < today || seen.has(ev.id)) continue;
    if (ev.dates?.status?.code === 'cancelled') continue;
    seen.add(ev.id);
    const v = ev._embedded?.venues?.[0] || {};
    const vk = venueKey(v.name || '');
    shows.push({
      id: 'tm-' + ev.id.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30),
      d: [date],
      a: artist,
      sup: acts.filter((a) => norm(a) !== norm(artist)).join(', ') || undefined,
      ...(vk ? { v: vk } : { v: '_', vn: v.name || 'Venue TBA', va: v.city?.name || '' }),
      t: fmtTime(ev.dates?.start?.localTime),
      tags: ['touring'],
      jam: 3,
      note: 'Listing from Ticketmaster.',
      tix: ev.url,
      src: ev.url,
    });
  }
  if (!mock) await sleep(250); // stay under 5 requests a second
}

shows.sort((a, b) => a.d[0].localeCompare(b.d[0]));
await writeFile(`public/data/${city}-auto.json`, JSON.stringify({ updated: today, source: 'Ticketmaster Discovery API', shows }, null, 1) + '\n');
console.log(`${city}: wrote ${shows.length} shows`);
