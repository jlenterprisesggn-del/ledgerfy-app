import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login"],
        disallow: ["/dashboard", "/onboarding", "/api/", "/i/"],
      },
    ],
    sitemap: "https://ledgerfy.in/sitemap.xml",
    host: "https://ledgerfy.in",
  };
}
