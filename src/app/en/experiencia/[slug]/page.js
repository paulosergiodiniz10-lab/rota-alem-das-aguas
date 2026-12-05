import { DEFAULT_PARTNERS } from "@/lib/defaultData";
import ExperienceDetailClient from "@/components/ExperienceDetailClient";

export async function generateMetadata({ params }) {
  const partner = DEFAULT_PARTNERS.find((p) => p.slug === params.slug);
  const title = partner
    ? `${partner.nameEn || partner.namePt} — ${partner.city}`
    : "Experience | Rota Além das Águas";
  const description = partner
    ? partner.shortDescEn || partner.shortDescPt
    : "Explore official partners of Rota Além das Águas in Goiás, Brazil.";
  const image =
    partner?.image || "https://ldsite.com.br/wp-content/uploads/2026/05/lago-corumba.png";

  return {
    title,
    description,
    alternates: {
      canonical: `https://rotaalemdasaguas.com.br/en/experiencia/${params.slug}`,
      languages: {
        "pt-BR": `https://rotaalemdasaguas.com.br/experiencia/${params.slug}`,
        "en-US": `https://rotaalemdasaguas.com.br/en/experiencia/${params.slug}`
      }
    },
    openGraph: {
      title,
      description,
      url: `https://rotaalemdasaguas.com.br/en/experiencia/${params.slug}`,
      images: [{ url: image, width: 1080, height: 1350, alt: title }]
    }
  };
}

export default function EnglishExperiencePage({ params }) {
  return <ExperienceDetailClient slug={params.slug} lang="en" />;
}
