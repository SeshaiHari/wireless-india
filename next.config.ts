import type { NextConfig } from "next";
import path from "node:path";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  // Pin the workspace root (a stray parent lockfile otherwise confuses Turbopack).
  turbopack: { root: path.resolve(".") },
  // /manage uploads product photos through a server action. Photos are shrunk
  // in the browser first (to ~1600px JPEG), so 4 MB leaves plenty of room
  // while staying under Vercel's 4.5 MB request limit.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default withPayload(nextConfig);
