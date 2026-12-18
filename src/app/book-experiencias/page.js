"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import Footer from "@/components/Footer";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Maximize2,
  Minimize2,
  Grid,
  MessageCircle
} from "lucide-react";

const BRAND_LOGO_WHITE_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";

const DEFAULT_BOOK_PAGES = [
  "https://rotaalemdasaguas.com.br/wp-content/uploads/2026/06/1-scaled.jpg"
];

export default function BookExperienciasPage() {
  const [pages, setPages] = useState(DEFAULT_BOOK_PAGES);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);

  useEffect(() => {
    async function loadBook() {
      try {
        const snap = await getDoc(doc(db, "config", "book"));
        if (snap.exists() && Array.isArray(snap.data().pages) && snap.data().pages.length > 0) {
          setPages(snap.data().pages);
        }
      } catch {
        // Mantém fallback padrão
      } finally {
        setLoading(false);
      }
    }
    loadBook();
  }, []);

  const prevPage = useCallback(() => {
    setCurrent((prev) => (prev > 0 ? prev - 1 : pages.length - 1));
  }, [pages.length]);

  const nextPage = useCallback(() => {
    setCurrent((prev) => (prev < pages.length - 1 ? prev + 1 : 0));
  }, [pages.length]);

  useEffect(() => {
    function handleKey(e) {
      if (e.key === "ArrowLeft") prevPage();
      if (e.key === "ArrowRight") nextPage();
      if (e.key === "Escape") setIsFullscreen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [prevPage, nextPage]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      <header className="bg-teal-950 text-white border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-teal-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Início
          </Link>

          <Link href="/" className="shrink-0">
            <img
              src={BRAND_LOGO_WHITE_URL}
              alt="Rota Além das Águas"
              width={153}
              height={112}
              decoding="async"
              className="max-h-12 sm:max-h-14 max-w-[170px] w-auto h-auto object-contain"
            />
          </Link>

          <a
            href="https://wa.me/5564993029190?text=Ol%C3%A1!%20Vi%20o%20Book%20de%20Experi%C3%AAncias%20da%20Rota%20Al%C3%A9m%20das%20%C3%81guas%20e%20quero%20saber%20mais."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Falar com a Rota</span>
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="text-center max-w-2xl mx-auto mb-6">
          <span className="rota-chamada inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-teal-700 text-[11px] uppercase tracking-wider mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Publicação Oficial
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Book Digital de Experiências
          </h1>
          <p className="rota-subchamada text-xs sm:text-sm text-slate-500 mt-1">
            Folheie as páginas abaixo para conhecer todos os roteiros, sabores e atrativos da Rota Além das Águas.
          </p>
        </div>

        <div
          className={
            isFullscreen
              ? "fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between p-4 sm:p-6"
              : "bg-white rounded-3xl border border-slate-200/80 shadow-lg p-3 sm:p-6"
          }
        >
          <div
            className={`flex items-center justify-between gap-3 pb-3 mb-3 border-b ${
              isFullscreen
                ? "border-white/10 text-white"
                : "border-slate-100 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-teal-600 text-white">
                Página {current + 1} de {pages.length}
              </span>
              <span className="rota-subchamada hidden sm:inline text-slate-400">
                Use as setas para folhear
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGrid(!showGrid)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  isFullscreen
                    ? "bg-white/10 hover:bg-white/20 text-white"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                {showGrid ? "Voltar ao Slide" : "Ver Todas"}
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  isFullscreen
                    ? "bg-teal-600 hover:bg-teal-500 text-white"
                    : "bg-teal-50 hover:bg-teal-100 text-teal-800"
                }`}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" /> Fechar
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" /> Ampliar
                  </>
                )}
              </button>
            </div>
          </div>

          {showGrid ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[72vh] overflow-y-auto p-1">
              {pages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setCurrent(idx);
                    setShowGrid(false);
                  }}
                  className={`group relative rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === current
                      ? "border-teal-500 ring-2 ring-teal-500/30"
                      : "border-slate-200 hover:border-teal-400"
                  }`}
                >
                  <img
                    src={optimizeCloudinaryUrl(imgUrl, 480)}
                    alt={`Página ${idx + 1}`}
                    loading="lazy"
                    className="w-full aspect-[16/11] object-cover"
                  />
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[11px] font-bold">
                    Pág. {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="relative flex items-center justify-center flex-1">
              {pages.length > 1 && (
                <button
                  type="button"
                  onClick={prevPage}
                  aria-label="Página anterior"
                  className="absolute left-2 sm:left-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-teal-600 text-slate-800 hover:text-white shadow-lg border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <div className="w-full flex items-center justify-center overflow-hidden rounded-2xl bg-slate-900/5">
                {loading ? (
                  <div className="py-24 text-sm font-bold text-teal-700">
                    Carregando páginas do Book...
                  </div>
                ) : (
                  <img
                    src={optimizeCloudinaryUrl(pages[current], 1200)}
                    alt={`Book Rota Além das Águas - Página ${current + 1}`}
                    className={
                      isFullscreen
                        ? "max-h-[78vh] w-auto max-w-full object-contain rounded-xl shadow-2xl"
                        : "w-full max-h-[72vh] object-contain rounded-xl shadow-sm"
                    }
                  />
                )}
              </div>

              {pages.length > 1 && (
                <button
                  type="button"
                  onClick={nextPage}
                  aria-label="Próxima página"
                  className="absolute right-2 sm:right-4 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-teal-600 text-slate-800 hover:text-white shadow-lg border border-slate-200/80 flex items-center justify-center transition-all cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>
          )}

          {!showGrid && pages.length > 1 && (
            <div className="mt-4 pt-3 border-t border-slate-100/80 flex items-center gap-2 overflow-x-auto pb-1">
              {pages.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrent(idx)}
                  className={`relative shrink-0 w-20 sm:w-24 aspect-[16/11] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === current
                      ? "border-teal-500 scale-105 shadow-sm"
                      : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img
                    src={optimizeCloudinaryUrl(thumb, 320)}
                    alt={`Miniatura ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-white drop-shadow">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {!isFullscreen && <Footer lang="pt" />}
    </div>
  );
}
