"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { DiscordMark } from "./discord-mark";
import Credits from "./credits";
import { enabled, privacySignal, track, trackPage } from "./track";
import { type Placement } from "../lib/analytics/events";
import { landingInvite } from "../lib/discord.json";
import { addedDate, byAdded, byName, byStars, discover } from "../lib/discover";
import { filterApps, matchQuery, normalize } from "../lib/search";
import { receiveMoved } from "../lib/moved";
import type { Listing } from "../lib/catalog";
import {
  ArrowLeft, AudioLines, Bookmark, Calendar, Check, ChevronDown, Disc3, GitFork, Grid2X2, HardDrive,
  ExternalLink, Headphones, Heart, Layers, MonitorSmartphone, Plus, Radio, Search, Server, SlidersHorizontal, Star, Tag, X,
} from "lucide-react";

const triedAndTested = "Tried & Tested";
const discordInvite = "https://discord.gg/" + landingInvite;
const discordTitle = "Join our Discord server · Annoyance & Ignorance";
// The Vercel address leaves these links out.
const supportUrl = process.env.SIDEFIND_API && "https://buymeacoffee.com/sc136";
const bitchordForksCategory = "BitChord Forks";
const categories = [
  { name: "All apps", icon: Grid2X2 }, { name: "Streaming clients", icon: Radio },
  { name: "Personal library", icon: HardDrive }, { name: "Self-hosted", icon: Server },
  { name: "Multi-source", icon: Layers },
];
const directoryCategories = [...categories, { name: triedAndTested, icon: Check }];
const pageSize = 18;
const sortOptions = ["GitHub stars", "Last release", "Newly added", "Name A–Z", "Name Z–A"];
const preferenceKey = "sidefind:directory";

const colors = ["mint", "lilac", "amber", "blue", "coral", "sage"];
const featuredColors: Record<string, string> = { mornye: "peach", metrolist: "lilac", feishin: "sage" };
const allPlatforms = ["Android", "iOS", "Windows", "macOS", "Linux", "Web"];
const githubUrl = (app: Listing) =>
  app.github ? `https://github.com/${app.github.repo}` : new URL(app.url).hostname === "github.com" ? app.url : undefined;
const releaseDate = (app: Listing) =>
  app.github?.lastRelease?.date ?? app.released ?? (new URL(app.url).hostname === "github.com" ? app.github?.pushedAt : undefined);
const releaseSummary = (app: Listing) => {
  if (app.github?.lastRelease) return `Last release ${formatDate(app.github.lastRelease.date)} · ${app.github.lastRelease.tag}`;
  if (!app.released && app.github?.pushedAt && new URL(app.url).hostname === "github.com") return `Updated ${formatDate(app.github.pushedAt)}`;
  return app.maintenance;
};
const formatDate = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const formatStars = new Intl.NumberFormat("en-US");

function GitHubMark({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>;
}

function DiscordLink({ placement, className, children }: { placement: Placement; className: string; children?: ReactNode }) {
  return <a href={discordInvite} target="_blank" rel="noreferrer" className={className}
    onClick={() => track({ kind: "discord", placement })}
    title={discordTitle} aria-label={children ? undefined : discordTitle}>
    <DiscordMark />
    {children}
  </a>;
}

function CardRepository({ app }: { app: Listing }) {
  const github = githubUrl(app);
  const url = github ?? app.sourceUrl;
  if (!url) return null;
  const stars = app.github && formatStars.format(app.github.stars);
  const label = github ? `Open ${app.name} on GitHub` : `View ${app.name} source code`;
  return <a className="card-repo" href={url} target="_blank" rel="noreferrer"
    onClick={() => track({ kind: "repo", id: app.id })}
    title={label} aria-label={stars ? `${label}, ${stars} GitHub stars` : label}>
    {github && <GitHubMark size={16} />}
    {stars ? <><Star size={12} aria-hidden="true" />{stars}</> : github ? "GitHub" : "Source"}
    <ExternalLink size={12} aria-hidden="true" />
  </a>;
}

function RecordMark() {
  return <span className="record-mark" aria-hidden="true"><i /></span>;
}

function Art({ app, color, detail = false }: { app: Listing; color: string; detail?: boolean }) {
  function setOrientation(img: HTMLImageElement | null) {
    if (img?.naturalWidth) img.classList.toggle("portrait", img.naturalHeight > img.naturalWidth);
    else if (img?.complete) loadLocalCopy(img);
  }
  // The CDN can lag behind a new listing or be blocked, so fall back to this site's own file.
  function loadLocalCopy(img: HTMLImageElement) {
    if (app.image && img.src !== location.origin + app.image) img.src = app.image;
  }
  return <div className={`artwork ${color} ${detail ? "full-art" : ""}`}>
    {app.image
      ? <img className="app-shot" src={process.env.PICTURE_CDN + app.image} alt={detail ? `${app.name} app screenshot` : ""} loading={detail ? "eager" : "lazy"} decoding="async"
          ref={setOrientation} onLoad={e => setOrientation(e.currentTarget)} onError={e => loadLocalCopy(e.currentTarget)} />
      : <div className="type-art" aria-hidden="true"><span>{app.name}</span><Disc3 size={100} /></div>}
  </div>;
}

function Dialog({ titleId, onDismiss, className = "", children }: { titleId: string; onDismiss: () => void; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current!;
    element.showModal();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = scroll;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} aria-labelledby={titleId} className={className}
    onCancel={e => { e.preventDefault(); onDismiss(); }}
    onClick={e => { if (e.target === e.currentTarget) {
      const box = e.currentTarget.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onDismiss();
    } }}>
    <button className="circle-button dismiss" aria-label="Close dialog" onClick={onDismiss}><X size={19} /></button>
    {children}
  </dialog>;
}

function ActivityNotice() {
  const [status, setStatus] = useState("");
  function describe() {
    setStatus(privacySignal() ? "Off by browser preference" : enabled() ? "On" : "Off");
  }
  function toggle() {
    if (privacySignal()) return describe();
    try {
      if (enabled()) localStorage.setItem("sidefind:optout", "1");
      else localStorage.removeItem("sidefind:optout");
      describe();
    } catch { setStatus("Off while browser storage is unavailable"); }
  }
  return <details className="activity-notice" onToggle={describe}>
    <summary>Analytics preferences</summary>
    <p>Sidefind counts app opens, repository clicks, Discord clicks, support link clicks, Show all clicks and searches to improve the directory.
      Short search terms can appear in private rankings for up to 35 days. Avoid entering personal details.
      Discord supplies a total invite count. {process.env.SIDEFIND_API ? "Cloudflare and Sheepfold measure" : "Vercel measures"} site traffic separately.</p>
    <div>Interaction tracking · {status}
      {(status === "On" || status === "Off") && <button type="button" onClick={toggle}>Turn {status === "On" ? "off" : "on"}</button>}
    </div>
  </details>;
}

function Suggest({ close }: { close: () => void }) {
  const [state, setState] = useState<"idle" | "sending" | "received">("idle");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const form = new FormData(event.currentTarget);
    setError(""); setState("sending");
    try {
      const response = await fetch(process.env.SIDEFIND_API + "/api/suggestions", {
        method: "POST", body: JSON.stringify(Object.fromEntries(form)),
      });
      const result = await response.json() as { received?: boolean; error?: string };
      if (!response.ok || !result.received) throw new Error(result.error || "Try again in a moment.");
      setState("received");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your suggestion could not be saved.");
      setState("idle");
    }
  }
  return <Dialog titleId="suggest-title" onDismiss={close} className="suggest-dialog">
    {state === "received" ? <div className="thanks">
      <Check size={32} /><h2 id="suggest-title">Suggestion received.</h2>
      <p>Your app is in the review queue.</p><button className="dark-btn" onClick={close}>Back to the directory</button>
    </div> : <><h2 id="suggest-title">Suggest an app</h2>
      <p>Know a music player we missed? Send its official project link.</p>
      <form onSubmit={submit}>
        <label>App name<input name="name" maxLength={100} required autoFocus /></label>
        <label>Official website or repository<input name="url" type="url" placeholder="https://" maxLength={2048} required /></label>
        <label>What makes it worth a listen? <small>(optional)</small><textarea name="note" maxLength={600} rows={3} /></label>
        {error && <p role="alert">{error}</p>}
        <button className="dark-btn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send suggestion"}</button>
      </form></>}
  </Dialog>;
}

function SelectFilter({ label, ariaLabel = label, value, set, options, icon, counts }: {
  label: string; ariaLabel?: string; value: string; set: (value: string) => void; options: string[]; icon?: ReactNode;
  counts?: Map<string, number>;
}) {
  return <label className="select-control">{icon}
    <select aria-label={ariaLabel} value={value} onChange={e => set(e.target.value)}>
      {["", ...options].map(option => <option key={option} value={option}>
        {option || label}{counts && ` (${counts.get(option) ?? 0})`}
      </option>)}
    </select><ChevronDown size={14} aria-hidden="true" />
  </label>;
}

export default function Directory({ apps, mode = "directory" }: { apps: Listing[]; mode?: "directory" | "bitchord-forks" }) {
  const isForksPage = mode === "bitchord-forks";
  const defaultCategory = isForksPage ? "All forks" : "All apps";
  const [category, setCategory] = useState(defaultCategory);
  const [platform, setPlatform] = useState("");
  const [source, setSource] = useState("");
  const [features, setFeatures] = useState<string[]>([]);
  const [showFeatures, setShowFeatures] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(pageSize);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [detail, setDetail] = useState("");
  const [suggest, setSuggest] = useState(false);
  const section = useRef<HTMLElement>(null);
  const directorySearch = useRef<HTMLInputElement>(null);
  const typed = useRef(false);

  const forkApps = apps.filter(a => a.categories.includes(bitchordForksCategory));
  const mainApps = apps.filter(a => !a.categories.includes(bitchordForksCategory));
  const baseApps = isForksPage ? forkApps : mainApps;
  const upstreamBitChord = apps.find(a => a.id === "bitchord");
  const activeCategories = isForksPage
    ? [{ name: "All forks", icon: GitFork }, ...categories.slice(1).filter(c => forkApps.some(a => a.categories.includes(c.name)))]
    : directoryCategories;

  useEffect(() => {
    const modeApps = apps.filter(a => a.categories.includes(bitchordForksCategory) === isForksPage);
    const validCategories = new Set(
      (isForksPage
        ? [{ name: "All forks", icon: GitFork }, ...categories.slice(1).filter(c => modeApps.some(a => a.categories.includes(c.name)))]
        : directoryCategories).map(item => item.name),
    );
    const validSources = new Set(modeApps.flatMap(app => app.sources));
    const validFeatures = new Set(modeApps.flatMap(app => app.features ?? []));
    function readSaved() {
      try {
        const value = JSON.parse(localStorage.getItem("sleeve-index:saved") || "[]");
        if (Array.isArray(value)) setSaved(value.filter(id => typeof id === "string" && apps.some(a => a.id === id)));
      } catch { /* Browser storage can be unavailable. */ }
    }
    function readPreferences() {
      try {
        const value = JSON.parse(localStorage.getItem(preferenceKey) || "{}");
        setSort(sortOptions.includes(value?.sort) ? value.sort : "");
        setShowAll(value?.showAll === true);
      } catch { /* Keep the default view when storage is unavailable. */ }
    }
    function readFiltersFromUrl() {
      const params = new URL(location.href).searchParams;
      const nextCategory = params.get("category");
      const nextPlatform = params.get("platform");
      const nextSource = params.get("source");
      const nextQuery = params.get("q");
      const nextSort = params.get("sort");
      const nextFeatures = [...new Set(params.getAll("feature").filter(item => validFeatures.has(item)))];
      if (nextCategory && validCategories.has(nextCategory)) setCategory(nextCategory);
      if (nextPlatform && allPlatforms.includes(nextPlatform)) setPlatform(nextPlatform);
      if (nextSource && validSources.has(nextSource)) setSource(nextSource);
      if (nextQuery) setQuery(nextQuery);
      if (nextSort && sortOptions.includes(nextSort)) setSort(nextSort);
      if (nextFeatures.length) {
        setFeatures(nextFeatures);
        setShowFeatures(true);
      }
    }
    function readLink() { setDetail(new URL(location.href).searchParams.get("app") || ""); }
    function shortcuts(event: KeyboardEvent) {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !document.querySelector("dialog[open]") &&
          !(event.target instanceof HTMLElement && event.target.closest("input,select,textarea,[contenteditable]"))) {
        event.preventDefault(); directorySearch.current?.focus();
      }
    }
    if (location.hash.startsWith("#moved=")) {
      try { receiveMoved(location.hash, localStorage); } catch { /* Ignore a damaged link or blocked storage. */ }
      history.replaceState(history.state, "", location.pathname + location.search);
    }
    readSaved(); readLink(); readPreferences(); readFiltersFromUrl();
    function syncStorage(event: StorageEvent) {
      if (!event.key || event.key === preferenceKey) readPreferences();
      if (!event.key || event.key === "sleeve-index:saved") readSaved();
    }
    window.addEventListener("storage", syncStorage);
    window.addEventListener("popstate", readLink);
    window.addEventListener("keydown", shortcuts);
    return () => {
      window.removeEventListener("storage", syncStorage);
      window.removeEventListener("popstate", readLink);
      window.removeEventListener("keydown", shortcuts);
    };
  }, [apps, isForksPage]);

  function syncUrl(patch: { category?: string; platform?: string; source?: string; features?: string[]; q?: string; sort?: string }) {
    // Write every filter each time, so a blocked update is corrected by the next change.
    const next = { category, platform, source, features, q: query, ...patch };
    const url = new URL(location.href);
    const setParam = (key: string, value: string | undefined) => {
      if (value === undefined) return;
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    };
    setParam("category", next.category === defaultCategory ? "" : next.category);
    setParam("platform", next.platform);
    setParam("source", next.source);
    setParam("q", next.q.trim());
    setParam("sort", next.sort);
    url.searchParams.delete("feature");
    for (const feature of next.features) url.searchParams.append("feature", feature);
    try { if (url.href !== location.href) history.replaceState(history.state, "", url); }
    catch { /* Safari blocks rapid updates. The filters still apply. */ }
  }

  function updatePreferences(nextSort: string, all: boolean) {
    if (all && !showAll) track({ kind: "showAll" });
    setSort(nextSort);
    setShowAll(all);
    setLimit(pageSize);
    syncUrl({ sort: nextSort });
    try { localStorage.setItem(preferenceKey, JSON.stringify({ sort: nextSort, showAll: all })); }
    catch { /* Keep preferences for this visit. */ }
  }

  function showApp(id: string) {
    const url = new URL(location.href);
    if (id) {
      url.searchParams.set("app", id);
      history.pushState({ sleeveDetail: true }, "", url);
    } else if (history.state?.sleeveDetail) {
      history.back();
    } else {
      url.searchParams.delete("app"); history.replaceState(null, "", url);
    }
    setDetail(id);
  }
  function openListing(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showApp(id);
  }
  function toggleSave(id: string) {
    const next = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem("sleeve-index:saved", JSON.stringify(next)); } catch { /* Keep session bookmarks usable. */ }
  }
  function clearFilters(keepQuery = false) {
    setCategory(defaultCategory); setPlatform(""); setSource(""); setFeatures([]); setLimit(pageSize);
    if (!keepQuery) setQuery("");
    syncUrl({ category: defaultCategory, platform: "", source: "", features: [], ...(keepQuery ? {} : { q: "" }) });
  }
  function jump() { section.current?.scrollIntoView({ block: "start" }); }
  function updateSearch(value: string) {
    typed.current = true;
    setQuery(value);
    setLimit(pageSize);
    syncUrl({ q: value });
  }
  function navigate(onlySaved: boolean) {
    clearFilters(); setShowFeatures(false); setSavedOnly(onlySaved); jump();
  }
  // Next.js keeps this page's filters when a link points to the page itself.
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (isForksPage || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(false);
    window.scrollTo(0, 0);
  }
  const pool = savedOnly ? apps : baseApps;
  const sources = [...new Set(pool.flatMap(a => a.sources))].sort((a,b) => a.localeCompare(b));
  const featureOptions = [...new Set(pool.flatMap(app => app.features ?? []))].sort();
  const matchesText = matchQuery(query);
  const shelf = savedOnly ? pool.filter(app => saved.includes(app.id)) : pool;
  const candidates = category === defaultCategory ? shelf : shelf.filter(app => app.categories.includes(category));
  const { matches, platformCounts, sourceCounts, featureCounts } = filterApps(candidates, platform, source, features, query);
  const filtered = sort ? matches : discover(matches);
  const term = normalize(query);
  const searching = !!term;
  if (!sort && searching) {
    filtered.sort((a, b) => Number(normalize(b.name) === term) - Number(normalize(a.name) === term));
  }
  const hiddenMatches = searching && !filtered.length
    ? shelf.filter(matchesText) : [];
  const otherMatches = searching && !savedOnly && !filtered.length && !hiddenMatches.length
    ? (isForksPage ? mainApps : forkApps).filter(matchesText) : [];
  const otherPath = isForksPage ? "/" : "/bitchord-forks";
  const otherLabel = isForksPage ? "the main directory" : "BitChord Forks";
  if (sort === "GitHub stars") filtered.sort(byStars);
  if (sort === "Last release") filtered.sort((a, b) => (releaseDate(b) ?? "").localeCompare(releaseDate(a) ?? "") || byStars(a, b));
  if (sort === "Newly added") filtered.sort(byAdded);
  if (sort === "Name A–Z") filtered.sort(byName);
  if (sort === "Name Z–A") filtered.sort((a, b) => byName(b, a));
  const hasFilters = category !== defaultCategory || !!platform || !!source || !!query || features.length > 0;
  const active = apps.find(app => app.id === detail);
  const seenPage = useRef(false);
  const seenDetail = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!seenPage.current) trackPage();
    seenPage.current = true;
  }, []);
  useEffect(() => {
    if (active && active.id !== seenDetail.current) track({ kind: "view", id: active.id });
    seenDetail.current = active?.id;
  }, [active]);
  // Count catalog gaps independently of active filters and the current directory.
  const emptySearch = !filtered.length && !apps.some(matchesText);
  const lastSearch = useRef("");
  useEffect(() => {
    if (savedOnly || term.length < 2) { lastSearch.current = ""; return; }
    // A search opened from a link is not a new search.
    if (!typed.current || lastSearch.current === term) return;
    const timer = window.setTimeout(() => {
      lastSearch.current = term;
      track({ kind: "search", term, empty: emptySearch });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [term, savedOnly, emptySearch]);
  const projectIsGitHub = active && new URL(active.url).hostname === "github.com";
  const website = active?.website ?? (active && !projectIsGitHub ? active.url : undefined);
  const repoUrl = active && githubUrl(active);
  const visible = showAll ? filtered : filtered.slice(0, limit);
  const countLabel = savedOnly ? "saved app" : isForksPage ? "open-source fork" : "open-source music app";
  const colorFor = (a: Listing) => featuredColors[a.id] ?? colors[apps.indexOf(a) % colors.length];

  return <>
    <a className="skip" href="#directory">Skip to directory</a>
    {!process.env.SIDEFIND_API && <Analytics />}
    <header className="topbar"><div className="wrap nav-inner">
      <Link prefetch={false} href="/" className="wordmark" aria-label="Sidefind home" onClick={goHome}><RecordMark />Sidefind</Link>
      <nav aria-label="Main navigation" className={isForksPage ? "forks-nav" : undefined}>
        {isForksPage
          ? <Link prefetch={false} href="/" className="nav-link">Directory</Link>
          : <button className={`nav-link ${!savedOnly ? "current" : ""}`} onClick={() => navigate(false)}>Directory</button>}
        {isForksPage
          ? <button className={`nav-link ${!savedOnly ? "current" : ""}`} onClick={() => navigate(false)}>
              BitChord Forks<span>{forkApps.length}</span>
            </button>
          : <Link prefetch={false} href="/bitchord-forks" className="nav-link">
              BitChord Forks<span>{forkApps.length}</span>
            </Link>}
        <button className={`nav-link saved-nav ${savedOnly ? "current" : ""}`} onClick={() => navigate(true)}>
          <Bookmark size={17} />Saved{saved.length > 0 && <span>{saved.length}</span>}
        </button>
        <button className="dark-btn suggest-top" onClick={() => setSuggest(true)}><Plus size={16} />Suggest<span className="nav-hide-sm"> an app</span></button>
        <div className="nav-socials">
          {supportUrl && <a href={supportUrl} target="_blank" rel="noreferrer" onClick={() => track({ kind: "support", placement: "header" })} className="nav-support" aria-label="Support Sidefind" title="Support Sidefind">
            <Heart size={18} aria-hidden="true" />
          </a>}
          <a href="https://github.com/SC136/sidefind" target="_blank" rel="noreferrer" className="nav-github" aria-label="Sidefind GitHub repository" title="GitHub repository">
            <GitHubMark />
          </a>
          <DiscordLink placement="header" className="nav-discord" />
        </div>
      </nav>
    </div></header>
    <main className="directory wrap" id="directory" ref={section} aria-labelledby="directory-title">
      <div className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            {savedOnly ? <Bookmark size={17}/> : isForksPage ? <GitFork size={17}/> : <AudioLines size={17}/>}
            {shelf.length} {countLabel}{shelf.length === 1 ? "" : "s"}
          </div>
          <h1 id="directory-title">{savedOnly ? <>Saved <em>apps.</em></> :
            isForksPage ? <>BitChord <em>forks.</em></> : <>Play it <em>your way.</em></>}</h1>
          {isForksPage && !savedOnly && upstreamBitChord && <div className="upstream">
            <a href="?app=bitchord" onClick={e => openListing(e, upstreamBitChord.id)}>Original BitChord</a>
            <a href={upstreamBitChord.url} target="_blank" rel="noreferrer">GitHub <ExternalLink size={13}/></a>
          </div>}
        </div>
        <form className="searchbox" role="search" aria-label="Search apps" onSubmit={event => event.preventDefault()}>
          <Search size={20} aria-hidden="true" />
          <input ref={directorySearch} aria-label="Search apps"
            placeholder={savedOnly ? "Search saved apps" : isForksPage ? "Search BitChord forks" : "Search apps or services"}
            value={query} onChange={event => updateSearch(event.target.value)} />
          {query ? <button type="button" aria-label="Clear search" onClick={() => { updateSearch(""); directorySearch.current?.focus(); }}>
            <X size={16} aria-hidden="true" />
          </button> : <kbd aria-hidden="true">/</kbd>}
        </form>
      </div>
      <section aria-label="Directory results">
        <div className="category-bar" aria-label="Categories">
          {isForksPage && <Link prefetch={false} href="/#directory" className="category-link">
            <ArrowLeft size={16} aria-hidden="true" />All apps<span>{mainApps.length}</span>
          </Link>}
          {activeCategories.map(({ name, icon: Icon }) => <button type="button" key={name} aria-pressed={name === category}
            onClick={() => { setCategory(name); setLimit(pageSize); syncUrl({ category: name }); }}><Icon size={16} />{name}</button>)}
          {!isForksPage && <Link prefetch={false} href="/bitchord-forks#directory" className="category-link">
            <GitFork size={16} aria-hidden="true" />BitChord Forks<span>{forkApps.length}</span>
          </Link>}
        </div>
        <div className="filter-row"><div className="filters">
          <SelectFilter label="All platforms" counts={platformCounts} value={platform} set={v => { setPlatform(v); setLimit(pageSize); syncUrl({ platform: v }); }} options={allPlatforms} icon={<MonitorSmartphone size={16} />} />
          <SelectFilter label="All sources" counts={sourceCounts} value={source} set={v => { setSource(v); setLimit(pageSize); syncUrl({ source: v }); }} options={sources} icon={<Layers size={16} />} />
          <button className="select-control feature-toggle" aria-expanded={showFeatures} aria-controls="feature-options"
            onClick={() => setShowFeatures(!showFeatures)}>
            <SlidersHorizontal size={15}/>Features{features.length > 0 && " (" + features.length + ")"}<ChevronDown size={14}/>
          </button>
          {hasFilters && <button className="reset" onClick={() => clearFilters()}>Clear filters</button>}
        </div>
          <div className="sort">
            <span>Sort by</span>
            <SelectFilter label="Discover" ariaLabel="Sort apps" value={sort}
              set={value => updatePreferences(value, showAll)} options={sortOptions}/>
            <strong className="result-count" role="status" aria-atomic="true">
              {filtered.length} {filtered.length === 1 ? "match" : "matches"}
            </strong>
            {filtered.length > pageSize && <button className="size-toggle" onClick={() => updatePreferences(sort, !showAll)}>
              {showAll ? "Show " + pageSize : "Show all"}
            </button>}
          </div>
        </div>
        <div id="feature-options" className="feature-options" hidden={!showFeatures}>
          <div role="group" aria-label="Required features">
            {featureOptions.map(feature => {
              const selected = features.includes(feature);
              const count = featureCounts.get(feature) ?? 0;
              return <button key={feature} aria-pressed={selected} className={!selected && count === 0 ? "is-empty" : undefined} onClick={() => {
                const next = selected ? features.filter(item => item !== feature) : [...features, feature];
                setFeatures(next);
                setLimit(pageSize);
                syncUrl({ features: next });
              }}>{selected ? <Check size={15}/> : <Plus size={15}/>}{feature}<span className="feature-count">({count})</span></button>;
            })}
          </div>
          <p>Matches every selected feature on the same platform. Only documented features are tagged.</p>
        </div>
        <div className="card-grid">
          {visible.map(app => {
            const primaryCategory = app.categories.find(c => c !== bitchordForksCategory && c !== triedAndTested) ?? app.categories[0];
            const CategoryIcon = categories.find(item => item.name === primaryCategory)?.icon ?? Grid2X2;
            const isFork = app.categories.includes(bitchordForksCategory);
            return <article className={`app-card ${colorFor(app)}`} key={app.id}>
              <div className="card-sleeve">
                <div className="card-media">
                  <Art app={app} color={colorFor(app)} />
                  <span className="card-category"><CategoryIcon size={14} aria-hidden="true" />{primaryCategory}</span>
                  {app.categories.includes(triedAndTested) && <span className="card-category tried-badge">
                    <Check size={14} aria-hidden="true" />{triedAndTested}
                  </span>}
                  {!app.categories.includes(triedAndTested) && isFork && <span className="card-category tried-badge">
                    <GitFork size={14} aria-hidden="true" />BitChord Fork
                  </span>}
                </div>
                <button className="circle-button save" aria-label={`${saved.includes(app.id) ? "Unsave" : "Save"} ${app.name}`} aria-pressed={saved.includes(app.id)}
                  onClick={() => toggleSave(app.id)}><Bookmark size={17} fill={saved.includes(app.id) ? "currentColor" : "none"}/></button>
                <div className="card-info">
                  <div className="card-title"><h3><a href={`?app=${encodeURIComponent(app.id)}`}
                    onClick={e => openListing(e, app.id)}>{app.name}</a></h3>
                    <CardRepository app={app} />
                  </div>
                  <p>{app.summary}</p>
                  {app.costNote && <span className="cost-note">{app.costNote}</span>}
                </div>
              </div>
              <div className="card-meta">
                <div><MonitorSmartphone size={15} aria-hidden="true" /><span>{app.platforms.join(" · ")}</span></div>
                <div><Layers size={15} aria-hidden="true" /><span>{app.sources.slice(0,3).join(" · ")}{app.sources.length > 3 ? ` +${app.sources.length - 3}` : ""}</span></div>
                <div><Tag size={15} aria-hidden="true" /><span>{releaseSummary(app)}</span></div>
                {sort === "Newly added" && <div><Calendar size={15} aria-hidden="true" /><span>Added {formatDate(addedDate(app))}</span></div>}
              </div>
            </article>;
          })}
        </div>
        {filtered.length === 0 && <div className="empty"><Headphones size={32}/>
          <h3>{savedOnly && !saved.length ? "Your saved shelf is empty." : hiddenMatches.length
            ? "Your filters hide matching apps." : "No matching apps."}</h3>
          <p>{savedOnly && !saved.length ? "Use the bookmark on an app to keep it here."
            : hiddenMatches.length ? "Keep your search and remove the other filters."
            : otherMatches.length ? `Found ${otherMatches.length} matching ${otherMatches.length === 1 ? "app" : "apps"} in ${otherLabel}.`
            : "Try another search, platform, or source."}</p>
          <div className="empty-actions">
            {otherMatches.length > 0 && <Link prefetch={false} className="dark-btn"
              href={otherPath + (otherMatches.length === 1 ? "?app=" + otherMatches[0].id : "#directory")}>
              {otherMatches.length === 1 ? "View " + otherMatches[0].name : "Browse " + otherLabel}
            </Link>}
            <button className={otherMatches.length ? "outline-btn" : "dark-btn"}
              onClick={() => savedOnly && !saved.length ? navigate(false) : clearFilters(hiddenMatches.length > 0)}>
              {savedOnly && !saved.length ? "Browse the directory" : hiddenMatches.length
                ? `Show ${hiddenMatches.length} ${hiddenMatches.length === 1 ? "match" : "matches"}` : "Clear filters"}
            </button>
            {!savedOnly && (!searching || emptySearch) && <DiscordLink placement="empty" className="outline-btn">Ask on Discord</DiscordLink>}
          </div>
        </div>}
        {visible.length < filtered.length && <div className="load">
          <span role="status">Showing {visible.length} of {filtered.length} apps</span>
          <button className="outline-btn" onClick={() => setLimit(v => v + pageSize)}>
            Show more apps <Plus size={16}/>
          </button>
          <button className="dark-btn" onClick={() => updatePreferences(sort, true)}>Show all {filtered.length} apps</button>
        </div>}
        {!savedOnly && filtered.length > 0 && <aside className="community" id="community" aria-labelledby="community-title">
          <div className="community-art" aria-hidden="true"><RecordMark /><AudioLines /></div>
          <h2 id="community-title">Still looking for a <em>player?</em></h2>
          <p>Share your setup and ask other listeners what they’d recommend.</p>
          <DiscordLink placement="banner" className="dark-btn">Join our Discord server <ExternalLink size={15} aria-hidden="true" /></DiscordLink>
        </aside>}
        {supportUrl && !savedOnly && filtered.length > 0 && <p className="support-line">
          Sidefind is free and has no ads. <a href={supportUrl} onClick={() => track({ kind: "support", placement: "line" })} target="_blank" rel="noreferrer"><Heart size={15} aria-hidden="true" />Help keep it running</a>
        </p>}
      </section>
    </main>
    <footer>
      <div className="wrap">
        <Link prefetch={false} href="/" className="wordmark" onClick={goHome}><RecordMark/>Sidefind</Link>
        <div className="footer-actions">
          <Link prefetch={false} href={isForksPage ? "/" : "/bitchord-forks"}>{isForksPage ? "Main directory" : "BitChord Forks"}</Link>
          <a href="https://github.com/SC136/sidefind" target="_blank" rel="noreferrer">GitHub repository <ExternalLink size={14} aria-hidden="true" /></a>
          {supportUrl && <a href={supportUrl} onClick={() => track({ kind: "support", placement: "footer" })} target="_blank" rel="noreferrer">Support Sidefind <ExternalLink size={14} aria-hidden="true" /></a>}
          <button onClick={() => setSuggest(true)}>Suggest an app <Plus size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <Credits />
      {process.env.NEXT_PUBLIC_SIDEFIND_ANALYTICS === "1" && <ActivityNotice />}
    </footer>
    {active && <Dialog titleId="detail-title" onDismiss={() => showApp("")} className={`detail-dialog ${colorFor(active)}`}>
      <div className="detail-layout">
        <div className="detail-cover">
          <div className="detail-categories">
            {active.categories.map(name => <span key={name} className={name === triedAndTested ? "detail-tested" : undefined}>
              {name === triedAndTested && <Check size={14} aria-hidden="true" />}{name}
            </span>)}
            {active.forkOf && (!active.categories.includes(bitchordForksCategory) || active.forkOf.name !== "BitChord") && <span className="detail-fork">
              <GitFork size={14} aria-hidden="true" />Fork of {active.forkOf.name}
            </span>}
          </div>
          <h2 id="detail-title">{active.name}</h2>
          <Art app={active} color={colorFor(active)} detail />
          {active.github && <div className="detail-caption">
            <span><Star size={15} aria-hidden="true" />{formatStars.format(active.github.stars)} GitHub stars</span>
          </div>}
        </div>
        <div className="detail-body">
          <p>{active.summary}</p>
          <dl className="detail-compatibility">
            <div><dt><MonitorSmartphone size={16} aria-hidden="true" />Platforms</dt>
              <dd>{active.platforms.map(platform => <span key={platform}>{platform}</span>)}</dd></div>
            <div><dt><Layers size={16} aria-hidden="true" />Sources</dt>
              <dd>{active.sources.map(source => <span key={source}>{source}
                {active.sourcePlatforms?.[source] && ` (${active.sourcePlatforms[source].join(", ")})`}
              </span>)}</dd></div>
            {active.features && <div><dt><SlidersHorizontal size={16}/>Features</dt>
              <dd>{active.features.map(feature => <span key={feature}>{feature}
                {active.featurePlatforms?.[feature] && ` (${active.featurePlatforms[feature].join(", ")})`}
              </span>)}</dd></div>}
          </dl>
          <dl className="detail-facts">
            <div><dt>App price</dt><dd>{active.price}</dd></div>
            {active.forkOf && <div><dt>Fork of</dt><dd><a href={active.forkOf.url} target="_blank" rel="noreferrer">{active.forkOf.name}</a></dd></div>}
            <div><dt>Open-source license</dt><dd><a href={active.license.url} target="_blank" rel="noreferrer">{active.license.name}</a></dd></div>
            <div><dt>Account</dt><dd>{active.account}</dd></div>
            <div><dt>Offline listening</dt><dd>{active.offline}</dd></div>
            {active.github?.lastRelease && repoUrl && <div><dt>Last release</dt><dd><a href={`${repoUrl}/releases/tag/${encodeURIComponent(active.github.lastRelease.tag)}`} target="_blank" rel="noreferrer">{active.github.lastRelease.tag}</a> · {formatDate(active.github.lastRelease.date)}</dd></div>}
            <div><dt>Maintenance</dt><dd>{active.maintenance}</dd></div>
          </dl>
          <div className="detail-actions">
            {website && <a href={website} className="dark-btn" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true" />Official website</a>}
            {repoUrl && <a href={repoUrl} onClick={() => track({ kind: "repo", id: active.id })} className={website ? "outline-btn" : "dark-btn"} target="_blank" rel="noreferrer">
              GitHub repository
            </a>}
            {active.sourceUrl && <a href={active.sourceUrl} onClick={() => track({ kind: "repo", id: active.id })} className="outline-btn" target="_blank" rel="noreferrer">Source code</a>}
            {active.id === "bitchord" && !isForksPage && <Link prefetch={false} href="/bitchord-forks" className="outline-btn" onClick={() => setDetail("")}><GitFork size={16} aria-hidden="true" />Browse {forkApps.length} forks</Link>}
            <button className="outline-btn" aria-pressed={saved.includes(active.id)} onClick={() => toggleSave(active.id)}><Bookmark size={16}/>{saved.includes(active.id) ? "Saved" : "Save app"}</button></div>
          <div className="checked">Added {formatDate(addedDate(active))}
            {addedDate(active) !== active.checked && <> · Last checked {formatDate(active.checked)}</>}
            {active.screenshotSource && <> · <a href={active.screenshotSource} target="_blank" rel="noreferrer">Screenshot source</a></>}</div>
        </div>
      </div>
    </Dialog>}
    {suggest && <Suggest close={() => setSuggest(false)} />}
  </>;
}
