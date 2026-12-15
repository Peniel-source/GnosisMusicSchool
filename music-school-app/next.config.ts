import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The day the site was built (YYYY-MM-DD, GMT). Event pages render with
  // this date first so the static HTML and the browser agree, then switch
  // to the visitor's real date (see lib/hooks/use-today.ts).
  env: {
    BUILD_DATE: new Date().toISOString().slice(0, 10),
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // WebP only: AVIF is slow to encode on first request, which made photos
    // appear late (or time out) on phones. WebP at q90 looks just as sharp.
    formats: ["image/webp"],
    // Up to 2048 so large photos stay sharp on retina laptops.
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Next 16 only allows the qualities listed here. Photos use 90 (the default
    // 75, on top of JPEG compression, made them look smeared and blocky).
    qualities: [75, 90],
    minimumCacheTTL: 31536000,
  },
  // Turbopack has a path-resolution bug on Windows when the username contains '#'.
  // It corrupts paths by inserting null bytes at the '#' position.
  // Force webpack until upstream fixes this.
  bundlePagesRouterDependencies: false,
  // output: "standalone",
};

export default nextConfig;
