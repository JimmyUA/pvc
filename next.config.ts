import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
const repoName = process.env.GITHUB_REPOSITORY ? `/${process.env.GITHUB_REPOSITORY.split("/")[1]}` : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.GITHUB_REPOSITORY ? repoName : undefined,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
