import type { NextConfig } from "next";

const api = process.env.SHOTFINDER_API ?? "http://127.0.0.1:8100";

const nextConfig: NextConfig = {
  // The browser only talks to Next.js, which passes /api calls to FastAPI.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
};

export default nextConfig;
