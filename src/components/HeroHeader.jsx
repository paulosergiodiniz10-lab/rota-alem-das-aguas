"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";

const HEADER_LOGO_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";

export default function HeroHeader({ slides = [], lang = "pt" }) {
  const [current, setCurrent] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const activeSlides = useMemo(
    () => slides.filter((s) => s && s.active !== false),
    [slides]
  );

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    let intervalId = null;
    const startDelay = setTimeout(() => {
      intervalId = setInterval(() => {
        setCurrent((prev) => (prev + 1) % activeSlides.length);
      }, 6000);
    }, 15000);

    return () => {
      clearTimeout(startDelay);
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeSlides.length]);

  const safeCurrent = current < activeSlides.length ? current : 0;

  const prevSlide = () => {
    setHasInteracted(true);
    setCurrent((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const nextSlide = () => {
    setHasInteracted(true);
    setCurrent((prev) => (prev + 1) % activeSlides.length);
  };

  const goToSlide = (idx) => {
    setHasInteracted(true);
    setCurrent(idx);
  };

  const slide = activeSlides[safeCurrent] || activeSlides[0];

  const badge = lang === "en" ? slide?.badgeEn || slide?.badgePt : slide?.badgePt;
  const title = lang === "en" ? slide?.titleEn || slide?.titlePt : slide?.titlePt;
  const subtitle =
    lang === "en" ? slide?.subtitleEn || slide?.subtitlePt : slide?.subtitlePt;

  const nextIdx = activeSlides.length > 1 ? (safeCurrent + 1) % activeSlides.length : -1;

  return (
    <header className="relative bg-teal-950 text-white overflow-hidden">
      {/* Barra Superior com Logo Oficial e Bandeiras PT / EN */}
      <nav
        aria-label={lang === "en" ? "Primary navigation" : "Navegação principal"}
        className="relative z-30 bg-teal-950 border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-24 sm:h-28 flex items-center justify-between gap-4">
          <Link
            href={lang === "en" ? "/en" : "/"}
            className="flex items-center gap-3 shrink-0 transition-transform hover:scale-105"
            title="Rota Além das Águas"
          >
            <img
              src={HEADER_LOGO_URL}
              alt="Logo Rota Além das Águas"
              width={153}
              height={112}
              decoding="async"
              className="max-h-16 sm:max-h-20 max-w-[190px] sm:max-w-[230px] w-auto h-auto object-contain"
            />
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-teal-100">
            <a href="#experiencias" className="hover:text-white transition-colors">
              {lang === "en" ? "Experiences" : "Experiências"}
            </a>
            <Link
              href="/rota-catalogo-experiencias"
              className="hover:text-white transition-colors"
            >
              {lang === "en" ? "Catalog" : "Catálogo"}
            </Link>
            <a href="#como-chegar" className="hover:text-white transition-colors">
              {lang === "en" ? "How to Get Here" : "Como Chegar"}
            </a>
            <a href="#nossa-essencia" className="hover:text-white transition-colors">
              {lang === "en" ? "Our Essence" : "Nossa Essência"}
            </a>
          </div>

          {/* Seletor de Idiomas */}
          <div className="flex items-center gap-3 sm:gap-4 bg-white/10 px-3.5 py-2 rounded-full border border-white/15">
            <Link
              href="/"
              className={`flex items-center gap-1.5 transition-all hover:scale-110 ${
                lang === "pt" ? "opacity-100 scale-105" : "opacity-60 hover:opacity-100"
              }`}
              title="Português"
            >
              <img
                src="https://flagcdn.com/w40/br.png"
                alt="Brasil"
                width={28}
                height={20}
                className="w-6 sm:w-7 h-auto rounded-[3px] shadow"
              />
              <span className="text-xs font-bold hidden sm:inline">PT</span>
            </Link>
            <span className="w-px h-4 bg-white/20" />
            <Link
              href="/en"
              className={`flex items-center gap-1.5 transition-all hover:scale-110 ${
                lang === "en" ? "opacity-100 scale-105" : "opacity-60 hover:opacity-100"
              }`}
              title="English"
            >
              <img
                src="https://flagcdn.com/w40/us.png"
                alt="USA"
                width={28}
                height={15}
                className="w-6 sm:w-7 h-auto rounded-[3px] shadow"
              />
              <span className="text-xs font-bold hidden sm:inline">EN</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Slider Cinematográfico com Temas */}
      <div className="relative h-[460px] sm:h-[540px] lg:h-[600px] flex items-center justify-center overflow-hidden">
        {activeSlides.map((item, idx) => {
          const isCurrent = idx === safeCurrent;
          const shouldRender = isCurrent || (hasInteracted && idx === nextIdx);
          if (!shouldRender) return null;

          return (
            <div
              key={item.id || idx}
              className={`absolute inset-0 ${
                isCurrent ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              <img
                src={optimizeCloudinaryUrl(item.image, idx === 0 ? 960 : 720)}
                alt={lang === "en" ? item.titleEn || item.titlePt : item.titlePt}
                width={960}
                height={600}
                loading={idx === 0 ? "eager" : "lazy"}
                fetchPriority={idx === 0 ? "high" : "auto"}
                decoding={idx === 0 ? "sync" : "async"}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-teal-950/90 via-slate-900/55 to-teal-950/60" />
            </div>
          );
        })}

        {/* Conteúdo Central do Slide */}
        <div className="relative z-20 max-w-4xl mx-auto px-6 py-12 text-center flex flex-col items-center">
          <div className="min-h-[2.25rem] flex items-center justify-center mb-5">
            {badge && (
              <span className="rota-subchamada px-4 py-1.5 rounded-full bg-teal-900/80 border border-teal-400/40 text-teal-200 text-xs sm:text-sm tracking-wider uppercase inline-flex items-center gap-2 shadow-lg">
                <MapPin className="w-4 h-4 text-teal-300 shrink-0" />
                {badge}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-tight mb-4 drop-shadow-xl line-clamp-2">
            {title}
          </h1>

          <p className="rota-subchamada max-w-2xl text-base sm:text-xl text-teal-50/95 leading-relaxed mb-8 drop-shadow-md line-clamp-2">
            {subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <a
              href="#experiencias"
              className="px-7 py-3.5 rounded-full bg-teal-500 hover:bg-teal-400 text-teal-950 font-bold text-sm sm:text-base transition-all shadow-lg shadow-teal-500/30 hover:-translate-y-0.5"
            >
              {lang === "en" ? "Explore Experiences" : "Explorar Experiências"}
            </a>
            <Link
              href="/rota-catalogo-experiencias"
              className="px-7 py-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-sm sm:text-base transition-all hover:-translate-y-0.5"
            >
              {lang === "en" ? "Digital Catalog" : "Catálogo Digital"}
            </Link>
          </div>
        </div>

        {/* Setas e Bolinhas do Slider */}
        {activeSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Slide anterior"
              className="hidden sm:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/45 hover:bg-teal-600 text-white items-center justify-center border border-white/20 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Próximo slide"
              className="hidden sm:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/45 hover:bg-teal-600 text-white items-center justify-center border border-white/20 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>

            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5">
              {activeSlides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Ir para slide ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === safeCurrent ? "w-8 bg-teal-400" : "w-2.5 bg-white/50 hover:bg-white"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
