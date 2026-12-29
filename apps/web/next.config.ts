import type { NextConfig } from "next";

const config: NextConfig = {
  // The engine is consumed as TypeScript source
  transpilePackages: ["@readme-studio/engine"],
};

export default config;
