import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  metadataBase: new URL("https://rotaalemdasaguas.com.br"),
  title: {
    default: "Rota Além das Águas | Experiências em Caldas Novas, Rio Quente e Piracanjuba",
    template: "%s | Rota Além das Águas"
  },
  description:
    "Descubra experiências autênticas de gastronomia, cultura, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba. Explore roteiros exclusivos em Goiás.",
  keywords: [
    "Rota Além das Águas",
    "Caldas Novas",
    "Rio Quente",
    "Piracanjuba",
    "Turismo Goiás",
    "Gastronomia Caldas Novas",
    "O que fazer em Caldas Novas",
    "Passeios Caldas Novas",
    "Turismo de Experiência"
  ],
  manifest: "/manifest.json",
  icons: {
    icon: "https://ldsite.com.br/wp-content/uploads/2026/05/favicon.fw_.png",
    apple: "https://ldsite.com.br/wp-content/uploads/2026/05/favicon.fw_.png"
  },
  alternates: {
    canonical: "https://rotaalemdasaguas.com.br",
    languages: {
      "pt-BR": "https://rotaalemdasaguas.com.br",
      "en-US": "https://rotaalemdasaguas.com.br/en"
    }
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    alternateLocale: "en_US",
    url: "https://rotaalemdasaguas.com.br",
    siteName: "Rota Além das Águas",
    title: "Rota Além das Águas - Experiências Autênticas em Goiás",
    description:
      "Conecte-se com a natureza, gastronomia, cultura e bem-estar em Caldas Novas, Rio Quente e Piracanjuba.",
    images: [
      {
        url: "https://ldsite.com.br/wp-content/uploads/2026/05/lago-corumba.png",
        width: 1200,
        height: 630,
        alt: "Rota Além das Águas - Caldas Novas, Rio Quente e Piracanjuba"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Rota Além das Águas | Experiências em Goiás",
    description:
      "Gastronomia, cultura, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba.",
    images: ["https://ldsite.com.br/wp-content/uploads/2026/05/lago-corumba.png"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  }
};

export const viewport = {
  themeColor: "#0d9488",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: "Rota Além das Águas",
    description:
      "Roteiro turístico regional conectando experiências de gastronomia, cultura, arte, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba, Goiás.",
    url: "https://rotaalemdasaguas.com.br",
    image: "https://ldsite.com.br/wp-content/uploads/2026/05/lago-corumba.png",
    touristType: ["Gastronomia", "Cultura", "Natureza", "Bem-estar", "Família"],
    containedInPlace: {
      "@type": "AdministrativeArea",
      name: "Goiás, Brasil"
    }
  };

  return (
    <html lang="pt-BR">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${inter.className} bg-slate-50 text-slate-900 antialiased m-0 p-0`}>
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function() {});
                });
              }
            `
          }}
        />
      </body>
    </html>
  );
}
