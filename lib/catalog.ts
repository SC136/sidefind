import streaming from "../catalog/streaming.json";
import libraries from "../catalog/library.json";
import selfHosted from "../catalog/selfhosted.json";
import bitchordForks from "../catalog/bitchord-forks.json";
import githubStars from "../catalog/github-stars.json";

export type Listing = {
  id: string;
  name: string;
  summary: string;
  categories: string[];
  platforms: string[];
  sources: string[];
  features?: string[];
  sourcePlatforms?: Record<string, string[]>;
  price: string;
  costNote?: string;
  account: string;
  offline: string;
  maintenance: string;
  url: string;
  website?: string;
  checked: string;
  added?: string;
  released?: string;
  image: string | null;
  screenshotSource: string | null;
  github?: {
    repo: string;
    stars: number;
    pushedAt?: string;
    lastRelease?: { tag: string; date: string };
  };
  forkOf?: { name: string; url: string };
  license: { name: string; url: string };
  sourceUrl?: string;
};

const repositories: Record<string, { repo: string; stars: number } | undefined> = githubStars.repos;

function attachStars(items: Listing[]): Listing[] {
  return items.map(app => ({ ...app, github: repositories[app.id] }));
}

export function getAllApps(): Listing[] {
  return attachStars([...libraries, ...streaming, ...selfHosted, ...bitchordForks] as Listing[]);
}
