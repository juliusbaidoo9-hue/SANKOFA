import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@sankofa/contracts"],
  poweredByHeader: false,
};

export default nextConfig;
