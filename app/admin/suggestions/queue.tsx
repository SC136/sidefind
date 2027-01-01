"use client";

import { useState } from "react";
import { ArrowDownWideNarrow, ArrowUpRight, Bookmark, Check, CheckCircle2, ChevronDown, CircleMinus,
  Clock3, Inbox, Search, SearchX, X } from "lucide-react";
import { statuses, type Entry, type Status } from "./types";

const filters = ["All", ...statuses] as const;
type Filter = typeof filters[number];
// Server and #suggest-an-app channel ids.
const discordChannel = "594513706055106560/1585594380687769621";
const icons = { All: Inbox, Pending: Clock3, Shortlisted: Bookmark, Added: CheckCircle2, Declined: CircleMinus };
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
});
const time = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit",
});

function Note({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const short = text.replace(/\s+/g, " ").trim();
  const long = short.length > 125 || text.includes("\n");
  return <p className="submission-note">
    {expanded ? text : short.length > 125 ? short.slice(0, 122) + "…" : short}
    {long && <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Less" : "More"}</button>}
  </p>;
}

function ReviewControl({ entry, onSave }: { entry: Entry; onSave: (status: Status) => Promise<void> }) {
  const [value, setValue] = useState(entry.status);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const Icon = icons[value];
  return <div className="review-control">
    <label className="review-picker" data-status={value}>
      <Icon size={15}/>
      <select aria-label={"Review status for " + entry.name} value={value} disabled={saving}
        onChange={event => { setValue(event.target.value as Status); setFailed(false); }}>
        {statuses.map(status => <option key={status}>{status}</option>)}
      </select>
      <ChevronDown size={15}/>
    </label>
    {value !== entry.status && <div className="review-actions">
      <button disabled={saving} onClick={async () => {
        setSaving(true);
        setFailed(false);
        try { await onSave(value); } catch { setFailed(true); } finally { setSaving(false); }
      }}><Check size={14}/>{saving ? "Saving…" : "Save"}</button>
      <button disabled={saving} aria-label="Cancel change" onClick={() => { setValue(entry.status); setFailed(false); }}><X size={16}/></button>
    </div>}
    {failed && <span role="alert">Save failed. Try again.</span>}
  </div>;
}

export default function ReviewQueue({ initial, initialFilter, local }: {
  initial: Entry[]; initialFilter: Filter; local: boolean;
}) {
  const [entries, setEntries] = useState(initial);
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("Pending first");
  const [message, setMessage] = useState("");
  const query = search.trim().toLowerCase();
  const rows = entries.filter(entry => (filter === "All" || entry.status === filter) &&
    [entry.name, entry.url, entry.note].some(field => field?.toLowerCase().includes(query)))
    .sort((a, b) => {
      const recent = Date.parse(b.submittedAt) - Date.parse(a.submittedAt);
      if (sort === "Name A–Z") return a.name.localeCompare(b.name, "en") || recent;
      if (sort === "Oldest first") return -recent;
      if (sort === "Pending first" && a.status !== b.status) {
        if (a.status === "Pending") return -1;
        if (b.status === "Pending") return 1;
      }
      return recent || a.id.localeCompare(b.id);
    });

  async function update(entry: Entry, status: Status) {
    if (!local) {
      const response = await fetch("/admin", {
        method: "POST", body: new URLSearchParams({ id: entry.id, status }), redirect: "error",
      });
      if (response.status !== 204) throw new Error("Review not saved");
    }
    setEntries(current => current.map(row => row.id === entry.id ? { ...row, status } : row));
    setMessage(entry.name + " marked " + status + (local ? " in this preview." : "."));
  }

  return <>
    <div className="queue-counts feature" role="group" aria-label="Filter by review status">
      {filters.map(status => {
        const Icon = icons[status];
        const count = status === "All" ? entries.length : entries.filter(row => row.status === status).length;
        return <button key={status} aria-pressed={filter === status} data-status={status}
          onClick={() => setFilter(status)}>
          <span><Icon size={17}/>{status}</span>
          <b>{count}</b>
        </button>;
      })}
    </div>
    <div className="queue-tools">
      <label className="queue-search"><Search size={18}/>
        <input type="search" aria-label="Search suggestions" placeholder="Search apps, links or notes" value={search}
          onChange={event => setSearch(event.target.value)}/>
      </label>
      <label className="queue-sort"><ArrowDownWideNarrow size={17}/>
        <select aria-label="Sort suggestions" value={sort} onChange={event => setSort(event.target.value)}>
          {["Pending first", "Newest first", "Oldest first", "Name A–Z"].map(order => <option key={order}>{order}</option>)}
        </select><ChevronDown size={16}/>
      </label>
    </div>
    <section className="queue-list" aria-label="App suggestions">
      <div className="queue-labels">
        <span aria-live="polite">{rows.length} {rows.length === 1 ? "suggestion" : "suggestions"}</span>
        <span>Submitted · IST</span><span>Review status</span>
      </div>
      {rows.map(entry => {
        const submitted = new Date(entry.submittedAt);
        return <article key={entry.id} className="submission">
          <div className="submission-info">
            <span aria-hidden="true" className={"sleeve tone-" + (parseInt(entry.id[0], 16) % 5)}>{entry.name[0]}</span>
            <div>
              <h2>{entry.name}</h2>
              {/^https?:\/\//i.test(entry.url) && <a href={entry.url} target="_blank" rel="noopener noreferrer">
                {entry.url.replace(/^https?:\/\//i, "").replace(/\/$/, "")}<ArrowUpRight size={14}/>
              </a>}
              {entry.discord && <a className="from-discord" target="_blank" rel="noopener noreferrer"
                href={`https://discord.com/channels/${discordChannel}/${entry.discord}`}>From Discord<ArrowUpRight size={14}/></a>}
              {entry.note && <Note text={entry.note}/>}
            </div>
          </div>
          <time dateTime={entry.submittedAt}>{date.format(submitted)}<span>{time.format(submitted)} IST</span></time>
          <ReviewControl entry={entry} onSave={status => update(entry, status)}/>
        </article>;
      })}
      {!rows.length && <div className="queue-empty"><SearchX size={28}/>
        <h2>{entries.length ? "No matching suggestions" : "No suggestions yet"}</h2>
        {!!entries.length && <button onClick={() => { setSearch(""); setFilter("All"); }}>Clear filters</button>}
      </div>}
    </section>
    <div role="status">{message && <div className="queue-message">{message}
      <button aria-label="Dismiss" onClick={() => setMessage("")}><X size={16}/></button></div>}</div>
  </>;
}
