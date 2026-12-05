import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_PARTNERS } from "@/lib/defaultData";

export const revalidate = 3600; // Atualiza o sitemap a cada 1 hora

export default async function sitemap() {
  const baseUrl = "https://rotaalemdasaguas.com.br";
  const now = new Date();

  const staticRoutes = [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/en`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${baseUrl}/book-experiencias`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85
    },
    {
      url: `${baseUrl}/rota-catalogo-experiencias`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85
    }
  ];

  let partners = DEFAULT_PARTNERS;

  try {
    const snap = await getDocs(collection(db, "experiencias"));
    if (!snap.empty) {
      partners = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.active !== false && p.slug);
    }
  } catch {
    // Mantém fallback DEFAULT_PARTNERS se o Firestore estiver indisponível no build
  }

  const partnerRoutes = partners.flatMap((partner) => [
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
