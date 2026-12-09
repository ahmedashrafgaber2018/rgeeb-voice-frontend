import type { MetadataRoute } from "next";
import { VOICE_SITE_CONFIG } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/voice/"],
        disallow: ["/dashboard/", "/admin/", "/api/"],
      },
    ],
    sitemap: `${VOICE_SITE_CONFIG.siteUrl}/sitemap.xml`,
    host: VOICE_SITE_CONFIG.siteUrl,
  };
}
