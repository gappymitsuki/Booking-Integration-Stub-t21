/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@gappy/ui", "@gappy/core", "@gappy/db"],
  reactStrictMode: true,
};

module.exports = nextConfig;
