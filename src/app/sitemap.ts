import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: "https://ledgerfy.in",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: "https://ledgerfy.in/login",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
