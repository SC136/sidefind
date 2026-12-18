import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const outputPath = new URL("CATALOG.md", root);
const sections = [
  { file: "streaming", title: "Streaming clients", route: "/" },
  { file: "library", title: "Personal library", route: "/" },
  { file: "selfhosted", title: "Self-hosted", route: "/" },
  { file: "bitchord-forks", title: "BitChord Forks", route: "/bitchord-forks" },
];
const starsData = JSON.parse(readFileSync(new URL("catalog/github-stars.json", root), "utf8").replace(/^\uFEFF/, ""));
const repos = starsData.repos ?? {};
const numberFormat = new Intl.NumberFormat("en-US");
const escapeCell = value => String(value).replaceAll("|", "\\|").replace(/\r?\n/g, " ").trim();
const formatRelease = (app, github) => {
  if (github?.lastRelease?.date && github?.lastRelease?.tag) {
    const { tag, date } = github.lastRelease;
    const shortTag = tag.length > 20 && /^sha-/.test(tag) ? `${tag.slice(0, 11)}…` : tag;
    return `${date} (\`${escapeCell(shortTag)}\`)`;
  }
  if (app.released) return app.released;
  if (github?.pushedAt) return `${github.pushedAt} (push)`;
  return "—";
};
const buildLinks = (app, github) => {
  const links = [];
  const repoUrl = github?.repo ? `https://github.com/${github.repo}` : /^https:\/\/github\.com\//.test(app.url) ? app.url : undefined;
  const website = app.website ?? (!repoUrl ? app.url : undefined);
  if (repoUrl) links.push(`[Repo](${repoUrl})`);
  if (website) links.push(`[Site](${website})`);
  if (app.sourceUrl) links.push(`[Source](${app.sourceUrl})`);
  return links.join(" · ") || "—";
};

const loaded = sections.map(section => {
  const items = JSON.parse(readFileSync(new URL(`catalog/${section.file}.json`, root), "utf8").replace(/^\uFEFF/, ""));
  items.sort((a, b) => ((repos[b.id]?.stars ?? -1) - (repos[a.id]?.stars ?? -1)) || a.name.localeCompare(b.name, "en"));
  return { ...section, items };
});
const total = loaded.reduce((sum, section) => sum + section.items.length, 0);
const syncedDate = typeof starsData.checkedAt === "string" ? starsData.checkedAt.slice(0, 10) : "unknown";
const anchor = title => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const lines = [
  "# Sidefind Catalog",
  "",
  `All **${total} open-source music players** currently listed on [Sidefind](https://sidefind-music.vercel.app/).`,
  "",
  `GitHub stars and release metadata last synced: **${syncedDate}**.`,
  "",
  "## Jump to a section",
  "",
  ...loaded.map(section => `- [${section.title}](#${anchor(section.title)}) (${section.items.length})`),
  "",
];

for (const section of loaded) {
  lines.push(`## ${section.title}`, "");
  if (section.route === "/bitchord-forks") {
    lines.push("Community forks, ports, and experimental spins kept on Sidefind's dedicated [BitChord Forks](https://sidefind-music.vercel.app/bitchord-forks) page.", "");
  }
  lines.push(
    "| App | Stars | Platforms | Sources | License | Last release | Links |",
    "| --- | ---: | --- | --- | --- | --- | --- |",
  );
  for (const app of section.items) {
    const github = repos[app.id];
    const listingUrl = `https://sidefind-music.vercel.app${section.route}?app=${encodeURIComponent(app.id)}`;
    const forkNote = app.forkOf ? ` *(fork of ${escapeCell(app.forkOf.name)})*` : "";
    const stars = github ? numberFormat.format(github.stars) : "—";
    const license = `[${escapeCell(app.license.name)}](${app.license.url})`;
    lines.push(
      `| [${escapeCell(app.name)}](${listingUrl})${forkNote} | ${stars} | ${escapeCell(app.platforms.join(", "))} | ${escapeCell(app.sources.join(", "))} | ${license} | ${formatRelease(app, github)} | ${buildLinks(app, github)} |`,
    );
  }
  lines.push("");
}

lines.push(
  "---",
  "",
  "Generated from `catalog/*.json` and `catalog/github-stars.json` via `node scripts/generate-catalog-md.mjs`. Back to [README](README.md).",
  "",
);

const content = lines.join("\n");
if (process.argv.includes("--check")) {
  const existing = readFileSync(outputPath, "utf8").replaceAll("\r\n", "\n");
  if (existing !== content) {
    console.error("CATALOG.md is out of date. Run: node scripts/generate-catalog-md.mjs");
    process.exit(1);
  }
  console.log(`CATALOG.md is up to date (${total} entries).`);
} else {
  writeFileSync(outputPath, content, "utf8");
  console.log(`Wrote CATALOG.md with ${total} entries.`);
}
