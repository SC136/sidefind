import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  ...(process.env.SIDEFIND_LOCAL_PREVIEW === "1" ? { devIndicators: false } : {}),
};

export default nextConfig;
