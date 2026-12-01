import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import path from "node:path";
export default function config(phase: string): NextConfig {
  return {
    output: "standalone",
    // Preview/dev and production builds can run at the same time safely.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    outputFileTracingRoot: path.join(__dirname, "../.."),
  };
}
