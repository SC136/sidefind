<div align="center">

<a href="https://sidefind-music.vercel.app/"><img src="public/social/sidefind.jpg" width="960" alt="Sidefind. Play it your way. A record sleeve with screenshots of two open-source music players." /></a>

# Sidefind

**Find an open-source music player for the way you listen.**

[Browse the directory](https://sidefind-music.vercel.app/#directory) · [See an app listing](https://sidefind-music.vercel.app/?app=mornye) · [Suggest an app](https://sidefind-music.vercel.app/)

</div>

## Find your next player

| If you listen to… | Start here |
| --- | --- |
| Your own files | [Mornye](https://sidefind-music.vercel.app/?app=mornye) or [Strawberry Music Player](https://sidefind-music.vercel.app/?app=strawberry) |
| A streaming service | [Metrolist](https://sidefind-music.vercel.app/?app=metrolist) or [OuterTune](https://sidefind-music.vercel.app/?app=outertune) |
| A server you run | [Feishin](https://sidefind-music.vercel.app/?app=feishin) or [Finamp](https://sidefind-music.vercel.app/?app=finamp) |

- **Filter by device and source.** Find apps for your platform and music library. GitHub stars set the default order.
- **Check the details.** Each listing covers platforms, sources, offline support, price, and the upstream license.
- **Save your picks.** Bookmarks stay in your browser. The **Tried & Tested** badge marks apps SC has personally tried and recommends.

## Run locally

Requires Node.js **22.13+**.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run `npm run build` to check the production build.

## Update the catalog

1. Add the app to the appropriate file in [catalog/](catalog/). Include its official source and upstream open-source license.
2. Credit the official screenshot in the listing and place its WebP in [public/media/](public/media/).
3. Run `node scripts/check-catalog.mjs` to validate the entries and screenshots.
4. Run `node scripts/refresh-github-stars.mjs` with an authenticated GitHub CLI and RTK to refresh the stored counts. Apps without a verified GitHub repo sort after apps with star counts.

Vercel is connected to this GitHub repository. Push production changes to GitHub before deploying.

<details>
<summary>Suggestion storage and moderation</summary>

The suggestion form stores one record per normalized app URL in a private Vercel Blob store under `suggestions/`. Connect a private store to your Vercel project for `BLOB_READ_WRITE_TOKEN`. For local form testing, pull development credentials with `vercel env pull .env.local`.

Review submissions at `/admin`. Set `PLAYERCRATE_ADMIN_SHA256` to the lowercase SHA-256 hash of `admin:<password>` using a strong randomly generated password. The dashboard stores review statuses under `reviews/`. To publish an approved suggestion, add its listing to the catalog.

Submissions from the original ChatGPT Sites deployment are stored separately in its D1 database.

</details>

---

<div align="center">

Made by <a href="https://sc.is-a.dev/">SC</a> &amp; his agents.

</div>
