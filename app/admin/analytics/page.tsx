import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authorize } from "../../../lib/admin";
import { getAllApps } from "../../../lib/catalog";
import { collecting, loadDays, preview } from "../../../lib/analytics/store";
import { report } from "../../../lib/analytics/report";
import { loadTraffic } from "../../../lib/analytics/hub";
import Dashboard from "./dashboard";
import "./dashboard.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics · Sidefind Admin", robots: { index: false, follow: false } };

export default async function Analytics({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const request = await headers();
  // Only the explicit, loopback-bound development launcher enables the local file store.
  const local = preview && !process.env.PLAYERCRATE_ADMIN_SHA256 &&
    /^(127\.0\.0\.1|localhost):3000$/.test(request.get("host") ?? "");
  if (!local && authorize(request)) redirect("/admin?next=analytics");
  const sample = local && (await searchParams).sample === "1";
  const now = new Date().getTime();
  const apps = getAllApps();
  const names = Object.fromEntries(apps.map(app => [app.id, app.name]));
  const featured = ["metrolist", "mornye", "feishin", "bitchord", "fooyin", "vibra", "macamp", "sonicfast"];
  const [rows, traffic] = await Promise.all([
    sample ? (await import("../../../lib/analytics/sample")).exampleDays(now, featured.filter(id => names[id]))
      : collecting ? loadDays(now).catch(() => null) : new Map(),
    preview ? undefined : loadTraffic(),
  ]);
  if (!rows) return <main className="analytics-error"><h2>Analytics unavailable</h2>
    <p>Check the private storage connection. No counts have been estimated.</p>
    <a href="/admin/analytics">Try again</a></main>;
  return <Dashboard reports={{ 7: report(rows, now, 7), 30: report(rows, now, 30) }}
    names={names} local={local} sample={sample} now={now} collecting={collecting} traffic={traffic} />;
}
