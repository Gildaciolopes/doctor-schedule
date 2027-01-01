import type { MetadataRoute } from "next";

import { INDEXABLE, SITE } from "@/lib/site";

/**
 * Open to every crawler, search and AI alike: showing up in answers is the point.
 * App screens are not listed here on purpose. They carry a noindex tag, which a crawler only sees if it may open them.
 */
export default function robots(): MetadataRoute.Robots {
  if (!INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
