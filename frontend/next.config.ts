import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      new URL('https://media.universalparksusa.com/**'),
      new URL('https://res.klook.com/**'),
    ]
  }
};

export default nextConfig;
