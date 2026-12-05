"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_PARTNERS, DEFAULT_SLIDES } from "@/lib/defaultData";
import { trackClick } from "@/lib/tracking";
import HeroHeader from "./HeroHeader";
import Footer from "./Footer";
import {
  Search,
  MapPin,
  MessageCircle,
  Play,
  Instagram,
  ExternalLink,
  Compass,
  Sparkles,
  HeartHandshake,
  Navigation,
  X
} from "lucide-react";

export default function HomeClient({ lang = "pt" }) {
  const isEn = lang === "en";
  const [slides, setSlides] = useState(DEFAULT_SLIDES);
  const [partners, setPartners] = useState(DEFAULT_PARTNERS);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [videoModal, setVideoModal] = useState(null);

  useEffect(() => {
    async function loadContent() {
      try {
        const slidesSnap = await getDocs(
          query(collection(db, "slides"), orderBy("order", "asc"))
        );
        if (!slidesSnap.empty) {
          setSlides(slidesSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }

        const partnersSnap = await getDocs(
          query(collection(db, "experiencias"), orderBy("order", "asc"))
        );
        if (!partnersSnap.empty) {
          setPartners(partnersSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch {
        // Mantém fallback padrão caso Firestore esteja vazio inicialmente
      }
    }
    loadContent();
  }, []);

  const activePartners = useMemo(
    () => partners.filter((p) => p.active !== false),
    [partners]
  );

  const categories = useMemo(() => {
    const set = new Set();
    activePartners.forEach((p) => {
      const cat = isEn ? p.categoryEn || p.categoryPt : p.categoryPt;
      if (cat) set.add(cat);
    });
    return ["ALL", ...Array.from(set)];
  }, [activePartners, isEn]);

  const filteredPartners = useMemo(() => {
    return activePartners.filter((p) => {
      const name = (isEn ? p.nameEn || p.namePt : p.namePt) || "";
      const desc = (isEn ? p.shortDescEn || p.shortDescPt : p.shortDescPt) || "";
      const cat = (isEn ? p.categoryEn || p.categoryPt : p.categoryPt) || "";
      const city = p.city || "";

      const matchesCat = selectedCategory === "ALL" || cat === selectedCategory;
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !q ||
        name.toLowerCase().includes(q) ||
        desc.toLowerCase().includes(q) ||
        city.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q);

      return matchesCat && matchesSearch;
    });
  }, [activePartners, selectedCategory, searchTerm, isEn]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <HeroHeader slides={slides} lang={lang} />

      <main className="flex-1">
        {/* Seção Experiências Parceiras */}
        <section id="experiencias" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              {isEn ? "Curated Experiences" : "Roteiro Oficial"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-3">
              {isEn
                ? "Unforgettable Experiences Along the Route"
                : "Experiências Imperdíveis na Rota"}
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              {isEn
                ? "Filter by category or search for flavors, culture, wellness, and attractions in Caldas Novas, Rio Quente, and Piracanjuba."
                : "Filtre por categoria ou pesquise sabores, cultura, bem-estar e atrativos em Caldas Novas, Rio Quente e Piracanjuba."}
            </p>
          </div>

          {/* Barra de Busca + Filtros Mobile-First */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-10">
            <div className="relative flex-1 max-w-md">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isEn
                    ? "Search experience, city or flavor..."
                    : "Buscar experiência, cidade ou sabor..."
                }
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-teal-600 text-white shadow-md shadow-teal-600/25"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-teal-400"
                  }`}
                >
                  {cat === "ALL" ? (isEn ? "All" : "Todas") : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Grid de Cards das Experiências */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredPartners.map((item) => {
              const name = isEn ? item.nameEn || item.namePt : item.namePt;
              const category = isEn
                ? item.categoryEn || item.categoryPt
                : item.categoryPt;
              const shortDesc = isEn
                ? item.shortDescEn || item.shortDescPt
                : item.shortDescPt;
              const detailHref = isEn
                ? `/en/experiencia/${item.slug}`
                : `/experiencia/${item.slug}`;

              return (
                <article
                  key={item.id}
                  className="group bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
                >
                  <Link
                    href={detailHref}
                    onClick={() => trackClick(item.namePt, "Ver Detalhes")}
                    className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 block"
                  >
                    <img
                      src={item.image}
                      alt={name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />

                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-teal-950/80 backdrop-blur-md text-teal-200 text-xs font-bold">
                        {category}
                      </span>
                      {item.city && (
                        <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-medium flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-teal-300" />
                          {item.city}
                        </span>
                      )}
                    </div>

                    {item.video && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          trackClick(item.namePt, "Video");
                          setVideoModal({ title: name, url: item.video });
                        }}
                        aria-label={`Assistir vídeo ${name}`}
                        className="absolute bottom-3.5 right-3.5 w-11 h-11 rounded-full bg-teal-500 hover:bg-teal-400 text-teal-950 flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
                      >
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </button>
                    )}
                  </Link>

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={detailHref} onClick={() => trackClick(item.namePt, "Ver Detalhes")}>
                        <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors mb-2">
                          {name}
                        </h3>
                      </Link>
                      <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 mb-5">
                        {shortDesc}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-2">
                        {item.whatsapp && (
                          <a
                            href={item.whatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackClick(item.namePt, "WhatsApp", true)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp
                          </a>
                        )}
                        <Link
                          href={detailHref}
                          onClick={() => trackClick(item.namePt, "Ver Detalhes")}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-bold transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          {isEn ? "Details" : "Conhecer"}
                        </Link>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                        {item.maps && (
                          <a
                            href={item.maps}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackClick(item.namePt, "Como Chegar", true)}
                            className="inline-flex items-center gap-1 hover:text-teal-700 font-medium"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            {isEn ? "Directions" : "Como chegar"}
                          </a>
                        )}
                        {item.instagram && item.instagram !== "https://www.instagram.com/" && (
                          <a
                            href={item.instagram}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackClick(item.namePt, "Instagram")}
                            className="inline-flex items-center gap-1 hover:text-pink-600 font-medium"
                          >
                            <Instagram className="w-3.5 h-3.5" />
                            Instagram
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Seção Nossa Essência */}
        <section id="nossa-essencia" className="bg-teal-950 text-white py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="bg-white/5 border border-white/10 rounded-3xl p-7 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center mb-4">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-extrabold mb-2">
                  {isEn ? "Beyond the Thermal Waters" : "Além das Águas Termais"}
                </h3>
                <p className="text-sm text-teal-100/85 leading-relaxed">
                  {isEn
                    ? "We reveal the cultural, gastronomic, and natural treasures that make Southern Goiás a complete destination all year round."
                    : "Revelamos os tesouros culturais, gastronômicos e naturais que tornam o Sul de Goiás um destino completo o ano inteiro."}
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-3xl p-7 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center mb-4">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-extrabold mb-2">
                  {isEn ? "Local Artisans & Tradition" : "Tradição e Hospitalidade"}
                </h3>
                <p className="text-sm text-teal-100/85 leading-relaxed">
                  {isEn
                    ? "Every partner on the route is selected for authenticity, family history, and genuine Goianian hospitality."
                    : "Cada empreendimento da rota é selecionado pela autenticidade, história familiar e hospitalidade genuinamente goiana."}
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-3xl p-7 backdrop-blur-sm">
                <div className="w-12 h-12 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-extrabold mb-2">
                  {isEn ? "Direct Connection" : "Conexão Direta sem Intermediários"}
                </h3>
                <p className="text-sm text-teal-100/85 leading-relaxed">
                  {isEn
                    ? "Talk directly with each venue via WhatsApp, check routes on Google Maps, and build your personalized itinerary."
                    : "Fale diretamente com cada estabelecimento pelo WhatsApp, trace rotas no mapa e monte seu roteiro personalizado."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Seção Como Chegar */}
        <section id="como-chegar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase">
                <MapPin className="w-3.5 h-3.5" />
                {isEn ? "Strategic Location" : "Localização Estratégica"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {isEn
                  ? "How to Get to Rota Além das Águas"
                  : "Como Chegar à Rota Além das Águas"}
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                {isEn
                  ? "Located in Southern Goiás, between Goiânia (170 km) and Brasília (300 km), with direct flight access via Caldas Novas Airport (CLV) and paved highways."
                  : "Localizada no Sul de Goiás, a 170 km de Goiânia e 300 km de Brasília, com acesso aéreo pelo Aeroporto de Caldas Novas (CLV) e rodovias duplicadas."}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Caldas+Novas+Goias"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  {isEn ? "Open in Google Maps" : "Abrir no Google Maps"}
                </a>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 h-72 sm:h-80">
              <iframe
                title="Mapa Caldas Novas, Rio Quente e Piracanjuba"
                src="https://www.google.com/maps?q=Caldas+Novas,+GO&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer lang={lang} />

      {/* Modal de Vídeo Vertical 9:16 */}
      {videoModal && (
        <div
          onClick={() => setVideoModal(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm bg-slate-950 rounded-3xl overflow-hidden border border-white/15 shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
              <span className="text-sm font-bold truncate">{videoModal.title}</span>
              <button
                onClick={() => setVideoModal(null)}
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[9/16] bg-black">
              <video
                src={videoModal.url}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
