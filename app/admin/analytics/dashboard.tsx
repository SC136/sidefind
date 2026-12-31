"use client";

import { useState, type ReactNode } from "react";
import { AdminHeader } from "../header";
import Link from "next/link";
import { ArrowUpRight, Download, GalleryHorizontalEnd, Globe2, Heart, LayoutPanelTop, ListMusic,
  MousePointer2, PanelBottom, RefreshCw, Search, SearchX, Users, Eye, PanelsTopLeft } from "lucide-react";
import { landingInvite } from "../../../lib/discord.json";
import type { Counts, Report } from "../../../lib/analytics/report";
import type { Traffic } from "../../../lib/analytics/hub";
import { DiscordMark } from "../../discord-mark";
import { GrowthChart, dateLabel, num } from "./chart";

const clock = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const placements = [
  { key: "banner", title: "Community banner", icon: GalleryHorizontalEnd },
  { key: "header", title: "Header icon", icon: LayoutPanelTop },
  { key: "empty", title: "Empty search results", icon: SearchX },
] as const;

function Segments<T extends string | number>({ label, values, active, set }: {
  label: string; values: readonly T[]; active: T; set: (value: T) => void;
}) {
  return <div className="segments" role="group" aria-label={label}>
    {values.map(value => <button key={value} aria-pressed={active === value} onClick={() => set(value)}>
      {typeof value === "number" ? value + " days" : value}</button>)}
  </div>;
}

function Ranking({ counts, names, empty }: { counts: Counts; names?: CountsByName; empty: string }) {
  const [all, setAll] = useState(false);
  const rows = Object.entries(counts).sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  if (!rows.length) return <p className="no-data">{empty}</p>;
  return <>
    <ol className="ranking">
      {rows.slice(0, all ? rows.length : 5).map(([key, n], index) => <li key={key}>
        <span className="position">{String(index + 1).padStart(2, "0")}</span>
        <div><i style={{ width: 100 * n / rows[0][1] + "%" }}/>
          {names?.[key] ? <Link href={"/?app=" + encodeURIComponent(key)} prefetch={false}>{names[key]} <ArrowUpRight size={13}/></Link> :
            <span>{key}</span>}
        </div><b>{num(n)}</b>
      </li>)}
    </ol>
    {rows.length > 5 && <button className="more" onClick={() => setAll(!all)}>{all ? "Show less" : "Show all " + rows.length}</button>}
  </>;
}

function Stat({ label, value, icon, values }: { label: string; value: string; icon: ReactNode; values?: number[] }) {
  const max = Math.max(1, ...values ?? []);
  return <div className="stat">
    <span>{icon}{label}</span><b>{value}</b>
    {values && max > 1 && <div className="spark" aria-hidden="true">{values.map((n, i) =>
      <i key={i} style={{ height: Math.max(2, n * 100 / max) + "%" }}/>)}</div>}
  </div>;
}

function download(report: Report, sample: boolean, traffic?: Traffic | null) {
  const content = ["Activity date (IST),Discord clicks,Invite uses,Searches,No results,App opens,Distinct apps opened,Repo clicks,Show all clicks,Support clicks,Traffic date (" +
    (traffic === undefined ? "IST" : "UTC") + "),Page views,Daily visitors",
    ...report.series.map((d, index) => {
      const activity = d.recorded ? [d.date, d.clicks, d.uses, d.searches, d.empty, d.opens, d.appsOpened, d.repoClicks, d.showAll, d.supportClicks]
        : [d.date, "", "", "", "", "", "", "", "", ""];
      const row = traffic?.series[index];
      const web = traffic === undefined ? [d.date, d.recorded ? d.pages : "", ""] : [row?.day, row?.pageviews, row?.visitors];
      return [...activity, ...web].join(",");
    })].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  link.download = "sidefind-" + (sample ? "sample-" : "") + report.series[0].date + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

type CountsByName = Record<string, string>;
export default function Dashboard({ reports, names, local, sample, now, collecting, traffic }: {
  traffic?: Record<7 | 30, Traffic | null>;
  reports: Record<7 | 30, Report>; names: CountsByName; local: boolean; sample: boolean; now: number; collecting: boolean;
}) {
  const [days, setDays] = useState<7 | 30>(7);
  const [appSort, setAppSort] = useState<"Views" | "Repo clicks">("Views");
  const [searchSort, setSearchSort] = useState<"Popular" | "No results">("Popular");
  const data = reports[days];
  const web = traffic?.[days];
  const series = data.series;
  const latest = data.latest;
  const stale = latest && now - latest.at > 30 * 60000;
  const mixed = local && !sample;
  const coverage = data.covered === days ? "Invite uses per click" : data.covered + " of " + days + " days measured";
  return <div className="insights">
    <AdminHeader section="analytics" />
    <main className="dash-wrap">
      <div className="dash-title">
        <div>
          <h1>Analytics<span>.</span></h1>
          <p>{sample && <strong>Sample data · </strong>}{dateLabel(series[0].date)} – {dateLabel(series[days - 1].date)}, {series[days - 1].date.slice(0, 4)} · {clock.format(now)} IST</p>
        </div>
        <div className="dash-tools">
          <Segments label="Date range" active={days} values={[7, 30] as const} set={setDays}/>
          <button title="Refresh data" aria-label="Refresh data" onClick={() => location.reload()}><RefreshCw size={16}/></button>
          <button disabled={!collecting && !web} onClick={() => download(data, sample, web)} aria-label="Export CSV" title="Export daily totals"><Download size={16}/><span>Export CSV</span></button>
        </div>
      </div>
      {local && <nav className="segments" aria-label="Preview data">
        <Link prefetch={false} aria-current={!sample ? "page" : undefined} href="/admin/analytics">Local data</Link>
        <Link prefetch={false} aria-current={sample ? "page" : undefined} href="/admin/analytics?sample=1">Sample data</Link>
      </nav>}
      {!collecting && <p className="collection-off" role="status"><strong>Interaction tracking is off.</strong> Website traffic is collected separately.</p>}
      <section className="discord-grid" aria-label="Discord referrals">
        <article className="feature">
          <div className="panel-heading">
            <h2><DiscordMark/>Discord growth</h2>
            <span className="sync">{sample ? "Sample data" : latest ? <>
              {stale ? "Last sync " + dateLabel(new Date(latest.at + 19800000).toISOString().slice(0, 10)) : "Synced"}{" "}
              <time dateTime={new Date(latest.at).toISOString()}>{clock.format(latest.at).replace(" ", "\u00a0")}</time>
            </> : "Awaiting sync"}</span>
          </div>
          <div className="metrics">
            <div><span><i className="peach"/>Invite uses</span><b>{num(data.uses)}</b></div>
            <div><span><i/>{mixed ? "Local clicks" : "Discord clicks"}</span><b>{num(data.clicks)}</b></div>
            <div><span>Conversion</span><b>{mixed || data.conversion === null ? "—" : data.conversion.toFixed(1) + "%"}</b></div>
          </div>
          <GrowthChart key={days} series={series}/>
          <div className="feature-note">{mixed
            ? "Conversion is hidden because this preview only counts local clicks."
            : latest && !data.covered && !data.gaps ? "Baseline recorded. Waiting for the next sync."
            : coverage + (data.gaps ? " · Gaps or resets excluded" : " · Forwarded invites can also count")}</div>
        </article>
        <article className="panel placements">
          <div className="panel-heading"><h2>Clicks by placement</h2><MousePointer2 size={19}/></div>
          <div className="places">
            {placements.map(({ key, title, icon: Icon }) => {
              const n = data.placements[key], share = data.clicks ? 100 * n / data.clicks : 0;
              return <div key={key}>
                <div className="placement"><Icon size={17}/>{title}<b>{num(n)}</b><small>{data.clicks ? Math.round(share) + "%" : "—"}</small></div>
                <div className="meter"><i style={{ width: share + "%" }}/></div>
              </div>;
            })}
          </div>
          <div className="invite-summary">
            <div><span>Current invite</span><b>{sample ? "Example invite" : landingInvite}</b></div>
            <div><span>Lifetime uses</span><b>{num(latest?.uses ?? null)}</b></div>
          </div>
        </article>
      </section>
      <section className="traffic">
        <h2>{mixed ? "Local directory traffic" : "Directory traffic"}</h2>
        {web && <p className="traffic-source">Page views, visitors and referrers from Analytics Hub · {dateLabel(web.series[0].day)} – {dateLabel(web.series[days - 1].day)} UTC</p>}
        {web === null && <p className="traffic-source" role="status">Analytics Hub is unavailable. Traffic totals and referrers are hidden.</p>}
        <div className="stats">
          <Stat label="Page views" icon={<Eye size={17}/>} value={num(web === null ? null : web?.pages ?? data.pages)}
            values={web ? web.series.map(d => d.pageviews) : series.map(d => d.pages)}/>
          <Stat label={traffic ? "Visitors" : "Est. visitors"} icon={<Users size={17}/>} value={num(web === null ? null : web?.visitors ?? data.visitors)}/>
          <Stat label="Searches" icon={<Search size={17}/>} value={num(data.searches)} values={series.map(d => d.searches)}/>
          <Stat label="No results" icon={<SearchX size={17}/>} value={num(data.empty)} values={series.map(d => d.empty)}/>
        </div>
        <div className="stats" role="group" aria-label="App discovery">
          <Stat label="App opens" icon={<ListMusic size={17}/>} value={num(data.opens)} values={series.map(d => d.opens)}/>
          <Stat label="Distinct apps opened" icon={<GalleryHorizontalEnd size={17}/>} value={num(data.appsOpened)}/>
          <Stat label="Repo clicks" icon={<MousePointer2 size={17}/>} value={num(data.repoClicks)} values={series.map(d => d.repoClicks)}/>
          <Stat label="Show all clicks" icon={<PanelsTopLeft size={17}/>} value={num(data.showAll)} values={series.map(d => d.showAll)}/>
        </div>
        <h2>Support links</h2>
        <div className="stats" role="group" aria-label="Support link clicks">
          <Stat label="Support clicks" icon={<Heart size={17}/>} value={num(data.supportClicks)} values={series.map(d => d.supportClicks)}/>
          <Stat label="Heart button" icon={<LayoutPanelTop size={17}/>} value={num(data.support.header ?? 0)}/>
          <Stat label="Line under Discord" icon={<GalleryHorizontalEnd size={17}/>} value={num(data.support.line ?? 0)}/>
          <Stat label="Footer link" icon={<PanelBottom size={17}/>} value={num(data.support.footer ?? 0)}/>
        </div>
      </section>
      <section className="breakdowns" aria-label="Rankings">
        <article className="panel"><h2><Globe2/>Referrers</h2>
          <p>{traffic ? "Visitors by source · UTC" : "Page views by source"}</p>
          <Ranking counts={web?.sources ?? data.sources} empty={web === null ? "No reading available." : "No referrers yet."}/>
        </article>
        <article className="panel"><h2><ListMusic/>Apps</h2>
          <Segments label="Rank apps by" values={["Views", "Repo clicks"] as const} active={appSort} set={setAppSort}/>
          <Ranking key={appSort} counts={appSort === "Views" ? data.views : data.repos} names={names}
            empty={appSort === "Views" ? "No app details opened yet." : "No repository clicks yet."}/>
        </article>
        <article className="panel"><h2><PanelsTopLeft/>Search terms</h2>
          <Segments label="Rank searches by" values={["Popular", "No results"] as const} active={searchSort} set={setSearchSort}/>
          <Ranking key={searchSort} counts={searchSort === "Popular" ? data.terms : data.misses}
            empty={searchSort === "Popular" ? "No searches recorded yet." : "No unmatched terms."}/>
        </article>
      </section>
      <details><summary>How these numbers are counted</summary>
        <p>Distinct apps opened counts each app once across the selected period. The CSV counts each day separately. Show all clicks count explicit selections only. Restoring a saved preference adds no clicks. Earlier days have no Show all tracking. Support clicks count visits to Buy Me a Coffee from Sidefind, not donations.</p>
        <p>Interaction counts follow India time. Today is still in progress. Invite uses are increases in the dedicated counter since the last daily reading or the first available baseline. A dash means no reading. Conversion divides observed uses by Discord clicks on sampled days. It can exceed 100% if someone shares the link.</p>
        <p>{traffic ? "Analytics Hub reads Vercel Web Analytics in UTC. Visitors are counted over the selected period." :
          "Local visitor estimates use random browser buckets that expire after 30 days."} App views count detail opens. Searches count after a one second pause, excluding Saved. New searches count as empty only when the entire catalog has no match. Earlier counts can include filtered searches. Sensitive terms are omitted from rankings.</p>
      </details>
    </main>
  </div>;
}
