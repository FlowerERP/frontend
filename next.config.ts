import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',

  // Отключаем проверку типов при сборке
  typescript: {
    ignoreBuildErrors: true,
  },

  // Отключаем ESLint при сборке (на всякий случай)
  eslint: {
    ignoreDuringBuilds: true,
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