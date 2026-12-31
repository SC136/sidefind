import { blank, dates, record, type Day } from "./report";

// Deterministic examples for the local preview only. Nothing is persisted.
export function exampleDays(now: number, ids: string[]) {
  const rows = new Map<string, Day>();
  let uses = 0, seed = 315;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  for (const [i, date] of dates(now, 31).entries()) {
    const day = blank();
    const volume = Math.round((5 + i / 3) * (0.55 + 0.85 * random()));
    const clicks = [13, 25, 19, 31, 24, 39, 33][i - 24] ?? volume * 2;
    uses += [4, 9, 6, 12, 8, 16, 14][i - 24] ?? Math.round(clicks * (0.25 + random() * 0.2));
    const banner = Math.floor(clicks * (0.39 + random() * 0.32));
    const header = Math.floor((clicks - banner) * 0.68);
    day.clicks = { header, banner, empty: clicks - header - banner };
    record(day, { uses, at: now - (30 - i) * 86400000 });
    const pages = Math.round(volume * (33 + random() * 30));
    day.showAll = Math.round(pages * .045);
    day.support = { header: Math.round(pages * .006), line: Math.round(pages * .009), footer: Math.round(pages * .002) };
    let bucket = 0;
    for (let j = 0; j < pages; j++) {
      const r = random();
      const source = r < 0.44 ? "reddit.com" : r < 0.68 ? "Direct / unknown" : r < 0.85 ? "github.com" :
        r < 0.94 ? "google.com" : "discord.com";
      if (!j || random() < 0.65) bucket = Math.floor(random() * 65536);
      record(day, { kind: "page", source, bucket });
    }
    for (let j = 0; j < Math.round(pages * 0.43); j++) {
      const id = ids[Math.floor(Math.pow(random(), 2) * ids.length)];
      record(day, { kind: "view", id });
      if (random() < 0.32) record(day, { kind: "repo", id });
    }
    for (let j = 0; j < Math.round(pages * 0.18); j++) {
      const empty = random() < 0.14;
      const terms = empty ? ["webos", "roku", "minidisc", "lastfm scrobbler", "ipod sync", "symbian"] :
        ["youtube music", "android", "spotify", "navidrome", "linux", "lossless", "jellyfin", "offline"];
      record(day, { kind: "search", empty, term: terms[Math.floor(random() ** 1.5 * terms.length)] });
    }
    rows.set(date, day);
  }
  return rows;
}
