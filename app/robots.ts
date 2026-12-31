import type { MetadataRoute } from "next";
import { site } from "../lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /admin stays crawlable: its noindex header only works if crawlers can read it.
      disallow: "/api/",
    },
    sitemap: site + "/sitemap.xml",
  };
}
