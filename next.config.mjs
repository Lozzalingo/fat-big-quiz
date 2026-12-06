import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.googletagmanager.com https://www.google-analytics.com https://analytics.laurence.computer https://monitor.laurence.computer https://form-builder.laurence.computer",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: https: blob:",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self' https://api.stripe.com https://*.digitaloceanspaces.com https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://region1.google-analytics.com https://auth.laurence.computer https://analytics.laurence.computer https://monitor.laurence.computer https://form-builder.laurence.computer wss: ws:",
              "frame-src 'self' https://js.stripe.com https://form-builder.laurence.computer",
              "object-src 'none'",
              "base-uri 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/terms-and-conditions',
        destination: '/terms',
        permanent: true,
      },
      {
        source: '/privacy-policy',
        destination: '/privacy',
        permanent: true,
      },
      {
        source: '/product/easy-printable-confectionery-picture-quiz-pack-easy-difficulty-level',
        destination: '/blog/40-funny-pub-quiz-questions',
        permanent: true,
      },
    ];
  },
  async rewrites() {
    // Events Manager compat API: the embedded booking form calls /em/api/*
    // on this domain and Next proxies to the centralised service.
    return [
      {
        source: '/em/api/:path*',
        destination:
          'https://event-manager.laurence.computer/api/compat/:path*?site=fat-big-quiz',
      },
    ];
  },
  // Set to workspace root so standalone traces node_modules from the monorepo
  outputFileTracingRoot: path.join(__dirname, '../'),
  webpack: (config, { dev }) => {
    if (dev) {
      config.cache = false;
    }
    // Resolve @lozzalingo/storage/client subpath (file: protocol breaks exports map in Node 20)
    config.resolve.alias = {
      ...config.resolve.alias,
      '@lozzalingo/storage/client': path.resolve(__dirname, 'packages/storage/client/index.js'),
    };
    return config;
  },
  transpilePackages: [
    '@lozzalingo/analytics',
    '@lozzalingo/config',
    '@lozzalingo/email',
    '@lozzalingo/calendar',
    '@lozzalingo/events-ui',
    '@lozzalingo/booking-form',
    '@lozzalingo/logging',
    '@lozzalingo/merchandise',
    '@lozzalingo/ops',
    '@lozzalingo/orders',
    '@lozzalingo/settings',
    '@lozzalingo/subscribers',
  ],
  eslint: {
    // Lint is also enforced in CI before build. Errors block, warnings pass.
    ignoreDuringBuilds: false,
  },
  typescript: {
    // Type errors block the build. Upstream events-ui errors fixed 28 Jul 2026.
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3001',
        pathname: '/server/images/**',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: 'aitshirts-laurence-dot-computer.sfo3.cdn.digitaloceanspaces.com',
      },
    ],
  },
};

export default nextConfig;
