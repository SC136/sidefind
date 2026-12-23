"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import { DiscordMark } from "./discord-mark";
import Credits from "./credits";
import { enabled, privacySignal, track, trackPage } from "./track";
import { type Placement } from "../lib/analytics/events";
import { invite } from "../lib/discord.json";
import type { Listing } from "../lib/catalog";
import {
  ArrowLeft, AudioLines, Bookmark, Calendar, Check, ChevronDown, Disc3, GitFork, Grid2X2, HardDrive,
  ExternalLink, Headphones, Info, Layers, MonitorSmartphone, Plus, Radio, Search, Server, Star, Tag, X,
} from "lucide-react";

const triedAndTested = "Tried & Tested";
const discordInvite = "https://discord.gg/" + invite;
const discordTitle = "Join our Discord server · Annoyance & Ignorance";
const bitchordForksCategory = "BitChord Forks";
const categories = [
  { name: "All apps", icon: Grid2X2 }, { name: "Streaming clients", icon: Radio },
  { name: "Personal library", icon: HardDrive }, { name: "Self-hosted", icon: Server },
  { name: "Multi-source", icon: Layers },
];
const directoryCategories = [...categories, { name: triedAndTested, icon: Check }];
const showcase = [
  { id: "mornye", caption: "Local files", style: "local", icon: HardDrive },
  { id: "metrolist", caption: "YouTube Music", style: "stream", icon: Radio },
  { id: "feishin", caption: "Self-hosted", style: "server", icon: Server },
];
const showcaseIntervalMs = 5000;
function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => true;
function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}
const getPageHidden = () => document.hidden;
const getServerPageHidden = () => false;
const colors = ["mint", "lilac", "amber", "blue", "coral", "sage"];
const featuredColors: Record<string, string> = { mornye: "peach", metrolist: "lilac", feishin: "sage" };
const allPlatforms = ["Android", "iOS", "Windows", "macOS", "Linux", "Web"];
const normalize = (value: string) => value.trim().toLocaleLowerCase();
const byName = (a: Listing, b: Listing) => a.name.localeCompare(b.name, "en");
const addedDate = (app: Listing) => app.added ?? app.checked;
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
  }
  return <div className={`artwork ${color} ${detail ? "full-art" : ""}`}>
    {app.image
      ? <img className="app-shot" src={app.image} alt={detail ? `${app.name} app screenshot` : ""} loading={detail ? "eager" : "lazy"} decoding="async"
          ref={setOrientation} onLoad={e => setOrientation(e.currentTarget)} />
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
    <p>Sidefind counts app opens, repository clicks, Discord clicks and searches to improve the directory.
      Short search terms can appear in private rankings for up to 35 days. Avoid entering personal details.
      Discord supplies a total invite count. Vercel measures site traffic separately.</p>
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
      const response = await fetch("/api/suggestions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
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

function SelectFilter({ label, ariaLabel = label, value, set, options, icon }: {
  label: string; ariaLabel?: string; value: string; set: (value: string) => void; options: string[]; icon?: ReactNode;
}) {
  return <label className="select-control">{icon}
    <select aria-label={ariaLabel} value={value} onChange={e => set(e.target.value)}>
      <option value="">{label}</option>{options.map(o => <option key={o}>{o}</option>)}
    </select><ChevronDown size={14} aria-hidden="true" />
  </label>;
}

export default function Directory({ apps, mode = "directory" }: { apps: Listing[]; mode?: "directory" | "bitchord-forks" }) {
  const isForksPage = mode === "bitchord-forks";
  const pageSize = isForksPage ? 24 : 9;
  const defaultCategory = isForksPage ? "All forks" : "All apps";
  const [category, setCategory] = useState(defaultCategory);
  const [platform, setPlatform] = useState("");
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [detail, setDetail] = useState("");
  const [suggest, setSuggest] = useState(false);
  const [showcaseId, setShowcaseId] = useState(showcase[0].id);
  const [showcaseHovered, setShowcaseHovered] = useState(false);
  const [showcaseFocused, setShowcaseFocused] = useState(false);
  const lastSlide = useRef(showcase[0].id);
  const remainingMs = useRef(showcaseIntervalMs);
  const section = useRef<HTMLElement>(null);
  const directorySearch = useRef<HTMLInputElement>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const pageHidden = useSyncExternalStore(subscribeVisibility, getPageHidden, getServerPageHidden);
  const showcaseCount = showcase.filter(pick => apps.some(entry => entry.id === pick.id)).length;
  const canAutoPlay = !isForksPage && !reducedMotion && showcaseCount > 1;
  const showcaseActive = canAutoPlay && !showcaseHovered && !showcaseFocused && !pageHidden && !detail && !suggest;

  const forkApps = apps.filter(a => a.categories.includes(bitchordForksCategory));
  const mainApps = apps.filter(a => !a.categories.includes(bitchordForksCategory));
  const baseApps = isForksPage ? forkApps : mainApps;
  const upstreamBitChord = apps.find(a => a.id === "bitchord");
  const activeCategories = isForksPage
    ? [{ name: "All forks", icon: GitFork }, ...categories.slice(1).filter(c => forkApps.some(a => a.categories.includes(c.name)))]
    : directoryCategories;

  useEffect(() => {
    function readSaved() {
      try {
        const value = JSON.parse(localStorage.getItem("sleeve-index:saved") || "[]");
        if (Array.isArray(value)) setSaved(value.filter(id => typeof id === "string" && apps.some(a => a.id === id)));
      } catch { /* Browser storage can be unavailable. */ }
    }
    function readLink() { setDetail(new URL(location.href).searchParams.get("app") || ""); }
    function shortcuts(event: KeyboardEvent) {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !document.querySelector("dialog[open]") &&
          !(event.target instanceof HTMLElement && event.target.closest("input,select,textarea,[contenteditable]"))) {
        event.preventDefault(); directorySearch.current?.focus();
      }
    }
    readSaved(); readLink();
    window.addEventListener("storage", readSaved);
    window.addEventListener("popstate", readLink);
    window.addEventListener("keydown", shortcuts);
    return () => {
      window.removeEventListener("storage", readSaved);
      window.removeEventListener("popstate", readLink);
      window.removeEventListener("keydown", shortcuts);
    };
  }, [apps]);

  useEffect(() => {
    if (lastSlide.current !== showcaseId) {
      lastSlide.current = showcaseId;
      remainingMs.current = showcaseIntervalMs;
    }
    if (!showcaseActive) return;
    const items = showcase.filter(pick => apps.some(entry => entry.id === pick.id));
    if (items.length < 2) return;
    const startedAt = performance.now();
    const timer = window.setTimeout(() => {
      remainingMs.current = showcaseIntervalMs;
      setShowcaseId(current => {
        const index = items.findIndex(item => item.id === current);
        return items[(index + 1) % items.length].id;
      });
    }, Math.max(0, remainingMs.current));
    return () => {
      window.clearTimeout(timer);
      remainingMs.current = Math.max(0, remainingMs.current - (performance.now() - startedAt));
    };
  }, [showcaseActive, showcaseId, apps]);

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
  function clearFilters() {
    setCategory(defaultCategory); setPlatform(""); setSource(""); setQuery(""); setLimit(pageSize);
  }
  function jump() { section.current?.scrollIntoView({ block: "start" }); }
  function updateSearch(value: string) {
    setQuery(value);
    setLimit(pageSize);
  }
  function navigate(onlySaved: boolean, nextCategory = defaultCategory) {
    clearFilters(); setCategory(nextCategory); setSavedOnly(onlySaved); jump();
  }
  const pool = savedOnly ? apps : baseApps;
  const sources = [...new Set(pool.flatMap(a => a.sources))].sort((a,b) => a.localeCompare(b));
  const byStars = (a: Listing, b: Listing) => (b.github?.stars ?? -1) - (a.github?.stars ?? -1) || byName(a, b);
  const ordered = [...pool].sort(byStars);
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matchesFilters = (a: Listing) => (!platform || a.platforms.includes(platform)) &&
    (!source || a.sources.includes(source)) &&
    (!platform || !source || (a.sourcePlatforms?.[source] ?? a.platforms).includes(platform)) &&
    terms.every(term => normalize([a.name, a.summary, a.forkOf?.name ?? "", ...a.categories, ...a.sources, ...a.platforms].join(" ")).includes(term));
  const filtered = ordered.filter(a => (!savedOnly || saved.includes(a.id)) &&
    (category === defaultCategory || a.categories.includes(category)) && matchesFilters(a));
  const matchingForksCount = !isForksPage && !savedOnly && terms.length > 0 ? forkApps.filter(matchesFilters).length : 0;
  if (sort === "Last release") filtered.sort((a, b) => (releaseDate(b) ?? "").localeCompare(releaseDate(a) ?? "") || byStars(a, b));
  if (sort === "Newly added") filtered.sort((a, b) => addedDate(b).localeCompare(addedDate(a)) || byStars(a, b));
  if (sort === "Name A–Z") filtered.sort(byName);
  if (sort === "Name Z–A") filtered.sort((a, b) => byName(b, a));
  const hasFilters = category !== defaultCategory || !!platform || !!source || !!query;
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
  const emptySearch = !filtered.length && !matchingForksCount;
  const lastSearch = useRef("");
  useEffect(() => {
    const term = normalize(query);
    if (savedOnly || term.length < 2) { lastSearch.current = ""; return; }
    if (lastSearch.current === term) return;
    const timer = window.setTimeout(() => {
      lastSearch.current = term;
      track({ kind: "search", term, empty: emptySearch });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [query, savedOnly, emptySearch]);
  const projectIsGitHub = active && new URL(active.url).hostname === "github.com";
  const website = active?.website ?? (active && !projectIsGitHub ? active.url : undefined);
  const repoUrl = active && githubUrl(active);
  const selection = showcase.find(pick => pick.id === showcaseId) ?? showcase[0];
  const featured = apps.find(app => app.id === selection.id);
  const colorFor = (a: Listing) => featuredColors[a.id] ?? colors[apps.indexOf(a) % colors.length];

  return <>
    <a className="skip" href="#directory">Skip to directory</a>
    <Analytics />
    <header className="topbar"><div className="wrap nav-inner">
      <Link href="/" className="wordmark" aria-label="Sidefind home"><RecordMark />Sidefind</Link>
      <nav aria-label="Main navigation" className={isForksPage ? "forks-nav" : undefined}>
        {isForksPage
          ? <Link href="/" className="nav-link">Directory</Link>
          : <button className={`nav-link ${!savedOnly ? "current" : ""}`} onClick={() => navigate(false)}>Directory</button>}
        {isForksPage
          ? <button className={`nav-link ${!savedOnly ? "current" : ""}`} onClick={() => navigate(false)}>
              BitChord Forks<span>{forkApps.length}</span>
            </button>
          : <Link href="/bitchord-forks" className="nav-link">
              BitChord Forks<span>{forkApps.length}</span>
            </Link>}
        <button className={`nav-link saved-nav ${savedOnly ? "current" : ""}`} onClick={() => navigate(true)}>
          <Bookmark size={17} />Saved{saved.length > 0 && <span>{saved.length}</span>}
        </button>
        <button className="dark-btn suggest-top" onClick={() => setSuggest(true)}><Plus size={16} />Suggest<span className="nav-hide-sm"> an app</span></button>
        <div className="nav-socials">
          <a href="https://github.com/SC136/sidefind" target="_blank" rel="noreferrer" className="nav-github" aria-label="Sidefind GitHub repository" title="GitHub repository">
            <GitHubMark />
          </a>
          <DiscordLink placement="header" className="nav-discord" />
        </div>
      </nav>
    </div></header>
    <main>
      {isForksPage ? <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><GitFork size={19} />{forkApps.length} open-source BitChord forks</div>
          <h1 id="hero-title">BitChord<br/><em>forks.</em></h1>
          <p>Community builds, desktop ports, and experimental spins grown from BitChord&apos;s open-source codebase.</p>
          <div className="hero-shortcuts" aria-label="Fork navigation">
            <Link href="/"><ArrowLeft size={15} />All apps directory</Link>
            {activeCategories.slice(1).map(({ name, icon: Icon }) =>
              <button key={name} onClick={() => navigate(false, name)}><Icon size={15} />{name}</button>)}
          </div>
        </div>
        {upstreamBitChord && <div className="hero-showcase" aria-label="Upstream BitChord project">
          <div className="showcase-screen showcase-stream">
            <div className="showcase-copy">
              <span><GitFork size={16} />Upstream original</span>
              <h2>{upstreamBitChord.name}</h2>
              <div className="showcase-actions">
                <a href={`?app=${upstreamBitChord.id}`} onClick={e => openListing(e, upstreamBitChord.id)}><Info size={16} />App details</a>
                <a href={upstreamBitChord.url} target="_blank" rel="noreferrer"><ExternalLink size={15} />GitHub</a>
              </div>
            </div>
            {upstreamBitChord.image && <img src={upstreamBitChord.image} alt={`${upstreamBitChord.name} app screenshot`} fetchPriority="high" />}
          </div>
        </div>}
      </section> : <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><AudioLines size={19} />{baseApps.length} open-source music apps</div>
          <h1 id="hero-title">Play it<br/><em>your way.</em></h1>
          <p>Find a player for your streaming service, your own files, or the music server you run.</p>
          <div className="hero-shortcuts" aria-label="Browse by listening setup">
            {categories.slice(1).map(({ name, icon: Icon }) =>
              <button key={name} onClick={() => navigate(false, name)}><Icon size={15} />{name}</button>)}
            <Link href="/bitchord-forks"><GitFork size={15} />BitChord Forks</Link>
          </div>
        </div>
        {featured && <div className="hero-showcase" aria-label="Featured players"
          data-autoplay={canAutoPlay ? "true" : "false"}
          data-paused={showcaseActive ? "false" : "true"}
          onMouseEnter={() => setShowcaseHovered(true)}
          onMouseLeave={() => setShowcaseHovered(false)}
          onFocus={() => setShowcaseFocused(true)}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setShowcaseFocused(false); }}>
          <div className={`showcase-screen showcase-${selection.style}`}>
            <div className="showcase-copy" key={`copy-${featured.id}`}>
              <span><selection.icon size={16} />{selection.caption}</span>
              <h2>{featured.name}</h2>
              <a href={`?app=${featured.id}`} onClick={e => openListing(e, featured.id)}><Info size={16} />App details</a>
            </div>
            {featured.image && <img key={featured.id} src={featured.image}
              alt={`${featured.name} app screenshot`} fetchPriority={featured.id === showcase[0].id ? "high" : "auto"} />}
          </div>
          <div className="showcase-switch" role="group" aria-label="Choose a featured app">
            {showcase.map(({ id, icon: Icon }) => {
              const app = apps.find(entry => entry.id === id);
              return app && <button key={id} aria-pressed={id === showcaseId} onClick={() => setShowcaseId(id)}>
                <Icon size={17} />{app.name}
              </button>;
            })}
          </div>
        </div>}
      </section>}
      <section className="directory wrap" id="directory" ref={section} aria-labelledby="directory-title">
        <div className="section-title"><h2 id="directory-title">{savedOnly ? "Saved apps" : isForksPage ? "Explore BitChord forks" : "Explore the directory"}</h2>
          <span className="total" aria-live="polite">{filtered.length} {filtered.length === 1 ? "app" : "apps"}</span>
        </div>
        <form className="searchbox" role="search" aria-label="Search apps" onSubmit={event => event.preventDefault()}>
          <Search size={20} aria-hidden="true" />
          <input ref={directorySearch} aria-label="Search apps" placeholder={isForksPage ? "Search BitChord forks, services, or platforms…" : "Search apps, services, or platforms…"} value={query}
            onChange={event => updateSearch(event.target.value)} />
          {query ? <button type="button" aria-label="Clear search" onClick={() => { updateSearch(""); directorySearch.current?.focus(); }}>
            <X size={16} aria-hidden="true" />
          </button> : <kbd aria-hidden="true">/</kbd>}
        </form>
        <div className="category-bar" aria-label="Categories">
          {isForksPage && <Link href="/#directory" className="category-link">
            <ArrowLeft size={16} aria-hidden="true" />All apps<span>{mainApps.length}</span>
          </Link>}
          {activeCategories.map(({ name, icon: Icon }) => <button type="button" key={name} aria-pressed={name === category}
            onClick={() => { setCategory(name); setLimit(pageSize); }}><Icon size={16} />{name}</button>)}
          {!isForksPage && <Link href="/bitchord-forks#directory" className="category-link">
            <GitFork size={16} aria-hidden="true" />BitChord Forks<span>{forkApps.length}</span>
          </Link>}
        </div>
        <div className="filter-row"><div className="filters">
          <SelectFilter label="All platforms" value={platform} set={v => { setPlatform(v); setLimit(pageSize); }} options={allPlatforms} icon={<MonitorSmartphone size={16} />} />
          <SelectFilter label="All sources" value={source} set={v => { setSource(v); setLimit(pageSize); }} options={sources} icon={<Layers size={16} />} />
          {hasFilters && <button className="reset" onClick={clearFilters}>Clear filters</button>}
        </div><div className="sort"><span>Sort by</span><SelectFilter label="GitHub stars" ariaLabel="Sort apps" value={sort}
          set={value => { setSort(value); setLimit(pageSize); }} options={["Last release","Newly added","Name A–Z","Name Z–A"]}/></div></div>
        <div className="card-grid">
          {filtered.slice(0,limit).map(app => {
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
                    <div className="price"><span>{app.price}</span><CardRepository app={app} /></div>
                  </div>
                  <p>{app.summary}</p>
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
          <h3>{savedOnly && !saved.length ? "Your saved shelf is empty." : matchingForksCount > 0 ? "No matching apps in the main directory." : "No matching apps."}</h3>
          <p>{savedOnly && !saved.length
            ? "Use the bookmark on an app to keep it here."
            : matchingForksCount > 0
              ? `Found ${matchingForksCount} matching ${matchingForksCount === 1 ? "app" : "apps"} in BitChord Forks.`
              : "Try another search, platform, or source."}</p>
          <div className="empty-actions">
            {matchingForksCount > 0 && <Link href="/bitchord-forks" className="dark-btn"><GitFork size={16} aria-hidden="true" />Browse BitChord Forks</Link>}
            <button className={matchingForksCount > 0 ? "outline-btn" : "dark-btn"} onClick={() => savedOnly && !saved.length ? navigate(false) : clearFilters()}>
              {savedOnly && !saved.length ? "Browse the directory" : "Clear filters"}
            </button>
            {!savedOnly && !matchingForksCount && <DiscordLink placement="empty" className="outline-btn">Ask on Discord</DiscordLink>}
          </div>
        </div>}
        {filtered.length > limit && <div className="load"><button className="outline-btn" onClick={() => setLimit(v => v + pageSize)}>Show more apps <Plus size={16}/></button></div>}
        {!savedOnly && filtered.length > 0 && <aside className="community" id="community" aria-labelledby="community-title">
          <div className="community-art" aria-hidden="true"><RecordMark /><AudioLines /></div>
          <h2 id="community-title">Still looking for a <em>player?</em></h2>
          <p>Share your setup and ask other listeners what they’d recommend.</p>
          <DiscordLink placement="banner" className="dark-btn">Join our Discord server <ExternalLink size={15} aria-hidden="true" /></DiscordLink>
        </aside>}
      </section>
    </main>
    <footer>
      <div className="wrap">
        <Link href="/" className="wordmark"><RecordMark/>Sidefind</Link>
        <div className="footer-actions">
          <Link href={isForksPage ? "/" : "/bitchord-forks"}>{isForksPage ? "Main directory" : "BitChord Forks"}</Link>
          <a href="https://github.com/SC136/sidefind" target="_blank" rel="noreferrer">GitHub repository <ExternalLink size={14} aria-hidden="true" /></a>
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
          <div className="detail-caption">
            <span><Disc3 size={16} aria-hidden="true" />{active.price}</span>
            {active.github && <span><Star size={15} aria-hidden="true" />{formatStars.format(active.github.stars)} GitHub stars</span>}
          </div>
        </div>
        <div className="detail-body">
          <p>{active.summary}</p>
          <dl className="detail-compatibility">
            <div><dt><MonitorSmartphone size={16} aria-hidden="true" />Platforms</dt>
              <dd>{active.platforms.map(platform => <span key={platform}>{platform}</span>)}</dd></div>
            <div><dt><Layers size={16} aria-hidden="true" />Sources</dt>
              <dd>{active.sources.map(source => <span key={source}>{source}</span>)}</dd></div>
          </dl>
          <dl className="detail-facts">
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
            {active.id === "bitchord" && !isForksPage && <Link href="/bitchord-forks" className="outline-btn" onClick={() => setDetail("")}><GitFork size={16} aria-hidden="true" />Browse {forkApps.length} forks</Link>}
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
