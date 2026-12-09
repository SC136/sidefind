# Sidefind

Sidefind is an open-source music app directory for streaming, personal libraries and self-hosted collections. Listings require publicly available source and an open-source license. Link the upstream license in each catalog entry.

Vercel tracks `main` on GitHub for production. Push changes to GitHub before deploying.

Run `rtk npm ci` and `rtk npm run dev` for local development. Validate the catalog with `node scripts/check-catalog.mjs`. Catalog records live in `catalog/` and credited app screenshots live in `public/media/`.

The suggestion form stores app names, links, and optional notes in a private Vercel Blob store. Link a private store to the Vercel project to supply `BLOB_READ_WRITE_TOKEN`. For local form testing, pull credentials for a development store with `vercel env pull .env.local`. Review submissions in the linked store under `suggestions/`. Each normalized app URL has one record.

Existing submissions on the original ChatGPT Sites deployment are held separately in its D1 database.

Review Vercel submissions at `/admin`. Set `PLAYERCRATE_ADMIN_SHA256` to the lowercase SHA-256 hash of `admin:<password>` using a strong, randomly generated password. Review statuses are stored separately under `reviews/`. Marking a suggestion as added records the review decision. The public directory is updated through the catalog files.

Run `node scripts/refresh-github-stars.mjs` with an authenticated GitHub CLI to refresh the checked-in star counts, then redeploy. Apps without a verified GitHub repository appear after apps with a star count.

The cover artwork in `public/art/cassette.webp` was generated with ImageGen from this prompt:

> A landscape 3:2 editorial still-life photograph for the cover of an independent music software directory. Top-down close shot of an unbranded, very tactile orange-red translucent portable cassette player with brushed metal screws, a clear cassette window with two dark tape spools and brushed silver details, black foam on-ear 1980s headphones with a thin spring steel headband to its upper right, casually looping black headphone cord. Both rest on a warm saturated pale marigold yellow paper studio surface, slanting diagonally about 15 degrees. Strong direct late sun from upper left, crisp elongated real dark shadows, visible fine grain and slightly worn tactile plastic and chrome, stylish vintage record magazine art direction, realistic photography. Fill the frame with the objects, dynamic tight crop, editorial precision, exquisite detail. No words, no typography, no logos, no graphic overlays, no text, no borders, no human hands.
