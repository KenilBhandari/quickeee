import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // This workspace sits inside a home directory that has its own lockfile;
  // pin the tracing root to the project so builds stay quiet anywhere.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
