/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Server-only packages used by API route handlers (never bundled to client).
  serverExternalPackages: ["@prisma/client", "@adaapt/db"],
};

module.exports = nextConfig;
