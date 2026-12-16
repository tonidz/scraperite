import type { MetadataRoute } from "next";
import { canonicalOrigin, isIndexableHost } from "@/lib/storefront-seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: await isIndexableHost() ? new URL("/sitemap.xml", canonicalOrigin()).href : undefined,
  };
}
