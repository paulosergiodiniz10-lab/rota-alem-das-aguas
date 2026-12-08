import { DEFAULT_PARTNERS } from "@/lib/defaultData";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import ExperienceDetailClient from "@/components/ExperienceDetailClient";

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug || "";
  const partner = DEFAULT_PARTNERS.find((p) => p.slug === slug);

  const title = partner
    ? `${partner.nameEn || partner.namePt} — ${partner.city}`
    : "Experience | Rota Além das Águas";
  const description = partner
    ? partner.shortDescEn || partner.shortDescPt
    : "Explore official partners of Rota Além das Águas in Goiás, Brazil.";
  const rawImage =
    partner?.image || "https://ldsite.com.br/wp-content/uploads/2026/05/lago-corumba.png";
  const image = optimizeCloudinaryUrl(rawImage, 1200);

  return {
    title,
    description,
    alternates: {
      canonical: `https://rotaalemdasaguas.com.br/en/experiencia/${slug}`,
      languages: {
        "pt-BR": `https://rotaalemdasaguas.com.br/experiencia/${slug}`,
        "en-US": `https://rotaalemdasaguas.com.br/en/experiencia/${slug}`
      }
    },
    openGraph: {
      title,
      description,
      url: `https://rotaalemdasaguas.com.br/en/experiencia/${slug}`,
      images: [{ url: image, width: 1200, height: 800, alt: title }]
    }
  };
}

export default async function EnglishExperiencePage({ params }) {
  const resolvedParams = await params;
  return <ExperienceDetailClient slug={resolvedParams?.slug || ""} lang="en" />;
}
