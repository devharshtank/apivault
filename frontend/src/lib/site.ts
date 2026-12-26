function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  // Vercel sets this to the production domain, also on preview deployments.
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}

/** Public origin of the site, with no trailing slash. Server-side only. */
export const SITE_URL = resolveSiteUrl().replace(/\/+$/, "");

export const SITE_NAME = "PUSHAN";

export const SITE_DESCRIPTION =
  "Build, send and save HTTP requests in your browser. PUSHAN is an online API client with collections, environment variables and searchable history.";
