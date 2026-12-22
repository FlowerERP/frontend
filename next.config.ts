import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',

  // Отключаем проверку типов при сборке
  typescript: {
    ignoreBuildErrors: true,
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;