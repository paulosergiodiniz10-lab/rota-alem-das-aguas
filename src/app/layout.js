import "./globals.css";

export const metadata = {
  metadataBase: new URL("https://rotaalemdasaguas.com.br"),
  title: {
    default: "Rota Além das Águas | Turismo de Experiência em Caldas Novas, Rio Quente e Piracanjuba",
    template: "%s | Rota Além das Águas"
  },
  description:
    "Descubra o que fazer em Caldas Novas, Rio Quente e Piracanjuba além das águas quentes. Roteiro oficial de turismo de experiência, gastronomia, cultura e natureza em Goiás.",
  alternates: {
    canonical: "https://rotaalemdasaguas.com.br",
    languages: {
      "pt-BR": "https://rotaalemdasaguas.com.br",
      "en-US": "https://rotaalemdasaguas.com.br/en"
    }
  },
  robots: {
    index: true,
    follow: true
  },
  verification: {
    google: "COLE_AQUI_O_CODIGO_DA_META_TAG"
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "https://rotaalemdasaguas.com.br",
    siteName: "Rota Além das Águas",
    title: "Rota Além das Águas | Caldas Novas, Rio Quente e Piracanjuba",
    description:
      "Experiências autênticas de gastronomia, cultura, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba, Goiás.",
    images: [
      {
        url: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/LOGO-OFICIAL-ROTA_BCO.fw_.png",
        width: 1200,
        height: 630,
        alt: "Rota Além das Águas - Goiás"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Rota Além das Águas | Caldas Novas, Rio Quente e Piracanjuba",
    description:
      "Turismo de experiência, gastronomia e cultura em Caldas Novas, Rio Quente e Piracanjuba, Goiás."
  },
  icons: {
    icon: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png",
    shortcut: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png",
    apple: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png"
  }
};

export default function RootLayout({ children }) {
  const schemaJsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: "Rota Além das Águas",
    description:
      "Roteiro oficial de turismo de experiência conectando Caldas Novas, Rio Quente e Piracanjuba no Sul de Goiás.",
    url: "https://rotaalemdasaguas.com.br",
    touristType: ["Ecoturismo", "Gastronomia", "Cultura e Arte", "Bem-estar e Natureza"],
    containsPlace: [
      { "@type": "City", name: "Caldas Novas", addressRegion: "GO", addressCountry: "BR" },
      { "@type": "City", name: "Rio Quente", addressRegion: "GO", addressCountry: "BR" },
      { "@type": "City", name: "Piracanjuba", addressRegion: "GO", addressCountry: "BR" }
    ]
  };

  return (
    <html lang="pt-BR">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaJsonLd) }}
        />
      </head>
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
