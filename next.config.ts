import type { NextConfig } from "next";

// Set for the Cloudflare copy, which is plain files. It names the Vercel address that keeps the suggestion form, statistics and admin pages.
const api = process.env.SIDEFIND_API;
// Set on Vercel to send visitors to SIDEFIND_SITE_ORIGIN. Admin pages, the API and files stay put.
const site = process.env.SIDEFIND_FORWARD === "1" && process.env.SIDEFIND_SITE_ORIGIN;
const pages = ["/", "/bitchord-forks"];

const nextConfig: NextConfig = {
  agentRules: false,
  env: {
    SIDEFIND_API: api ?? "",
    // Vercel's free plan counts every file request, so production loads pictures from a free CDN that mirrors this repository.
    PICTURE_CDN: process.env.VERCEL_ENV === "production" ? "https://cdn.jsdelivr.net/gh/SC136/sidefind@main/public" : "",
  },
  // Files named *.server.* need a server, so the Cloudflare copy leaves them out.
  ...(api ? { output: "export" } : { pageExtensions: ["server.tsx", "server.ts", "tsx", "ts"] }),
  ...(site && !api ? {
    // Browsers get a small page that also carries saved apps over. Crawlers and link previews get a normal redirect.
    redirects: async () => pages.map(source => ({
      source, destination: site + source, permanent: true,
      missing: [{ type: "header" as const, key: "sec-fetch-mode", value: "navigate" }],
    })),
    rewrites: async () => ({ beforeFiles: pages.map(source => ({ source, destination: "/moved" })) }),
  } : {}),
  ...(process.env.SIDEFIND_LOCAL_PREVIEW === "1" ? { devIndicators: false } : {}),
};

export default nextConfig;
