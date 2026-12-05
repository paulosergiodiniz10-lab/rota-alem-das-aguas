import Link from "next/link";
import { Instagram, MapPin, Compass } from "lucide-react";

export default function Footer({ lang = "pt" }) {
  const isEn = lang === "en";

  return (
    <footer className="bg-teal-950 text-teal-100 border-t border-teal-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          {/* Coluna 1: Logo e Descrição */}
          <div className="space-y-4">
            <img
              src="https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/LOGO-OFICIAL-ROTA_BCO.fw_.png"
              alt="Logo Rota Além das Águas"
              className="h-20 w-auto object-contain"
            />
            <p className="text-sm text-teal-200/85 leading-relaxed max-w-sm">
              {isEn
                ? "Connecting authentic experiences in gastronomy, culture, wellness, and nature across Caldas Novas, Rio Quente, and Piracanjuba in Goiás."
                : "Conectando experiências autênticas de gastronomia, cultura, bem-estar e natureza em Caldas Novas, Rio Quente e Piracanjuba, Goiás."}
            </p>
            <div className="flex items-center gap-2 text-xs text-teal-300 font-medium">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Caldas Novas • Rio Quente • Piracanjuba — GO</span>
            </div>
          </div>

          {/* Coluna 2: Navegação Rápida */}
          <div className="space-y-3">
            <h3 className="text-white font-bold uppercase tracking-wider text-xs flex items-center gap-2">
              <Compass className="w-4 h-4 text-teal-400" />
              {isEn ? "Explore the Route" : "Explore a Rota"}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href={isEn ? "/en" : "/"}
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "Home" : "Início"}
                </Link>
              </li>
              <li>
                <a href="#experiencias" className="hover:text-white transition-colors">
                  {isEn ? "Partner Experiences" : "Experiências Parceiras"}
                </a>
              </li>
              <li>
                <Link
                  href="/rota-catalogo-experiencias"
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "Digital Experience Catalog" : "Catálogo Digital de Experiências"}
                </Link>
              </li>
              <li>
                <a href="#como-chegar" className="hover:text-white transition-colors">
                  {isEn ? "How to Get Here" : "Como Chegar"}
                </a>
              </li>
            </ul>
          </div>

          {/* Coluna 3: Oficial & Redes */}
          <div className="space-y-4">
            <h3 className="text-white font-bold uppercase tracking-wider text-xs">
              {isEn ? "Official Channel" : "Canal Oficial"}
            </h3>
            <p className="text-sm text-teal-200/85">
              {isEn
                ? "Follow our updates, itineraries, and regional events on Instagram."
                : "Acompanhe novidades, roteiros e eventos da região pelo nosso Instagram oficial."}
            </p>
            <a
              href="https://www.instagram.com/rotaalemdasaguas/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-teal-800/80 hover:bg-teal-700 text-white text-sm font-semibold border border-teal-600/40 transition-all"
            >
              <Instagram className="w-4 h-4 text-teal-300" />
              @rotaalemdasaguas
            </a>
          </div>
        </div>

        {/* Barra Inferior */}
        <div className="mt-12 pt-6 border-t border-teal-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-teal-300/80">
          <p>
            © {new Date().getFullYear()} Rota Além das Águas.{" "}
            {isEn ? "All rights reserved." : "Todos os direitos reservados."}
          </p>
          <a
            href="https://ldsite.com.br"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors font-medium"
          >
            Desenvolvido por <strong className="text-teal-300">LDSITE</strong>
          </a>
        </div>
      </div>
    </footer>
  );
}
