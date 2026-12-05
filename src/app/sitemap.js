import { DEFAULT_PARTNERS } from "@/lib/defaultData";

export default function sitemap() {
  const baseUrl = "https://rotaalemdasaguas.com.br";
  const now = new Date();

  const staticRoutes = [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/en`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${baseUrl}/rota-catalogo-experiencias`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85
    }
  ];

  const partnerRoutes = DEFAULT_PARTNERS.flatMap((partner) => [
    {
      url: `${baseUrl}/experiencia/${partner.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8
    },
    {
      url: `${baseUrl}/en/experiencia/${partner.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75
    }
  ]);

  return [...staticRoutes, ...partnerRoutes];
}
