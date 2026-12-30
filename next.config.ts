import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

function getSupabaseConnectSources(): string {
  const sources = new Set(["https://*.supabase.co", "wss://*.supabase.co"]);
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      sources.add(parsed.origin);
      const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
      sources.add(`${wsProtocol}//${parsed.host}`);
    } catch {
      // Ignore invalid URL during config evaluation
    }
  }
  return Array.from(sources).join(" ");
}

function getSupabaseImgSources(): string {
  const sources = new Set(["https://*.supabase.co"]);
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      sources.add(parsed.origin);
    } catch {
      // Ignore invalid URL during config evaluation
    }
  }
  return Array.from(sources).join(" ");
}

const supabaseConnectSrc = getSupabaseConnectSources();
const supabaseImgSrc = getSupabaseImgSources();

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: `default-src 'self'; ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://images.unsplash.com ${supabaseImgSrc}; font-src 'self' data:; connect-src 'self' ${supabaseConnectSrc}; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'`,
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
