/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          destination: '/index.html',
        },
      ],
    };
  },
  async redirects() {
    return [
      // Legacy PWA redirect — users who installed the old PWA
      {
        source: '/dashboard.html',
        destination: '/dashboard',
        permanent: true,
      },
      // Legacy full HTML dashboard redirect
      {
        source: '/legacy-dashboard.html',
        destination: '/dashboard',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
