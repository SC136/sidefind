<div align="center">

<a href="https://sidefind.pages.dev/"><img src="public/social/sidefind.jpg" width="960" alt="Sidefind. Play it your way. A record sleeve with screenshots of two open-source music players." /></a>

# Sidefind

**Find an open-source music player for the way you listen.**

[Browse the directory](https://sidefind.pages.dev/#directory) · [BitChord Forks](https://sidefind.pages.dev/bitchord-forks) · [Full catalog (131 apps)](CATALOG.md) · [Suggest an app](https://sidefind.pages.dev/)

</div>

## Find your next player

| If you listen to… | Start here |
| --- | --- |
| Your own files | [Mornye](https://sidefind.pages.dev/?app=mornye) or [Strawberry Music Player](https://sidefind.pages.dev/?app=strawberry) |
| A streaming service | [Metrolist](https://sidefind.pages.dev/?app=metrolist) or [OuterTune](https://sidefind.pages.dev/?app=outertune) |
| A server you run | [Feishin](https://sidefind.pages.dev/?app=feishin) or [Finamp](https://sidefind.pages.dev/?app=finamp) |
| BitChord forks | [Auris](https://sidefind.pages.dev/bitchord-forks?app=auris) or [ReChord](https://sidefind.pages.dev/bitchord-forks?app=rechord) |

- **Filter by device and source.** Narrow down by platform, music source, and category — with a dedicated [BitChord Forks](https://sidefind.pages.dev/bitchord-forks) page keeping community BitChord derivatives separate from the main directory.
- **See matches before switching.** Each platform, source, and feature chip shows its result count with your other filters, search and saved selection applied. The total beside the sort menu counts each app once.
- **Combine features.** Choose any mix of skins, custom layouts, song ratings, playlist import and export, Spotify-style layouts, Rust, Android Auto and Apple CarPlay. All selected features and the music source must work together on one platform. Open an app for platform restrictions. See the [feature checks](FEATURES.md) for examples and sources. Untagged apps may also support these features.
- **Browse at your own pace.** Start with 18 matches and load 18 more at a time. Choose **Show all** to see every match or **Show 18** to return to batches. This browser remembers your preferred view and sort order.
- **Discover** mixes streaming, personal library and self-hosted players. It cycles through the most starred, newest additions and most recent releases in each group, skipping apps already shown. Exact app names come first when searching. You can also sort by **GitHub stars**, **Last release**, **Newly added**, or **Name (A–Z / Z–A)**.
- **Go straight to the code.** Select the GitHub star count or **Source** on a card to open the repository in a new tab.
- **Check the details.** Each listing covers platforms, sources, offline support, price, open-source license, addition date, and **Fork of …** lineage links where applicable.
- **Save your picks.** Bookmarks stay in your browser. The **Tried & Tested** badge marks apps SC has personally tried and recommends.

## Full catalog

Browse all **131 open-source apps** directly on GitHub in **[CATALOG.md](CATALOG.md)** (generated from `catalog/*.json` and `catalog/github-stars.json`):

- **Streaming clients:** 71 apps (`catalog/streaming.json`)
- **Personal library:** 26 apps (`catalog/library.json`)
- **Self-hosted:** 20 apps (`catalog/selfhosted.json`)
- **BitChord Forks:** 11 apps (`catalog/bitchord-forks.json`)

## Run locally

Requires Node.js **22.13+**.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run lint` and `npm run build` to verify the production build.

## Update the catalog or submit a PR

Every listing must be open source under an accepted license (see `acceptedLicenses` in [scripts/check-catalog.mjs](scripts/check-catalog.mjs)). You can submit via the **Suggest an app** button on the site or open a pull request:

1. Add the app to the matching file in [catalog/](catalog/) (`streaming.json`, `library.json`, `selfhosted.json`, or `bitchord-forks.json`). Include its official link, upstream open-source license, and optional `website`, `sourceUrl`, `added`, `released`, and `forkOf` fields as needed.
   Use `featurePlatforms` or `sourcePlatforms` to limit a listed feature or source to verified platforms. For example, Levyra has `"Spotify-style layout": ["Android"]` under `featurePlatforms`. Unrestricted tags apply across all listed platforms.
2. Place a credited official WebP screenshot in [public/media/](public/media/) and set `image` and `screenshotSource` (or set both to `null` if no official screenshot exists).
3. Run `node scripts/check-catalog.mjs` to validate all entries and WebP screenshots.
4. Run `node scripts/refresh-github-stars.mjs` (with an authenticated GitHub CLI and RTK) to refresh GitHub stars, latest release tags/dates, and `pushedAt`. Apps without a verified GitHub repo sort after apps with star counts.
5. Run `node scripts/generate-catalog-md.mjs` to regenerate [CATALOG.md](CATALOG.md).

Cloudflare Pages and Vercel both deploy every push to `main`. Cloudflare serves the site as static files, built with `SIDEFIND_API` set to the Vercel address. Vercel keeps the suggestion form, interaction counts and `/admin`. It accepts requests from the address in `SIDEFIND_SITE_ORIGIN` and, with `SIDEFIND_FORWARD=1`, sends visitors there. Unset that and redeploy to stop.

<details>
<summary>Private analytics and local preview</summary>

Run `npm run dev:analytics` and open [local analytics](http://127.0.0.1:3000/admin/analytics) or [sample data](http://127.0.0.1:3000/admin/analytics?sample=1). This development launcher binds to loopback only. Keep it off shared networks and tunnels. The preview uses ignored files under `work/analytics/`. Sample data is generated in memory. Start with `SIDEFIND_TEST=1` for isolated browser tests without Discord sync.

To sample Discord locally, set `SIDEFIND_BOT_ENV` to the path of the existing bot's environment file before starting the preview. The collector reads `TOKEN` separately and posts only the code and cumulative count every ten minutes. Do not copy the token into Sidefind. Stop the launcher to stop polling.

Outside the preview, the dashboard uses the existing admin password. Analytics Hub supplies page views, visitors and visitor referrers from Vercel in UTC. Configure the server-only `SIDEFIND_HUB_PASSWORD` and expose Vercel's system project ID to the server. Missing Hub data is shown as unavailable. The dashboard does not submit duplicate page events.

Enable interaction counts at build time with `NEXT_PUBLIC_SIDEFIND_ANALYTICS=1`. Configure `SIDEFIND_REDIS_URL` and `SIDEFIND_REDIS_TOKEN` on the server using a dedicated Upstash user limited to `~sidefind:*` with HGETALL, HGET, HSET, HLEN, HEXISTS, HINCRBY, EXPIRE and EVAL. Interaction counters use India time and expire after 35 days. The activity endpoint accepts only validated dimensions and counts. The client respects browser privacy signals and the footer opt out. Short search terms are filtered heuristically. Only local previews use random visitor buckets. Local files persist until removed. Suggestions and review statuses stay in private Blob storage.

The collector and server need a separate shared `SIDEFIND_SYNC_KEY` of at least 32 random characters. Run `node scripts/sync-discord.mjs --watch` on the bot host with `SIDEFIND_ORIGIN` set to the site's HTTPS origin and `SIDEFIND_BOT_ENV` pointing at the existing bot environment file. Keep `lib/discord.json` alongside the scripts directory. The collector reads the invite count every ten minutes. No member list or bot credentials go to the website.

Run `node --experimental-strip-types --test scripts/*.test.mjs` to check counters, search and discovery. The dashboard counts distinct apps opened across the selected range. The CSV reports daily counts. Show all clicks exclude automatic restores.
</details>

<details>
<summary>Suggestion storage and moderation</summary>

The suggestion form stores one record per normalized app URL in a private Vercel Blob store under `suggestions/`. Connect a private store to your Vercel project for `BLOB_READ_WRITE_TOKEN`. For local form testing, pull development credentials with `vercel env pull .env.local`.

Review submissions at `/admin`. Set `PLAYERCRATE_ADMIN_SHA256` to the lowercase SHA-256 hash of `admin:<password>` using a strong randomly generated password. The dashboard stores review statuses under `reviews/`. To publish an approved suggestion, add its listing to the catalog.

Submissions from the original ChatGPT Sites deployment are stored separately in its D1 database.

</details>

## License

Sidefind's code is licensed under the [MIT License](LICENSE). Listed app screenshots in [public/media/](public/media/) are credited to their respective projects, bundled font licenses live in [public/fonts/](public/fonts/), and vendored styles keep their notice in [vendor/shadcn-tailwind-4.13.0.LICENSE.md](vendor/shadcn-tailwind-4.13.0.LICENSE.md).

---

<div align="center">

Made by <a href="https://sc.is-a.dev/">SC</a> &amp; his agents.

</div>
