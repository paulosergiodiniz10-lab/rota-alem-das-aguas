"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_FOOTER_CONFIG } from "@/lib/defaultData";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { Instagram, MapPin, Compass } from "lucide-react";

const FOOTER_CACHE_KEY = "rota_footer_cache_v1";
const FOOTER_LOGO_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";
const DEFAULT_TOP_STRIP_URL =
  "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/rodape-scaled.jpg";

export default function Footer({ lang = "pt", customConfig = null }) {
  const isEn = lang === "en";
  const [cfg, setCfg] = useState(customConfig || DEFAULT_FOOTER_CONFIG);

  useEffect(() => {
    if (customConfig) {
      setCfg((prev) => ({ ...prev, ...customConfig }));
      return;
    }

    try {
      const cachedRaw = localStorage.getItem(FOOTER_CACHE_KEY);
      if (cachedRaw) {
        setCfg((prev) => ({ ...prev, ...JSON.parse(cachedRaw) }));
      }
    } catch {
      // Ignora erro de storage
    }

    async function loadFooter() {
      try {
        const snap = await getDoc(doc(db, "config", "footer"));
        if (snap.exists()) {
          const data = snap.data();
          setCfg((prev) => ({ ...prev, ...data }));
          try {
            localStorage.setItem(FOOTER_CACHE_KEY, JSON.stringify(data));
          } catch {
            // Ignora limite de storage
          }
        }
      } catch {
        // Mantém fallback padrão
      }
    }
    loadFooter();
  }, [customConfig]);

  const baseHome = isEn ? "/en" : "/";
  const rawLogo = cfg.logoUrl || FOOTER_LOGO_URL;
  const logoSrc = rawLogo.includes("hostingersite.com")
    ? FOOTER_LOGO_URL
    : optimizeCloudinaryUrl(rawLogo, 400);
  const topStripSrc = optimizeCloudinaryUrl(
    cfg.topStripUrl || DEFAULT_TOP_STRIP_URL,
    1200
  );

  return (
    <footer className="bg-teal-950 text-teal-100">
      {/* Faixa Quadriculada Oficial no Topo do Rodapé */}
      <div
        className="w-full h-5 sm:h-6 bg-repeat-x bg-center"
        style={{
          backgroundImage: `url('${topStripSrc}')`,
          backgroundSize: "auto 100%"
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          {/* Coluna 1: Logo e Descrição */}
          <div className="space-y-4">
            <img
              src={logoSrc}
              alt="Logo Rota Além das Águas"
              width={153}
              height={112}
              loading="lazy"
              decoding="async"
              className="max-h-20 max-w-[220px] w-auto h-auto object-contain"
            />
            <p className="rota-subchamada text-sm text-teal-200/85 leading-relaxed max-w-sm">
              {isEn ? cfg.descEn || cfg.descPt : cfg.descPt}
            </p>
            <div className="flex items-center gap-2 text-xs text-teal-300 font-bold">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{cfg.citiesText}</span>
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
                  href={baseHome}
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "Home" : "Início"}
                </Link>
              </li>
              <li>
                <Link
                  href={`${baseHome}#experiencias`}
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "Partner Experiences" : "Experiências Parceiras"}
                </Link>
              </li>
              <li>
                <Link
                  href="/book-experiencias"
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "Digital Experience Catalog" : "Catálogo Digital de Experiências"}
                </Link>
              </li>
              <li>
                <Link
                  href={`${baseHome}#como-chegar`}
                  className="hover:text-white transition-colors"
                >
                  {isEn ? "How to Get Here" : "Como Chegar"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Coluna 3: Oficial & Instagram Colorido */}
          <div className="space-y-4">
            <h3 className="text-white font-bold uppercase tracking-wider text-xs">
              {isEn ? cfg.socialTitleEn || cfg.socialTitlePt : cfg.socialTitlePt}
            </h3>
            <p className="rota-subchamada text-sm text-teal-200/85">
              {isEn ? cfg.socialDescEn || cfg.socialDescPt : cfg.socialDescPt}
            </p>
            {cfg.instagramUrl && (
              <a
                href={cfg.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-teal-900/90 hover:bg-teal-800 text-white text-sm font-bold border border-teal-700/50 transition-all shadow-sm"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Instagram className="w-3.5 h-3.5" />
                </span>
                <span>{cfg.instagramHandle}</span>
              </a>
            )}
          </div>
        </div>

        {/* Barra Inferior */}
        <div className="mt-12 pt-6 border-t border-teal-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-teal-300/80">
          <p>
            © {new Date().getFullYear()}{" "}
            {isEn ? cfg.copyrightEn || cfg.copyrightPt : cfg.copyrightPt}
          </p>
          {cfg.devName && (
            <a
              href={cfg.devUrl || "https://ldsite.com.br"}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Desenvolvido por <strong className="text-teal-300">{cfg.devName}</strong>
            </a>
          )}
        </div>
      </div>
    </footer>
  );
}
