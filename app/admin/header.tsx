import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function AdminHeader({ section }: { section: "analytics" | "suggestions" }) {
  return (
    <header className="dash-head"><div className="dash-wrap">
      <div className="dash-brand">
        <Link href="/" className="wordmark"><span className="record-mark" aria-hidden="true"><i/></span>Sidefind</Link>
        <span>Admin</span>
      </div>
      <nav className="segments" aria-label="Admin">
        <a href="/admin" aria-current={section === "suggestions" ? "page" : undefined}>Suggestions</a>
        <a href="/admin/analytics" aria-current={section === "analytics" ? "page" : undefined}>Analytics</a>
      </nav>
      <Link className="visit" href="/">View directory <ArrowUpRight size={16}/></Link>
    </div></header>
  );
}
