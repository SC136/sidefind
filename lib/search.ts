import type { Listing } from "./catalog";

export const normalize = (value: string) => value.trim().toLowerCase();

export function matchQuery(query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return (app: Listing) => {
    if (!terms.length) return true;
    const text = normalize([app.name, app.summary, app.forkOf?.name ?? "", ...app.categories,
      ...app.sources, ...app.platforms, ...(app.features ?? [])].join(" "));
    return terms.every(term => text.includes(term));
  };
}

export function compatible(app: Listing, platform: string, source: string, features: string[]) {
  return (!platform || app.platforms.includes(platform)) &&
    (!source || app.sources.includes(source)) &&
    (!platform || !source || (app.sourcePlatforms?.[source] ?? app.platforms).includes(platform)) &&
    features.every(feature => app.features?.includes(feature));
}
