import type { NextConfig } from 'next';

const basePath = process.env.DOCS_BASE_PATH ?? '/docs';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(basePath ? { basePath } : {}),
  serverExternalPackages: ['gray-matter'],
};

export default nextConfig;
