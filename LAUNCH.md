# Launching Jam Radar

This takes about 45 minutes, all of it clicking through websites. You never need a terminal.
Costs: about $11 a year for the domain. Everything else is free.

## 1. Get the domain (5 min)

1. Make a free account at **dash.cloudflare.com**.
2. In the left menu, open **Domain Registration → Register Domains**.
3. Search for a name like **thejamradar.com** and buy it (a .com is about $11 a year, same price every renewal).
   Tell Claude which one you got.

## 2. Create the database (5 min)

1. In Cloudflare, open **Storage & Databases → D1 SQL Database → Create**.
2. Name it `jamradar` and create it.
3. Open the **Console** tab, paste everything in `schema.sql` from the repo, and press **Execute**.
4. Copy the **Database ID** shown on the database's page and send it to Claude.
   (It isn't a password. Claude puts it in `wrangler.toml` so the site can find the database.)

## 3. Put the site online (10 min)

1. In Cloudflare, open **Compute → Workers & Pages → Create application → From Git repository → Connect GitHub**.
2. Allow Cloudflare to see your GitHub, then pick the **jamradar** repository.
3. Keep the project name `jamradar`. Leave **Build command** empty and keep the **Deploy command** as `npx wrangler deploy`.
4. Press **Create and deploy** (or **Deploy**). After a minute or two you get a free address like `jamradar.yourname.workers.dev`.
   Open it: the radar should load and the band name leaderboard should show five names.
5. Open the Worker's **Settings → Variables and Secrets → Add**.
   Pick **Secret**, type `ADMIN_TOKEN` as the name, and make up a long password as the value. Save it in your password manager.
   This is what lets you post official setlists. Saving it redeploys the site by itself.

From now on, every change pushed to GitHub goes live automatically.

## 4. Point your domain at the site (5 min)

1. In the Worker, open **Settings → Domains & Routes → Add → Custom domain**.
2. Enter your domain (for example `thejamradar.com`) and confirm. Do it again with `www.` in front.
3. Give it a few minutes. Then your domain is live.

## 5. Turn on the weekly show updates (10 min)

1. Sign up free at **developer.ticketmaster.com**, open **My Apps**, and copy the **Consumer Key**.
2. On GitHub, open the jamradar repo → **Settings → Secrets and variables → Actions → New repository secret**.
   Name it `TM_API_KEY` and paste the key.
3. Open the repo's **Actions** tab → **Sync shows → Run workflow** to run it once now.
   After that it runs every Monday morning by itself and the site updates within a minute or two.

## 6. Get an email address (5 min)

The privacy and terms pages list a hello@ address on your domain.
In Cloudflare, open your domain → **Email → Email Routing**, and forward that `hello@` address to your personal email. It's free.

## Posting an official setlist after a show

1. Open **yourdomain.com/stl?admin#setlist** and enter your `ADMIN_TOKEN` once. Your phone or computer remembers it.
2. Pick the show, type the songs one per line, and put `E:` in front of the encore.
3. Press **Post official setlist**. Everyone's predictions are scored instantly.

## Making money, when you're ready

- **Ticket affiliate links:** apply to the Ticketmaster affiliate program through Impact (impact.com) once the site is live.
  Once you're approved, Claude can wrap the ticket links with your affiliate id.
- **Tip jar:** make a Ko-fi or Buy Me a Coffee page and send Claude the link.
- **Ads:** apply to Google AdSense after the site has been live for a few weeks with steady traffic.
  The ad slots are already on the page as placeholders.
- **Featured band spot:** sell it directly to local bands and venues. You edit `featured` in `public/data/stl.json` (or ask Claude to).
