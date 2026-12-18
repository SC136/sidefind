import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const catalog = new URL("../catalog/", import.meta.url);
const listings = ["library", "streaming", "selfhosted", "bitchord-forks"].flatMap(name =>
  JSON.parse(readFileSync(new URL(name + ".json", catalog), "utf8"))
);
const officialRepos = {
  audacious: "audacious-media-player/audacious",
  audiotube: "KDE/audiotube",
  elisa: "KDE/elisa",
  "fossify-music-player": "FossifyOrg/Music-Player",
  metrolist: "MetrolistGroup/Metrolist",
  nuclear: "nukeop/nuclear",
  vlc: "videolan/vlc",
};
const targets = listings.flatMap(({ id, url }) => {
  const repo = officialRepos[id] ?? /^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/?$/.exec(url)?.[1];
  if (!repo) return [];
  const [owner, name] = repo.split("/");
  const key = id.replaceAll("-", "_");
  return [{ id, key, query: `${key}: repository(owner:${JSON.stringify(owner)},name:${JSON.stringify(name)}) { nameWithOwner stargazerCount pushedAt latestRelease { tagName publishedAt } releases(first: 1, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { tagName publishedAt isDraft } } }` }];
});
const query = `{ ${targets.map(target => target.query).join("\n")} }`;
const result = JSON.parse(execFileSync("rtk", ["gh", "api", "graphql", "-f", `query=${query}`], { encoding: "utf8" }));
const repos = Object.fromEntries(targets.map(({ id, key }) => {
  const repo = result.data?.[key];
  if (!repo?.nameWithOwner || !Number.isSafeInteger(repo.stargazerCount) || repo.stargazerCount < 0) {
    throw new Error(`Missing verified star count for ${id}.`);
  }
  const release = repo.latestRelease ?? repo.releases?.nodes?.find(item => !item.isDraft && item.publishedAt);
  const entry = { repo: repo.nameWithOwner, stars: repo.stargazerCount };
  if (repo.pushedAt) entry.pushedAt = repo.pushedAt.slice(0, 10);
  if (release?.tagName && release?.publishedAt) {
    entry.lastRelease = { tag: release.tagName, date: release.publishedAt.slice(0, 10) };
  }
  return [id, entry];
}).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(new URL("github-stars.json", catalog), JSON.stringify({
  checkedAt: new Date().toISOString(),
  repos,
}, null, 2) + "\n");
console.log(`Fetched GitHub stars for ${targets.length} of ${listings.length} listings.`);
