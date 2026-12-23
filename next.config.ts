import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  outputFileTracingExcludes: { "/*": ["./work/**/*"] },
  ...(process.env.SIDEFIND_LOCAL_PREVIEW === "1" ? { devIndicators: false } : {}),
};

export default nextConfig;
