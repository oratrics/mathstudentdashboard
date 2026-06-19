import type { NextConfig } from "next";

const securityHeaders = [
  // Don't let other sites embed our pages (cookie + UI clickjacking defence)
  { key: 'X-Frame-Options', value: 'DENY' },
  // Stop MIME sniffing
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Send referrer only to same-origin
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Block legacy XSS auditor side-effects
  { key: 'X-XSS-Protection', value: '0' },
  // Disable surfaces a worksheet app never needs
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
  // HSTS — only matters when served over https; safe to send always
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ['mongoose', 'pdf-parse', 'cloudinary'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'api.iconify.design' },
    ],
  },
  async headers() {
    return [
      // Apply to every route
      { source: '/(.*)', headers: securityHeaders },
    ];
  },
};

export default nextConfig;
