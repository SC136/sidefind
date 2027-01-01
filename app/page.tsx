import Directory from "./directory";
import { getAllApps } from "../lib/catalog";
import { site } from "../lib/site";

// Tells search engines the name to show above results.
const website = { "@context": "https://schema.org", "@type": "WebSite", name: "Sidefind", url: `${site}/` };

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }} />
      <Directory apps={getAllApps()} mode="directory" />
    </>
  );
}
