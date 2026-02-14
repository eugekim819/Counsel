/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Fix for @react-pdf/renderer on server side
      config.resolve.alias.canvas = false;
    }
    return config;
  },
};

export default nextConfig;
