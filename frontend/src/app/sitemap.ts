import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Public pages only.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/register", "/login"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
