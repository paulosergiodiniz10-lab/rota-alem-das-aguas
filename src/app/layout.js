import "./globals.css";

export const metadata = {
  title: "Rota Além das Águas | Caldas Novas, Rio Quente e Piracanjuba",
  description:
    "Descubra experiências autênticas de gastronomia, cultura, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba, Goiás.",
  icons: {
    icon: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png",
    shortcut: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png",
    apple: "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rota-icone-site.fw_.png"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
