import type { NextConfig } from "next";
import path from "node:path";
import { withPayload } from "@payloadcms/next/withPayload";

const nextConfig: NextConfig = {
  // Pin the workspace root (a stray parent lockfile otherwise confuses Turbopack).
  turbopack: { root: path.resolve(".") },
  // The flyer route reads its fonts from disk at request time.
  outputFileTracingIncludes: { "/flyer/*": ["./lib/flyer/fonts/**/*"] },
};

export default withPayload(nextConfig);
