import type { NextConfig } from "next";
import path from "path";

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
  /**
   * Next.js dev server (yahan tak ki HMR/static chunks bhi) by default sirf
   * `localhost` se aane wali requests allow karta hai — koi dusra device
   * (tablet, phone) same WiFi par bhi ho, to is laptop ke LAN IP se khola
   * gaya page load to ho jaata hai par HMR/chunks 403 ho jaate hain, aur
   * page silently tuta hua dikhta hai.
   *
   * Yahan sirf hostname chahiye (port/protocol nahi) — Next isi se match
   * karta hai. DHCP se IP kabhi badal sakta hai: `ipconfig getifaddr en0`
   * (Mac) se current LAN IP check karke yahan update karna.
   */
  allowedDevOrigins: ['192.168.18.62'],
  turbopack: {
    root: path.join(__dirname),
  },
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
