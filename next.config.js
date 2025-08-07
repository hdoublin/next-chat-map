/** @type {import('next').NextConfig} */
const nextConfig = {
  // ... due to export static page, we need to disable dynamic routing
  // output: 'export',
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
};

module.exports = nextConfig;
