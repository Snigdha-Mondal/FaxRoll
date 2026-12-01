import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist ships a canvas peer dep we don't need in the browser worker path
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // pdfjs-dist uses a canvas optional dep on Node only
      config.resolve.alias = {
        ...config.resolve.alias,
        canvas: false,
      };
    }
    return config;
  },
};

export default nextConfig;
