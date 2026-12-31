export const placements = ["header", "banner", "empty"] as const;
export type Placement = typeof placements[number];
export const supportPlacements = ["header", "line", "footer"] as const;
export type SupportPlacement = typeof supportPlacements[number];

export type Event =
  | { kind: "showAll" }
  | { kind: "page"; source: string; bucket: number | null }
  | { kind: "discord"; placement: Placement }
  | { kind: "support"; placement: SupportPlacement }
  | { kind: "view" | "repo"; id: string }
  | { kind: "search"; term: string; empty: boolean };

export function cleanTerm(value: string) {
  const term = value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  // Keep short music queries. Drop URLs, email addresses, long numbers and token-like strings.
  if (term.length < 2 || term.length > 40 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} +&'-]*$/u.test(term)
    || /\d{5}|[\p{L}\d]{21}|^www |^https? /u.test(term) || !/\p{L}/u.test(term)
    || (term.match(/\p{N}/gu)?.length ?? 0) >= 6) return "";
  return term;
}

export function referrer(host: string) {
  if (!host) return "Direct / unknown";
  if (host === "internal") return "Internal";
  const domain = host.toLowerCase().replace(/^www\./, "");
  if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,24}$/.test(domain) || domain.length > 80) return "Other";
  // Don't collect arbitrary subdomains (e.g. workspace or account names).
  const parts = domain.split(".");
  const suffix = /\.(co|com|net|org|ac)\.[a-z]{2}$/.test(domain) ? 3 : 2;
  return parts.slice(-suffix).join(".");
}

export function parseEvent(raw: unknown, known: Set<string>): Event | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { kind, source, bucket, placement, id, term, empty } = raw as Record<string, unknown>;
  switch (kind) {
    case "showAll":
      return { kind };
    case "page":
      if (typeof source !== "string" || !(bucket === null ||
        (typeof bucket === "number" && Number.isInteger(bucket) && bucket >= 0 && bucket < 65536))) return null;
      return { kind, source: referrer(source), bucket };
    case "discord":
      return placements.includes(placement as Placement) ? { kind, placement: placement as Placement } : null;
    case "support":
      return supportPlacements.includes(placement as SupportPlacement) ? { kind, placement: placement as SupportPlacement } : null;
    case "view": case "repo":
      return typeof id === "string" && known.has(id) ? { kind, id } : null;
    case "search":
      return typeof term === "string" && typeof empty === "boolean" ? { kind, term: cleanTerm(term), empty } : null;
    default:
      return null;
  }
}
