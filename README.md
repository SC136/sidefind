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
