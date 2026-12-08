import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone', // <--- Добавить это
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**', // Разрешаем любые https-картинки для удобства на этапе разработки
      },
    ],
  },
};

export default nextConfig;