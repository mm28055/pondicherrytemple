import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,

  async redirects() {
    return [
      // While Pondicherry is the only region, /temples means its temples.
      // When a second region exists, /temples becomes the list of regions.
      { source: "/temples", destination: "/pondicherry", permanent: false },
      // A temple's History page became "The Temple and its Stories" (October 2026).
      { source: "/:region/:temple/history", destination: "/:region/:temple/temple-and-its-stories", permanent: true },
      // Nandhikeswara, spelled so in its addresses too (October 2026): the old ones lead to the new.
      { source: "/:region/nandikeswara/:rest*", destination: "/:region/nandhikeswara/:rest*", permanent: true },
      { source: "/field-notes/:date(\\d{4}-\\d{2}-\\d{2})-nandikeswara-:rest", destination: "/field-notes/:date-nandhikeswara-:rest", permanent: true },
      // Spelled as the second Database Log spells them (October 2026): the old addresses lead to the new.
      { source: "/festivals-and-rituals/adi-masam/:rest*", destination: "/festivals-and-rituals/aadi-masam/:rest*", permanent: true },
      { source: "/festivals-and-rituals/agni-vasantha-thiruvizha/:rest*", destination: "/festivals-and-rituals/agni-vasanta-thiruvizha/:rest*", permanent: true },
      { source: "/:region/goubert-market-vinayaka/:rest*", destination: "/:region/varasiddhi-veeravinayaka/:rest*", permanent: true },
    ];
  },

  // The Thirukalyanam article (December 2026), a page of its own in public/, shown only
  // to those given its address: nothing on the site links to it, and search engines are
  // told to leave it out.
  async rewrites() {
    return [{ source: "/thirukalyanam-cbqtle", destination: "/thirukalyanam-cbqtle/index.html" }];
  },
  async headers() {
    return [{ source: "/thirukalyanam-cbqtle/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/thirukalyanam-cbqtle", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }];
  },

  // Payload's source imports use ".js" endings for TypeScript files.
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      ".cjs": [".cts", ".cjs"],
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return webpackConfig;
  },

  turbopack: { root: path.resolve(dirname) },

  // The local database and the photographs kept on this laptop (.data, 16 GB
  // by 18 November 2026) are never part of the build: tracing them ran it
  // out of memory.
  outputFileTracingExcludes: { "*": [".data/**"] },

  // Building against the local database: fewer parallel workers, so they
  // don't crowd its connections. (With Neon, the default.)
  experimental: process.env.PGLITE_DIR ? { cpus: 2 } : {},
};

// Adds the admin (/admin) and its API (/api) to the site.
export default withPayload(nextConfig, { devBundleServerPackages: false });
