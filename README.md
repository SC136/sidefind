<div align="center">

<a href="https://sidefind-music.vercel.app/"><img src="public/social/sidefind.jpg" width="960" alt="Sidefind. Play it your way. A record sleeve with screenshots of two open-source music players." /></a>

# Sidefind

**Find an open-source music player for the way you listen.**

[Browse the directory](https://sidefind-music.vercel.app/#directory) · [BitChord Forks](https://sidefind-music.vercel.app/bitchord-forks) · [Full catalog (114 apps)](CATALOG.md) · [Suggest an app](https://sidefind-music.vercel.app/)

</div>

## Find your next player

| If you listen to… | Start here |
| --- | --- |
| Your own files | [Mornye](https://sidefind-music.vercel.app/?app=mornye) or [Strawberry Music Player](https://sidefind-music.vercel.app/?app=strawberry) |
| A streaming service | [Metrolist](https://sidefind-music.vercel.app/?app=metrolist) or [OuterTune](https://sidefind-music.vercel.app/?app=outertune) |
| A server you run | [Feishin](https://sidefind-music.vercel.app/?app=feishin) or [Finamp](https://sidefind-music.vercel.app/?app=finamp) |
| BitChord forks | [Auris](https://sidefind-music.vercel.app/bitchord-forks?app=auris) or [ReChord](https://sidefind-music.vercel.app/bitchord-forks?app=rechord) |

- **Filter by device and source.** Narrow down by platform, music source, and category — with a dedicated [BitChord Forks](https://sidefind-music.vercel.app/bitchord-forks) page keeping community BitChord derivatives separate from the main directory.
- **Sort by what matters.** Order listings by **GitHub stars** (default), **Last release**, **Newly added**, or **Name (A–Z / Z–A)**. Cards surface each app's latest release date and tag.
- **Go straight to the code.** Select the GitHub star count or **Source** on a card to open the repository in a new tab.
- **Check the details.** Each listing covers platforms, sources, offline support, price, open-source license, addition date, and **Fork of …** lineage links where applicable.
- **Save your picks.** Bookmarks stay in your browser. The **Tried & Tested** badge marks apps SC has personally tried and recommends.

## Full catalog

Browse all **114 open-source apps** directly on GitHub in **[CATALOG.md](CATALOG.md)** (generated from `catalog/*.json` and `catalog/github-stars.json`):

- **Streaming clients:** 62 apps (`catalog/streaming.json`)
- **Personal library:** 23 apps (`catalog/library.json`)
- **Self-hosted:** 18 apps (`catalog/selfhosted.json`)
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
2. Place a credited official WebP screenshot in [public/media/](public/media/) and set `image` and `screenshotSource` (or set both to `null` if no official screenshot exists).
3. Run `node scripts/check-catalog.mjs` to validate all entries and WebP screenshots.
4. Run `node scripts/refresh-github-stars.mjs` (with an authenticated GitHub CLI and RTK) to refresh GitHub stars, latest release tags/dates, and `pushedAt`. Apps without a verified GitHub repo sort after apps with star counts.
5. Run `node scripts/generate-catalog-md.mjs` to regenerate [CATALOG.md](CATALOG.md).

Vercel is connected to this GitHub repository (with Vercel Web Analytics enabled via `@vercel/analytics`). Push production changes to GitHub before deploying.

<details>
<summary>Private analytics and local preview</summary>

Run `npm run dev:analytics` and open [local analytics](http://127.0.0.1:3000/admin/analytics) or [sample data](http://127.0.0.1:3000/admin/analytics?sample=1). This development launcher binds to loopback only. Keep it off shared networks and tunnels. The preview uses ignored files under `work/analytics/`. Sample data is generated in memory. Start with `SIDEFIND_TEST=1` for isolated browser tests without Discord sync.

To sample Discord locally, set `SIDEFIND_BOT_ENV` to the path of the existing bot's environment file before starting the preview. The collector reads `TOKEN` separately and posts only the code and cumulative count every ten minutes. Do not copy the token into Sidefind. Stop the launcher to stop polling.

Outside the preview, the dashboard uses the existing admin password and private Blob store. Site tracking is opt-in at build time via `NEXT_PUBLIC_SIDEFIND_ANALYTICS=1`. The collector and server need a separate shared `SIDEFIND_SYNC_KEY` of at least 32 random characters. Run `node scripts/sync-discord.mjs --watch` on the bot host with `SIDEFIND_ORIGIN` set to the site's HTTPS origin and the bot credentials available there. The bot must be able to read invite usage. No bot or Discord changes are made by the collector.

Daily records use India time. Browser estimates use random 16-bit buckets with a 30-day local lifetime. The activity endpoint aggregates counts, short normalized search terms and referral domains. It drops URL-like and email-like searches and honors browser privacy signals in the client. Search filtering is heuristic. Review the site's privacy notice, rate limits and storage budget before enabling collection publicly. Each event updates a private daily Blob with a 35-day expiry. Local files persist until removed. Historical Vercel traffic is separate.

Run `node --experimental-strip-types --test scripts/analytics.test.mjs` to check counters and validation.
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
