# Jam Radar

Jam band shows, tour tracking, daily trivia, band-name votes and setlist predictions, city by city.
Starts with St. Louis at `/stl`.

**Launching it?** Read [LAUNCH.md](LAUNCH.md).

## How it's built

- `public/`: the whole site, plain HTML, CSS and JavaScript with no build step.
  - `index.html`: the app. Views are hash routes: `#radar`, `#tours`, `#names`, `#trivia`, `#setlist`.
  - `data/cities.json`: the city list. Set `live: true` to switch a city on.
  - `data/<city>.json`: hand-picked shows, venues, local scene, featured band and setlist games.
  - `data/<city>-auto.json`: shows pulled from Ticketmaster by the weekly job. Hand-picked shows win on duplicates.
  - `data/<city>-watchlist.json`: the artists the weekly job searches for.
  - `data/trivia.json`: the daily question bank. One question per day, rotating.
- `src/worker.js`: the Cloudflare Worker. It serves `public/`, sends `/api/*` to `src/api.js`, and maps city addresses like `/stl` to the app.
- `src/api.js`: the API, backed by the D1 database (`DB` binding).
- `schema.sql`: the database tables plus starter band names.
- `scripts/sync-ticketmaster.mjs` and `.github/workflows/sync-shows.yml`: the weekly show sync.

Visitors are anonymous. The browser makes a random id, keeps it in localStorage and sends it as `X-Jam-Id`.
Votes, streaks, follows and predictions are saved against that id.

## Accessibility

The site aims for WCAG 2.1 AA. When you change `index.html`:

- Wrap anything that redraws a list in `keepFocus()`, so keyboard users keep their place.
- Use `say()` to announce changes a screen reader would miss. `toast()` already does this.
- Give repeated buttons a hidden suffix with the band name: `<span class="vh"> for El Monstero</span>`.
- Outline controls with `--edge`, not `--line`, which is too faint for anything but decoration.
- Never use color alone to carry meaning. Add a shape, a word or a mark.

## Adding a city

1. Copy `public/data/stl.json` to `public/data/kc.json` and fill in venues, shows and scene.
2. Copy the watchlist to `kc-watchlist.json` and set `latlong`.
3. Set `"live": true` for `kc` in `cities.json`. Any 2 to 4 letter address like `/kc` already loads the app.
4. Add `node scripts/sync-ticketmaster.mjs kc` to the workflow.

## Local development

```
npm install
npm run db:local
echo ADMIN_TOKEN=devtoken > .dev.vars
npx wrangler dev
```

Test the sync without an API key: `node scripts/sync-ticketmaster.mjs stl --mock test/tm-sample.json`
(it overwrites `stl-auto.json`, so reset it afterwards).

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/board?city=stl` | Top 50 band names with vote counts, plus the visitor's own votes |
| POST | `/api/names` | Add a name `{name, city}` (10 an hour per visitor) |
| POST | `/api/votes` | Vote or unvote `{nameId, on}` |
| GET/PUT | `/api/state` | The visitor's follows, going list, trivia streak and picks |
| GET | `/api/preds?show=id` | Top 5 predicted openers and total predictions |
| PUT | `/api/preds` | Save predictions `{show, picks}`. Closed once the setlist is posted |
| GET | `/api/setlists` | Official setlists |
| PUT | `/api/setlists/:show` | Post a setlist (needs `Authorization: Bearer ADMIN_TOKEN`) |
| POST | `/api/cityvote` | Vote for the next city `{city}` |
