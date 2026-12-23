import type { Listing } from "./catalog";

export const byName = (a: Listing, b: Listing) => a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id, "en");
export const byStars = (a: Listing, b: Listing) => (b.github?.stars ?? -1) - (a.github?.stars ?? -1) || byName(a, b);
export const addedDate = (app: Listing) => app.added ?? app.checked;
export const byAdded = (a: Listing, b: Listing) => addedDate(b).localeCompare(addedDate(a)) || byStars(a, b);
const release = (app: Listing) => app.github?.lastRelease?.date ?? app.released ?? "";
const byRelease = (a: Listing, b: Listing) => release(b).localeCompare(release(a)) || byStars(a, b);
const sections = ["Streaming clients", "Personal library", "Self-hosted"];

// Use a single section per app, even when it supports several listening setups.
// Each round picks one per section, cycling through stars, additions and releases.
export function discover(apps: Listing[]) {
  const groups = sections.map(() => [] as Listing[]);
  for (const app of apps) {
    const section = app.categories.find(category => sections.includes(category));
    groups[section ? sections.indexOf(section) : 0].push(app);
  }
  const queues = groups.map(group => [
    [...group].sort(byStars).reverse(),
    [...group].sort(byAdded).reverse(),
    group.filter(release).sort(byRelease).reverse(),
  ]);
  const seen = new Set<string>();
  const result: Listing[] = [];
  while (queues.some(([popular]) => popular.length)) {
    for (const rank of [0, 1, 2]) {
      for (const group of queues) {
        const queue = group[rank];
        let next = queue.pop();
        while (next && seen.has(next.id)) next = queue.pop();
        if (next) {
          seen.add(next.id);
          result.push(next);
        }
      }
    }
  }
  return result;
}
