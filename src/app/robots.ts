import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Legacy 3rd Space app + APIs aren't part of the Sinop marketing site.
      disallow: ["/api/", "/admin", "/order", "/track", "/usage", "/3rdspace", "/design", "/demo", "/app", "/hq", "/pos", "/login", "/signup"],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
