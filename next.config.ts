import type { NextConfig } from "next";

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-XSS-Protection', value: '0' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

/**
 * Backend ka base — sirf server-side, browser tak nahi jaata.
 *
 *   BACKEND_URL=https://api.oratrics.in/worksheet
 *
 * Pehle yahan NEXT_PUBLIC_API_URL tha. Dikkat ye thi ki wahi var client me
 * bhi BASE banta tha (src/lib/api.ts), to browser seedha backend se baat
 * karta tha aur neeche wala rewrite bekaar pada rehta tha.
 *
 * Uska nateeja: cookie backend ke domain par set hoti thi, aur src/lib/auth.ts
 * ka `cookies().get('auth_token')` — jo server component me chalta hai — use
 * kabhi dekh hi nahi paata tha. Har page logged-out lagta, bina kisi error ke.
 *
 * Ab do alag var hain: ye server-side, aur NEXT_PUBLIC_API_URL khaali.
 */
const API_URL = (process.env.BACKEND_URL || 'http://localhost:4000/worksheet').replace(/\/$/, '')

const nextConfig: NextConfig = {
  serverExternalPackages: ['mongoose', 'pdf-parse'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'api.iconify.design' },
    ],
  },
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_URL}/api/:path*`,
      },
    ]
  },
};

export default nextConfig;
