import { useState } from "react";
import type { Report } from "../../../lib/analytics/report";

const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export function dateLabel(day: string) { return dayLabel.format(new Date(day)); }
export const num = (n: number | null) => n === null ? "—" : n.toLocaleString("en-US");

export function GrowthChart({ series }: Pick<Report, "series">) {
  const [hover, setHover] = useState<number | null>(null);
  const high = Math.max(4, ...series.map(d => Math.max(d.clicks, d.uses ?? 0)));
  const power = 10 ** Math.floor(Math.log10(high / 4));
  const step = Math.ceil(high / 4 / power) * power;
  const pct = (value: number) => value / (step * 4) * 100;
  const x = (i: number) => i * 100 / (series.length - 1);
  const current = hover === null ? undefined : series[hover];
  const keys = ["clicks", "uses"] as const;
  return <div className="growth" role="group" aria-label="Daily Discord clicks and invite uses">
    {[0, 1, 2, 3, 4].map(i => <div className="gridline" key={i} style={{ bottom: i * 25 + "%" }}><span>{num(i * step)}</span></div>)}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="currentColor" stopOpacity=".24"/><stop offset="1" stopColor="currentColor" stopOpacity=".015"/>
      </linearGradient></defs>
      {keys.map(key => {
        let line = "";
        let area = "";
        series.forEach((d, i) => {
          const value = d[key];
          if (!d.recorded || value === null) return;
          const point = x(i) + "," + (100 - pct(value));
          const start = !series[i - 1]?.recorded || series[i - 1][key] === null;
          line += (start ? "M" : "L") + point;
          if (key === "clicks") {
            area += (start ? "M" + x(i) + ",100" : "") + "L" + point;
            if (!series[i + 1]?.recorded) area += "L" + x(i) + ",100Z";
          }
        });
        return <g key={key}>
          {area && <path d={area} fill="url(#wash)" />}
          <path d={line} fill="none" stroke={key === "clicks" ? "var(--mint)" : "var(--peach)"}
            strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        </g>;
      })}
    </svg>
    {series.map((d, i) => {
      const label = dateLabel(d.date);
      const showLabel = series.length === 7 || i % 6 === 0 || i === series.length - 1;
      const compactLabel = i % (series.length === 7 ? 2 : 10) === 0 || i === series.length - 1;
      return <div key={d.date} className="column" style={{ left: x(i) + "%", width: 100 / (series.length - 1) + "%" }}>
        {(showLabel || compactLabel) && <span className={"day-label" + (i === 0 ? " first" : i === series.length - 1 ? " last" : "")
          + (showLabel ? "" : " compact") + (compactLabel ? "" : " dense")}>{label}</span>}
        {keys.map(key => {
          const value = d[key];
          if (!d.recorded || value === null || (series.length > 7 && hover !== i && i !== series.length - 1
            && series[i - 1]?.recorded && series[i + 1]?.recorded)) return null;
          return <i className={key} key={key} style={{ bottom: pct(value) + "%" }} />;
        })}
        <button type="button" disabled={!d.recorded} aria-label={label + (d.recorded
          ? ", " + d.clicks + " clicks, " + (d.uses === null ? "no reading" : d.uses + " invite uses") : ", no data")}
          onFocus={() => setHover(i)} onBlur={() => setHover(null)}
          onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}
          onClick={() => setHover(i)} onKeyDown={e => { if (e.key === "Escape") setHover(null); }}/>
      </div>;
    })}
    {series.filter(d => d.recorded).length < 2 && !current &&
      <div className="waiting">Daily trends appear after two days of tracking.</div>}
    {current && hover !== null && <div className="readout" aria-hidden="true"
      style={{ left: x(hover) + "%", transform: "translateX(-" + x(hover) + "%)" }}>
      <b>{dateLabel(current.date)}</b><span>{num(current.clicks)} clicks</span>
      <span>{current.uses === null ? "No invite data" : num(current.uses) + " uses"}</span>
    </div>}
  </div>;
}
