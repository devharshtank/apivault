import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Signed-in pages are not disallowed here: they carry a noindex tag, and a
// crawler has to be able to fetch a page to see that tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
