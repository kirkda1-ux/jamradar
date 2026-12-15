// Jam Radar API, called by src/worker.js for every /api/* request. Backed by a D1 database bound as DB.
// Visitors are anonymous: the page makes a random id, keeps it in localStorage and
// sends it as the X-Jam-Id header. ADMIN_TOKEN (a Worker secret) guards setlist posting.

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const bad = (msg, status = 400) => json({ error: msg }, status);

const ID_RE = /^[a-zA-Z0-9-]{8,64}$/;
const SLUG_RE = /^[a-z0-9-]{1,40}$/;
const clean = (s, max) =>
  String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

async function body(request, limit = 20000) {
  const text = await request.text();
  if (text.length > limit) throw new Error('too large');
  return text ? JSON.parse(text) : {};
}

export async function handleApi(request, env) {
  const db = env.DB;
  if (!db) return bad('Database not configured', 500);
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '');
  const method = request.method;
  const uid = request.headers.get('x-jam-id') || '';
  const needUid = () => {
    if (!ID_RE.test(uid)) throw Object.assign(new Error('Missing visitor id'), { status: 401 });
  };

  try {
    // ---------- band name leaderboard ----------
    if (path === 'board' && method === 'GET') {
      const city = SLUG_RE.test(url.searchParams.get('city') || '') ? url.searchParams.get('city') : 'stl';
      const { results } = await db
        .prepare(
          `SELECT n.id, n.name, n.ts, COUNT(v.uid) AS votes
           FROM names n LEFT JOIN votes v ON v.name_id = n.id
           WHERE n.city = ? AND n.hidden = 0
           GROUP BY n.id ORDER BY votes DESC, n.ts DESC LIMIT 50`
        )
        .bind(city)
        .all();
      let mine = [];
      if (ID_RE.test(uid)) {
        const r = await db.prepare('SELECT name_id FROM votes WHERE uid = ?').bind(uid).all();
        mine = r.results.map((x) => x.name_id);
      }
      return json({ names: results, mine });
    }

    if (path === 'names' && method === 'POST') {
      needUid();
      const b = await body(request);
      const name = clean(b.name, 40);
      const city = SLUG_RE.test(b.city || '') ? b.city : 'stl';
      if (name.length < 3) return bad('Name must be at least 3 characters');
      const recent = await db
        .prepare('SELECT COUNT(*) AS c FROM names WHERE by_uid = ? AND ts > ?')
        .bind(uid, Date.now() - 3600e3)
        .first();
      if (recent.c >= 10) return bad('Slow down: 10 names an hour', 429);
      const dupe = await db
        .prepare('SELECT id FROM names WHERE city = ? AND name = ? COLLATE NOCASE')
        .bind(city, name)
        .first();
      if (dupe) return bad('Already on the board', 409);
      const id = crypto.randomUUID();
      await db.batch([
        db.prepare('INSERT INTO names (id, name, city, ts, by_uid) VALUES (?, ?, ?, ?, ?)').bind(id, name, city, Date.now(), uid),
        db.prepare('INSERT OR IGNORE INTO votes (uid, name_id) VALUES (?, ?)').bind(uid, id),
      ]);
      return json({ id });
    }

    if (path === 'votes' && method === 'POST') {
      needUid();
      const b = await body(request);
      if (!ID_RE.test(b.nameId || '')) return bad('Bad name id');
      if (b.on) await db.prepare('INSERT OR IGNORE INTO votes (uid, name_id) VALUES (?, ?)').bind(uid, b.nameId).run();
      else await db.prepare('DELETE FROM votes WHERE uid = ? AND name_id = ?').bind(uid, b.nameId).run();
      return json({ ok: true });
    }

    // ---------- personal state (follows, going, trivia streak, picks) ----------
    if (path === 'state') {
      needUid();
      if (method === 'GET') {
        const r = await db.prepare('SELECT json FROM state WHERE uid = ?').bind(uid).first();
        return json(r ? JSON.parse(r.json) : null);
      }
      if (method === 'PUT') {
        const b = await body(request, 50000);
        await db
          .prepare('INSERT INTO state (uid, json, ts) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET json = excluded.json, ts = excluded.ts')
          .bind(uid, JSON.stringify(b), Date.now())
          .run();
        return json({ ok: true });
      }
    }

    // ---------- setlist predictions ----------
    if (path === 'preds' && method === 'GET') {
      const show = url.searchParams.get('show') || '';
      if (!SLUG_RE.test(show)) return bad('Bad show');
      const { results } = await db
        .prepare('SELECT opener, COUNT(*) AS c FROM preds WHERE show = ? GROUP BY opener ORDER BY c DESC LIMIT 5')
        .bind(show)
        .all();
      const total = await db.prepare('SELECT COUNT(*) AS c FROM preds WHERE show = ?').bind(show).first();
      return json({ top: results, total: total.c });
    }
    if (path === 'preds' && method === 'PUT') {
      needUid();
      const b = await body(request);
      if (!SLUG_RE.test(b.show || '')) return bad('Bad show');
      const p = {
        open: clean(b.picks?.open, 80),
        close: clean(b.picks?.close, 80),
        enc: clean(b.picks?.enc, 80),
        also: (Array.isArray(b.picks?.also) ? b.picks.also : []).slice(0, 5).map((x) => clean(x, 80)),
      };
      if (!p.open || !p.close || !p.enc) return bad('Pick an opener, closer and encore');
      const locked = await db.prepare('SELECT 1 FROM setlists WHERE show = ?').bind(b.show).first();
      if (locked) return bad('The setlist is already posted for this show', 409);
      await db
        .prepare('INSERT INTO preds (uid, show, json, opener, ts) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid, show) DO UPDATE SET json = excluded.json, opener = excluded.opener, ts = excluded.ts')
        .bind(uid, b.show, JSON.stringify(p), p.open, Date.now())
        .run();
      return json({ ok: true });
    }

    // ---------- official setlists ----------
    if (path === 'setlists' && method === 'GET') {
      const { results } = await db.prepare('SELECT show, json FROM setlists').all();
      return json(Object.fromEntries(results.map((r) => [r.show, JSON.parse(r.json)])));
    }
    if (path.startsWith('setlists/') && method === 'PUT') {
      const auth = request.headers.get('authorization') || '';
      if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return bad('Not allowed', 403);
      const show = path.slice(9);
      if (!SLUG_RE.test(show)) return bad('Bad show');
      const b = await body(request);
      const all = (Array.isArray(b.all) ? b.all : []).slice(0, 60).map((x) => clean(x, 80)).filter(Boolean);
      const rec = { open: clean(b.open, 80), close: clean(b.close, 80), enc: clean(b.enc, 80), all };
      if (!rec.open || !rec.enc || all.length < 2) return bad('Incomplete setlist');
      await db
        .prepare('INSERT INTO setlists (show, json) VALUES (?, ?) ON CONFLICT(show) DO UPDATE SET json = excluded.json')
        .bind(show, JSON.stringify(rec))
        .run();
      return json({ ok: true });
    }
    if (path === 'admin/check' && method === 'GET') {
      const auth = request.headers.get('authorization') || '';
      return json({ ok: !!env.ADMIN_TOKEN && auth === `Bearer ${env.ADMIN_TOKEN}` });
    }

    // ---------- "which city next?" votes ----------
    if (path === 'cityvote' && method === 'POST') {
      needUid();
      const b = await body(request);
      if (!SLUG_RE.test(b.city || '')) return bad('Bad city');
      await db
        .prepare('INSERT INTO cityvotes (uid, city) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET city = excluded.city')
        .bind(uid, b.city)
        .run();
      return json({ ok: true });
    }

    return bad('Not found', 404);
  } catch (e) {
    return bad(e.status ? e.message : 'Something went wrong', e.status || (e instanceof SyntaxError ? 400 : 500));
  }
}
