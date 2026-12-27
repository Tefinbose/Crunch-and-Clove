import type { NextConfig } from "next";

const extraHosts = (process.env.APPROVED_IMAGE_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

const approvedHosts = Array.from(
  new Set(["images.unsplash.com", "res.cloudinary.com", ...extraHosts]),
);

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  images: {
    remotePatterns: approvedHosts.map((hostname) => ({
      protocol: "https",
      hostname,
    })),
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
