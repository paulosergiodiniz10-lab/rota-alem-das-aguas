"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_PARTNERS } from "@/lib/defaultData";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { trackClick } from "@/lib/tracking";
import Footer from "@/components/Footer";
import {
  ArrowLeft,
  BookOpen,
  MapPin,
  MessageCircle,
  Navigation,
  ArrowRight,
  Search
} from "lucide-react";

const BRAND_LOGO_WHITE_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";

export default function CatalogoExperienciasPage() {
  const [partners, setPartners] = useState(DEFAULT_PARTNERS);
  const [selectedCity, setSelectedCity] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDocs(
          query(collection(db, "experiencias"), orderBy("order", "asc"))
        );
        if (!snap.empty) {
          setPartners(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch {
        // Fallback padrão
      }
    }
    load();
  }, []);

  const activeList = useMemo(
    () => partners.filter((p) => p.active !== false),
    [partners]
  );

  const cities = useMemo(() => {
    const s = new Set();
    activeList.forEach((p) => p.city && s.add(p.city));
    return ["ALL", ...Array.from(s)];
  }, [activeList]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return activeList.filter((p) => {
      const matchCity = selectedCity === "ALL" || p.city === selectedCity;
      const matchText =
        !q ||
        p.namePt?.toLowerCase().includes(q) ||
        p.categoryPt?.toLowerCase().includes(q) ||
        p.shortDescPt?.toLowerCase().includes(q);
      return matchCity && matchText;
    });
  }, [activeList, selectedCity, search]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-teal-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-teal-200 hover:text-white"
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
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300 hidden sm:inline">
            Catálogo Oficial
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="rota-chamada inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-teal-700 text-xs uppercase mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            Guia Digital Interativo
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
            Catálogo de Experiências
          </h1>
          <p className="rota-subchamada text-slate-600 text-sm sm:text-base">
            Consulte todos os estabelecimentos credenciados da Rota Além das Águas, trace sua rota e fale diretamente pelo WhatsApp.
          </p>
        </div>

        {/* Busca e Filtro por Cidade */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por nome ou categoria..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCity(c)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  selectedCity === c
                    ? "bg-teal-600 text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-teal-400"
                }`}
              >
                {c === "ALL" ? "Todas as Cidades" : c}
              </button>
            ))}
          </div>
        </div>

        {/* Lista Clean Estilo Catálogo (Imagem 3:2 Inteira Sem Cortes) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row items-stretch"
            >
              <Link
                href={`/experiencia/${item.slug}`}
                onClick={() => trackClick(item.namePt, "Saiba Mais")}
                className="w-full sm:w-64 aspect-[3/2] shrink-0 bg-slate-100 block overflow-hidden"
              >
                <img
                  src={optimizeCloudinaryUrl(item.image, 640)}
                  alt={item.namePt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
              </Link>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-teal-700 uppercase mb-1">
                    <span>{item.categoryPt}</span>
                    {item.city && (
                      <span className="inline-flex items-center gap-1 text-slate-400 font-normal normal-case">
                        <MapPin className="w-3 h-3 text-teal-600" />
                        {item.city}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/experiencia/${item.slug}`}
                    onClick={() => trackClick(item.namePt, "Saiba Mais")}
                  >
                    <h2 className="text-base font-bold text-slate-900 hover:text-teal-700 mb-1">
                      {item.namePt}
                    </h2>
                  </Link>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                    {item.shortDescPt}
                  </p>
                </div>

                {/* Botões Leves e Sutis */}
                <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100">
                  <Link
                    href={`/experiencia/${item.slug}`}
                    onClick={() => trackClick(item.namePt, "Saiba Mais")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/70 text-xs font-bold transition-colors"
                  >
                    Saiba Mais
                    <ArrowRight className="w-3 h-3 text-slate-400" />
                  </Link>

                  {item.whatsapp && (
                    <a
                      href={item.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackClick(item.namePt, "WhatsApp", true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50/90 hover:bg-emerald-100/80 text-emerald-700 border border-emerald-200/70 text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      Zap
                    </a>
                  )}

                  {item.maps && (
                    <a
                      href={item.maps}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackClick(item.namePt, "Como Chegar", true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50/80 hover:bg-sky-100 text-sky-600 border border-sky-100/80 text-xs font-bold transition-colors ml-auto"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Mapa
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer lang="pt" />
    </div>
  );
}
