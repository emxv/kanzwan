import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/**
 * Product/banner images are served from whatever object storage provider
 * STORAGE_PUBLIC_URL_* points at (Supabase, R2, S3, ...) — derived from
 * those env vars instead of a hardcoded hostname so next/image optimizes
 * them regardless of provider. See object-storage.ts and .env.example.
 */
function remotePatternFor(publicUrl: string | undefined): RemotePattern[] {
  if (!publicUrl) return [];
  try {
    const url = new URL(publicUrl);
    return [
      {
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        pathname: `${url.pathname.replace(/\/+$/, "")}/**`,
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  turbopack: {
    // Pins the workspace root to this project so Turbopack doesn't walk up
    // looking for a lockfile and pick up an unrelated one further up the tree.
    root: process.cwd(),
  },
  images: {
    remotePatterns: [
      ...remotePatternFor(process.env.STORAGE_PUBLIC_URL_PRODUCTS),
      ...remotePatternFor(process.env.STORAGE_PUBLIC_URL_BANNERS),
    ],
  },
  // A full Content-Security-Policy is deliberately not set here: Next's own
  // hydration payload needs inline <script> execution, which a same-origin-
  // only CSP would block without nonce plumbing. These four are safe to set
  // unconditionally — none of them restrict anything this app actually does.
  // X-Frame-Options is SAMEORIGIN rather than DENY specifically because
  // checkout's Terms/Privacy links now embed those same-origin routes in an
  // <iframe> modal (src/components/info-modal.tsx) instead of navigating
  // away — SAMEORIGIN still fully blocks the cross-origin clickjacking this
  // header exists to prevent, it just also allows the site to frame itself.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
