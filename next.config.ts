import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone', // Required for Docker multi-stage build (copies .next/standalone)
  experimental: {
    ppr: true,
    clientSegmentCache: true
  }
};

export default nextConfig;
