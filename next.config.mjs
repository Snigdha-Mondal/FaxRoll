/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdfjs-dist ships a canvas peer dep we don't need in the browser worker path
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.alias = {
        ...config.resolve.alias,
        canvas: false,
      };
    }
    return config;
  },
};

export default nextConfig;
