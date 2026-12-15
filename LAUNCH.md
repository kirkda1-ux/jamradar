# Launching jamradar.com

This takes about 45 minutes, all of it clicking through websites. You never need a terminal.
Costs: about $11 a year for the domain. Everything else is free.

## 1. Get the domain (5 min)

1. Make a free account at **dash.cloudflare.com**.
2. In the left menu, open **Domain Registration → Register Domains**.
3. Search for **jamradar.com** and buy it (about $11 a year, same price every renewal).
   If it's taken, try jamradar.live or getjamradar.com and tell Claude which one you got.

## 2. Create the database (5 min)

1. In Cloudflare, open **Storage & Databases → D1 SQL Database → Create**.
2. Name it `jamradar` and create it.
3. Open the **Console** tab, paste everything in `schema.sql` from the repo, and press **Execute**.
4. Copy the **Database ID** shown on the database's page and send it to Claude.
   (It isn't a password. Claude puts it in `wrangler.toml` so the site can find the database.)

## 3. Put the site online (10 min)

Wait until Claude says the Database ID is in the repo, then:

1. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git**.
2. Connect your GitHub account and pick the **jamradar** repository.
3. Build settings: leave **Build command** empty and set **Build output directory** to `public`.
4. Press **Save and Deploy**. You'll get a free address like `jamradar.pages.dev`. Open it to check.
5. Open the project's **Settings → Variables and Secrets → Add**.
   Type `ADMIN_TOKEN` as the name, choose **Secret**, and make up a long password as the value. Save it in your password manager.
   This is what lets you post official setlists.
6. Open **Deployments**, then on the latest one choose **Retry deployment** so the secret takes effect.

## 4. Point jamradar.com at the site (5 min)

1. In the Pages project, open **Custom domains → Set up a custom domain**.
2. Enter `jamradar.com` and confirm. Do it again for `www.jamradar.com`.
3. Give it a few minutes. Then jamradar.com is live.

## 5. Turn on the weekly show updates (10 min)

1. Sign up free at **developer.ticketmaster.com**, open **My Apps**, and copy the **Consumer Key**.
2. On GitHub, open the jamradar repo → **Settings → Secrets and variables → Actions → New repository secret**.
   Name it `TM_API_KEY` and paste the key.
3. Open the repo's **Actions** tab → **Sync shows → Run workflow** to run it once now.
   After that it runs every Monday morning by itself and the site updates within a minute or two.

## 6. Get an email address (5 min)

The privacy page lists hello@jamradar.com.
In Cloudflare, open your domain → **Email → Email Routing**, and forward `hello@jamradar.com` to your personal email. It's free.

## Posting an official setlist after a show

1. Open **jamradar.com/stl?admin#setlist** and enter your `ADMIN_TOKEN` once. Your phone or computer remembers it.
2. Pick the show, type the songs one per line, and put `E:` in front of the encore.
3. Press **Post official setlist**. Everyone's predictions are scored instantly.

## Making money, when you're ready

- **Ticket affiliate links:** apply to the Ticketmaster affiliate program through Impact (impact.com) once the site is live.
  Once you're approved, Claude can wrap the ticket links with your affiliate id.
- **Tip jar:** make a Ko-fi or Buy Me a Coffee page and send Claude the link.
- **Ads:** apply to Google AdSense after the site has been live for a few weeks with steady traffic.
  The ad slots are already on the page as placeholders.
- **Featured band spot:** sell it directly to local bands and venues. You edit `featured` in `public/data/stl.json` (or ask Claude to).
