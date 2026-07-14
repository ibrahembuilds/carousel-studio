import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  outputFileTracingRoot: path.join(__dirname),
  webpack: (config) => {
    // Konva ships a Node build that optionally requires the native "canvas"
    // package; we only use Konva in the browser, so stub it out.
    config.resolve.alias = { ...config.resolve.alias, canvas: false };
    return config;
  },
};

export default nextConfig;
