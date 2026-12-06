/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer }) {
    if (!isServer) {
      // The library's optional external Node solvers are not used by FeedGenio.
      config.resolve.fallback = { ...config.resolve.fallback, fs: false, child_process: false, path: false, os: false };
    }
    return config;
  }
};
module.exports = nextConfig;
