"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { collection, getDocs, doc, getDoc, query, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  DEFAULT_PARTNERS,
  DEFAULT_SLIDES,
  DEFAULT_HOME_CONFIG,
  DEFAULT_AGENCIES,
  DEFAULT_SPONSORS,
  DEFAULT_SUPPORTERS
} from "@/lib/defaultData";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { trackClick } from "@/lib/tracking";
import HeroHeader from "./HeroHeader";
import Footer from "./Footer";
import {
  Search,
  MapPin,
  MessageCircle,
  Play,
  Instagram,
  Sparkles,
  Plane,
  ClipboardCheck,
  ArrowRight,
  X
} from "lucide-react";

const CACHE_KEY = "rota_home_cache_v1";
const BRAND_LOGO_WHITE_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";

function getYouTubeEmbedUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|v\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (!match || !match[1]) return null;
  return `https://www.youtube.com/embed/${match[1]}?autoplay=1&rel=0`;
}

export default function HomeClient({ lang = "pt" }) {
  const isEn = lang === "en";
  const [slides, setSlides] = useState(DEFAULT_SLIDES);
  const [partners, setPartners] = useState(DEFAULT_PARTNERS);
  const [homeConfig, setHomeConfig] = useState(DEFAULT_HOME_CONFIG);
  const [agencies, setAgencies] = useState(DEFAULT_AGENCIES);
  const [sponsors, setSponsors] = useState(DEFAULT_SPONSORS);
  const [supporters, setSupporters] = useState(DEFAULT_SUPPORTERS);

  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [videoModal, setVideoModal] = useState(null);
  const [playPromoVideo, setPlayPromoVideo] = useState(false);

  useEffect(() => {
    let cachedSnapshot = null;
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        cachedSnapshot = cached;
        if (cached.slides?.length) setSlides(cached.slides);
        if (cached.partners?.length) setPartners(cached.partners);
        if (cached.homeConfig) setHomeConfig((prev) => ({ ...prev, ...cached.homeConfig }));
        if (cached.agencies?.length) setAgencies(cached.agencies);
        if (cached.sponsors?.length) setSponsors(cached.sponsors);
        if (cached.supporters?.length) setSupporters(cached.supporters);
      }
    } catch {
      // Mantém dados padrão em caso de erro no storage
    }

    let secondaryTimer = null;

    async function loadPrimaryContent() {
      try {
        const [slidesSnap, partnersSnap, cfgSnap] = await Promise.all([
          getDocs(query(collection(db, "slides"), orderBy("order", "asc"))),
          getDocs(collection(db, "experiencias")),
          getDoc(doc(db, "config", "home"))
        ]);

        const nextSlides = !slidesSnap.empty
          ? slidesSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
          : DEFAULT_SLIDES;

        const nextPartners = !partnersSnap.empty
          ? partnersSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
          : DEFAULT_PARTNERS;

        const nextConfig = cfgSnap.exists()
          ? { ...DEFAULT_HOME_CONFIG, ...cfgSnap.data() }
          : DEFAULT_HOME_CONFIG;

        setSlides(nextSlides);
        setPartners(nextPartners);
        setHomeConfig(nextConfig);

        secondaryTimer = setTimeout(async () => {
          try {
            const [agSnap, spSnap, supSnap] = await Promise.all([
              getDocs(collection(db, "agencias")),
              getDocs(collection(db, "patrocinadores")),
              getDocs(collection(db, "apoio"))
            ]);

            const nextAgencies = !agSnap.empty
              ? agSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
              : DEFAULT_AGENCIES;

            const nextSponsors = !spSnap.empty
              ? spSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
              : DEFAULT_SPONSORS;

            const nextSupporters = !supSnap.empty
              ? supSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
              : DEFAULT_SUPPORTERS;

            setAgencies(nextAgencies);
            setSponsors(nextSponsors);
            setSupporters(nextSupporters);

            try {
              localStorage.setItem(
                CACHE_KEY,
                JSON.stringify({
                  slides: nextSlides,
                  partners: nextPartners,
                  homeConfig: nextConfig,
                  agencies: nextAgencies,
                  sponsors: nextSponsors,
                  supporters: nextSupporters
                })
              );
            } catch {
              // Ignora limite de storage
            }
          } catch {
            // Mantém dados secundários atuais
          }
        }, 600);

        if (!cachedSnapshot) {
          try {
            localStorage.setItem(
              CACHE_KEY,
              JSON.stringify({
                slides: nextSlides,
                partners: nextPartners,
                homeConfig: nextConfig,
                agencies: DEFAULT_AGENCIES,
                sponsors: DEFAULT_SPONSORS,
                supporters: DEFAULT_SUPPORTERS
              })
            );
          } catch {
            // Ignora limite de storage
          }
        }
      } catch {
        // Mantém dados atuais
      }
    }

    loadPrimaryContent();

    return () => {
      if (secondaryTimer) clearTimeout(secondaryTimer);
    };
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

  const capitalRoutes = [
    { city: "Goiânia", dist: "170 km", road: "BR 153 / GO 217 / 139 e GO 020" },
    { city: "Brasília", dist: "310 km", road: "BR 040 / GO 010" },
    { city: "Belo Horizonte", dist: "730 km", road: "BR 262 / BR 050" },
    { city: "São Paulo", dist: "831 km", road: "BR 050" }
  ];

  const bookHref =
    homeConfig.bannerCatalogoLink &&
    homeConfig.bannerCatalogoLink !== "/rota-catalogo-experiencias"
      ? homeConfig.bannerCatalogoLink
      : "/book-experiencias";

  const extraBanners = Array.isArray(homeConfig.extraBanners)
    ? homeConfig.extraBanners.filter((b) => b && b.image)
    : [];

  const promoYouTubeEmbed = useMemo(
    () => getYouTubeEmbedUrl(homeConfig.promoVideoUrl),
    [homeConfig.promoVideoUrl]
  );

  const modalYouTubeEmbed = useMemo(
    () => (videoModal ? getYouTubeEmbedUrl(videoModal.url) : null),
    [videoModal]
  );

  const essenciaBadge = isEn
    ? homeConfig.essenciaBadgeEn || "OUR ESSENCE"
    : homeConfig.essenciaBadgePt || "NOSSA ESSÊNCIA";

  const essenciaTitleStart = isEn
    ? homeConfig.essenciaTitleStartEn || "Discover the"
    : homeConfig.essenciaTitleStartPt || "Descubra a";

  const essenciaTitleHighlight = isEn
    ? homeConfig.essenciaTitleHighlightEn || "True Soul"
    : homeConfig.essenciaTitleHighlightPt || "Verdadeira Alma";

  const essenciaTitleEnd = isEn
    ? homeConfig.essenciaTitleEndEn || "of Southern Goiás"
    : homeConfig.essenciaTitleEndPt || "do Sul de Goiás";

  const essenciaP1 = isEn
    ? homeConfig.essenciaP1En ||
      "Rota Além das Águas is an invitation to go far beyond the famous thermal pools. Connecting the charming destinations of Caldas Novas, Piracanjuba, and Rio Quente, we offer a deep journey through the culture, nature, and gastronomy of our region."
    : homeConfig.essenciaP1Pt ||
      "A Rota Além das Águas é um convite para ir muito além das famosas piscinas termais. Conectando os destinos encantadores de Caldas Novas, Piracanjuba e Rio Quente, oferecemos uma jornada profunda pela cultura, naturezas e gastronomia da nossa região.";

  const essenciaP2 = isEn
    ? homeConfig.essenciaP2En ||
      "Our route unites passionate entrepreneurs, welcoming rural properties, and untouched natural beauty. Each stop turns a simple tour into true local immersion for you and your family."
    : homeConfig.essenciaP2Pt ||
      "Nossa rota une empreendedores apaixonados, propriedades rurais acolhedoras e belezas naturais intocadas. Cada parada transforma um simples passeio em uma verdadeira imersão local, criando o mais puro turismo de experiência para você e sua família.";

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70">
      <HeroHeader slides={slides} lang={lang} />

      <main className="flex-1">
        {/* 1. SEÇÃO CARDS DE EXPERIÊNCIAS */}
        <section id="experiencias" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-8">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isEn ? "Search experience..." : "Buscar experiência..."}
                aria-label={isEn ? "Search experience" : "Buscar experiência"}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white border border-slate-200/90 text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-h-[38px]">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-teal-700 text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200/80 hover:border-teal-400"
                  }`}
                >
                  {cat === "ALL" ? (isEn ? "All" : "Todas") : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPartners.map((item, idx) => {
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
                  style={{ contain: "layout" }}
                  className="group bg-white rounded-2xl overflow-hidden border border-slate-200/70 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col"
                >
                  <Link
                    href={detailHref}
                    onClick={() => trackClick(item.namePt, "Saiba Mais")}
                    aria-label={name}
                    className="relative aspect-[3/2] w-full overflow-hidden bg-slate-100 block"
                  >
                    <img
                      src={optimizeCloudinaryUrl(item.image, idx < 3 ? 480 : 560)}
                      alt={name}
                      width={660}
                      height={440}
                      loading={idx < 3 ? "eager" : "lazy"}
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-900/85 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                      {category}
                    </span>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <Link
                        href={detailHref}
                        onClick={() => trackClick(item.namePt, "Saiba Mais")}
                      >
                        <h3 className="min-h-[3.25rem] sm:min-h-[3.5rem] text-base sm:text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors mb-1.5 line-clamp-2">
                          {name}
                        </h3>
                      </Link>
                      <p className="min-h-[3.375rem] text-xs text-slate-600 leading-relaxed line-clamp-3 mb-4">
                        {shortDesc}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          href={detailHref}
                          onClick={() => trackClick(item.namePt, "Saiba Mais")}
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200/70 text-xs font-bold transition-colors"
                        >
                          {isEn ? "Learn More" : "Saiba Mais"}
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                        </Link>

                        {item.whatsapp && (
                          <a
                            href={item.whatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackClick(item.namePt, "WhatsApp", true)}
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/70 text-xs font-bold transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                            WhatsApp
                          </a>
                        )}
                      </div>

                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] text-slate-600 truncate">
                          {item.city}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {item.video && (
                            <button
                              type="button"
                              onClick={() => {
                                trackClick(item.namePt, "Video");
                                setVideoModal({ title: name, url: item.video });
                              }}
                              title={isEn ? "Watch Video" : "Assistir Vídeo"}
                              aria-label={`${isEn ? "Watch video of" : "Assistir vídeo de"} ${name}`}
                              className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                            </button>
                          )}

                          {item.maps && (
                            <a
                              href={item.maps}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => trackClick(item.namePt, "Como Chegar", true)}
                              title={isEn ? "Directions" : "Como Chegar"}
                              aria-label={`${isEn ? "Directions to" : "Como chegar a"} ${name}`}
                              className="w-7 h-7 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/80 flex items-center justify-center transition-colors"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                            </a>
                          )}

                          {item.instagram && item.instagram !== "https://www.instagram.com/" && (
                            <a
                              href={item.instagram}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => trackClick(item.namePt, "Instagram")}
                              title="Instagram"
                              aria-label={`Instagram de ${name}`}
                              className="w-7 h-7 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200/80 flex items-center justify-center transition-colors"
                            >
                              <Instagram className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 2. SEÇÃO DOS BANNERS (ALTURA MÁXIMA 200PX E ESPAÇAMENTO DOBRADO) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {homeConfig.bannerAdesoesImg ? (
            <a
              href={homeConfig.bannerAdesoesLink || "#"}
              target={homeConfig.bannerAdesoesLink?.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              aria-label="Novas Adesões - Rota Além das Águas"
              className="block w-full h-[160px] sm:h-[200px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              <img
                src={optimizeCloudinaryUrl(homeConfig.bannerAdesoesImg, 960)}
                alt="Novas Adesões - Rota Além das Águas"
                width={1200}
                height={200}
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            </a>
          ) : (
            <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/80 px-6 sm:px-12 py-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <img
                  src={BRAND_LOGO_WHITE_URL}
                  alt="Rota Além das Águas"
                  width={153}
                  height={112}
                  loading="lazy"
                  className="h-14 w-auto object-contain bg-teal-950 p-2 rounded-xl"
                />
              </div>

              <div className="text-center">
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-blue-900 leading-none">
                  NOVAS
                </p>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-orange-600 leading-tight">
                  ADESÕES
                </p>
                <div className="w-24 h-0.5 bg-teal-500/50 mx-auto mt-1.5 rounded-full" />
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-emerald-700">
                      {isEn ? "Important guidelines" : "Orientações importantes"}
                    </p>
                    <p className="rota-subchamada text-[11px] text-slate-600">
                      Rota Além das Águas
                    </p>
                  </div>
                </div>
                <a
                  href={homeConfig.bannerAdesoesLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-2.5 rounded-full bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  {isEn ? "Register ›" : "Cadastre-se ›"}
                </a>
              </div>
            </div>
          )}

          {homeConfig.bannerCatalogoImg ? (
            <a
              href={bookHref}
              target={bookHref.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              aria-label="Catálogo / Book de Experiências"
              className="block w-full h-[160px] sm:h-[200px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              <img
                src={optimizeCloudinaryUrl(homeConfig.bannerCatalogoImg, 960)}
                alt="Catálogo / Book de Experiências"
                width={1200}
                height={200}
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            </a>
          ) : (
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-800 via-blue-700 to-cyan-700 px-6 sm:px-12 py-7 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6 text-white">
              <div className="flex items-center gap-5">
                <div className="hidden sm:grid grid-cols-2 gap-1 w-12 h-16 shrink-0 opacity-90">
                  <span className="rounded-full bg-cyan-300" />
                  <span className="rounded-tl-full bg-emerald-400" />
                  <span className="rounded-t-full bg-orange-400" />
                  <span className="rounded-full bg-sky-300" />
                </div>
                <div>
                  <span className="rota-subchamada block text-[11px] tracking-[0.2em] uppercase text-sky-100">
                    {isEn ? "EXPERIENCE CATALOG" : "CATÁLOGO DE"}
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                    {isEn ? "ROTA ALÉM DAS ÁGUAS" : "EXPERIÊNCIAS"}
                  </h3>
                  <span className="block text-xs font-bold tracking-[0.18em] uppercase text-sky-100 mt-0.5">
                    {isEn ? "OFFICIAL GUIDE" : "ROTA ALÉM DAS ÁGUAS"}
                  </span>
                </div>
              </div>

              <Link
                href={bookHref}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-white hover:bg-sky-50 text-blue-900 text-xs font-bold uppercase tracking-wider shadow transition-all"
              >
                {isEn ? "Explore" : "Conhecer"}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {extraBanners.map((b, i) => (
            <a
              key={b.id || i}
              href={b.link || "#"}
              target={b.link?.startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              aria-label={b.title || "Banner Rota Além das Águas"}
              className="block w-full h-[160px] sm:h-[200px] rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              <img
                src={optimizeCloudinaryUrl(b.image, 960)}
                alt={b.title || "Banner Rota Além das Águas"}
                width={1200}
                height={200}
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            </a>
          ))}
        </section>

        {/* 3. SEÇÃO DO VÍDEO HORIZONTAL */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
          <span className="rota-chamada inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-[11px] uppercase tracking-wider mb-3">
            <Play className="w-3 h-3 fill-current" />
            {isEn ? "PRESS PLAY" : "DÊ O PLAY"}
          </span>

          <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight mb-3">
            {isEn ? (
              <>
                Feel the Energy of <span className="text-teal-700">Our Region</span>
              </>
            ) : (
              <>
                Sinta a Energia da <span className="text-teal-700">Nossa Região</span>
              </>
            )}
          </h2>

          <p className="rota-subchamada text-slate-600 text-sm sm:text-base max-w-xl mx-auto mb-8">
            {isEn
              ? "Get ready to live unforgettable moments. Watch the video and feel a bit of what awaits you at Rota Além das Águas."
              : "Prepare-se para viver momentos inesquecíveis. Assista ao vídeo e sinta um pouco do que espera por você na Rota Além das Águas."}
          </p>

          <div className="aspect-video w-full rounded-3xl overflow-hidden bg-slate-950 shadow-xl border-4 border-white relative">
            {playPromoVideo ? (
              promoYouTubeEmbed ? (
                <iframe
                  src={promoYouTubeEmbed}
                  title="Descubra a Rota Além das Águas"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <video
                  src={homeConfig.promoVideoUrl}
                  poster={optimizeCloudinaryUrl(homeConfig.promoVideoPoster, 960)}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              )
            ) : (
              <button
                type="button"
                onClick={() => setPlayPromoVideo(true)}
                className="w-full h-full relative group flex items-center justify-center cursor-pointer"
                aria-label="Assistir Vídeo"
              >
                <img
                  src={optimizeCloudinaryUrl(homeConfig.promoVideoPoster, 960)}
                  alt="Vídeo Rota Além das Águas"
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-teal-600/95 group-hover:bg-teal-500 text-white flex items-center justify-center shadow-2xl transition-transform group-hover:scale-110">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </span>
                </div>
              </button>
            )}
          </div>
        </section>

        {/* 4. BANNER SUAVE ABAIXO DO VÍDEO */}
        <section className="relative bg-slate-800 text-white py-16 sm:py-20 overflow-hidden">
          {homeConfig.bannerDestinoImg && (
            <img
              src={optimizeCloudinaryUrl(homeConfig.bannerDestinoImg, 960)}
              alt=""
              width={1200}
              height={400}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/75 via-teal-950/65 to-slate-900/75" />

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight mb-4 drop-shadow">
              {isEn ? (
                <>
                  Much more than a destination,
                  <span className="rota-chamada block text-teal-300">
                    a complete experience.
                  </span>
                </>
              ) : (
                <>
                  Muito mais que um destino,
                  <span className="rota-chamada block text-teal-300">
                    uma experiência completa.
                  </span>
                </>
              )}
            </h2>
            <p className="text-sm sm:text-base text-slate-100/95 max-w-2xl mx-auto leading-relaxed drop-shadow-sm">
              {isEn
                ? "Rota Além das Águas invites you to experience the most authentic side of Goiás. Connect with nature, savor our rich cuisine, and create unforgettable memories exploring Caldas Novas, Rio Quente, and Piracanjuba."
                : "A Rota Além das Águas convida você a vivenciar o que há de mais autêntico em Goiás. Conecte-se com a natureza, delicie-se com a nossa rica culinária e crie memórias inesquecíveis explorando os encantos de Caldas Novas, Rio Quente e Piracanjuba."}
            </p>
          </div>
        </section>

        {/* 5. SEÇÃO COMO CHEGAR */}
        <section id="como-chegar" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
              {isEn ? (
                <>
                  How to <span className="text-teal-700">Get Here</span>
                </>
              ) : (
                <>
                  Como <span className="text-teal-700">Chegar</span>
                </>
              )}
            </h2>
            <p className="rota-subchamada text-xs sm:text-sm text-slate-600">
              {isEn
                ? "Plan your trip and discover the best routes and distances from major capitals."
                : "Planeje sua viagem e descubra as melhores rotas e distâncias para chegar à nossa região a partir das principais capitais."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 space-y-6 relative pl-6 border-l-2 border-teal-200 ml-3">
              {capitalRoutes.map((route) => (
                <div key={route.city} className="relative">
                  <span className="w-5 h-5 rounded-full bg-white border-4 border-teal-600 absolute -left-[35px] top-0.5 shadow-sm" />
                  <h3 className="text-base font-bold text-slate-900">
                    {route.city}
                  </h3>
                  <p className="text-xs font-bold text-teal-700 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" />
                    {route.dist}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{route.road}</p>
                </div>
              ))}
            </div>

            <div className="md:col-span-7">
              <div className="bg-white rounded-3xl p-3 border border-slate-200/80 shadow-md">
                <img
                  src={optimizeCloudinaryUrl(homeConfig.mapaComoChegarImg, 900)}
                  alt="Mapa Como Chegar em Caldas Novas, Rio Quente e Piracanjuba"
                  width={900}
                  height={600}
                  loading="lazy"
                  className="w-full h-auto rounded-2xl object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. BANNER SUAVE ABAIXO DO COMO CHEGAR */}
        <section className="relative bg-teal-900 text-white py-12 sm:py-14 overflow-hidden">
          {homeConfig.bannerVoosImg && (
            <img
              src={optimizeCloudinaryUrl(homeConfig.bannerVoosImg, 960)}
              alt=""
              width={1200}
              height={320}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-teal-950/80 via-teal-900/65 to-slate-900/70" />

          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-sm border border-teal-300/40 flex items-center justify-center shrink-0">
              <Plane className="w-7 h-7 text-teal-300" />
            </div>

            <div className="text-center sm:text-left">
              <span className="rota-chamada text-[11px] uppercase tracking-widest text-teal-300">
                {isEn ? "DID YOU KNOW?" : "VOCÊ SABIA?"}
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 mb-2 drop-shadow-sm">
                {isEn
                  ? "Daily flights straight to paradise!"
                  : "Voos diários direto para o paraíso!"}
              </h3>
              <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-2xl">
                {isEn
                  ? "Caldas Novas has a modern airport with regular flights, connecting you faster to our thermal waters. Land with comfort and convenience in the capital of hot springs."
                  : "Caldas Novas possui um aeroporto moderno com voos regulares, conectando você mais rápido às nossas águas termais. Desembarque com conforto e praticidade na capital das águas quentes."}
              </p>
            </div>
          </div>
        </section>

        {/* 7. SEÇÃO NOSSA ESSÊNCIA (100% EDITÁVEL PELO PAINEL) */}
        <section id="nossa-essencia" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="rota-chamada inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-teal-50 border border-teal-200/80 text-teal-800 text-[11px] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                {essenciaBadge}
              </span>

              <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 leading-tight">
                {essenciaTitleStart}{" "}
                <span className="text-teal-700">{essenciaTitleHighlight}</span>{" "}
                {essenciaTitleEnd}
              </h2>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {essenciaP1}
              </p>

              {essenciaP2 && (
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                  {essenciaP2}
                </p>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[3/2] rounded-3xl overflow-hidden shadow-lg border border-slate-200/80">
                <img
                  src={optimizeCloudinaryUrl(homeConfig.essenciaImg, 900)}
                  alt={essenciaBadge}
                  width={900}
                  height={600}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 8. SEÇÃO PARCERIA E ANÚNCIOS */}
        <section className="bg-white border-t border-slate-200/70 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-teal-700">
                {isEn ? "PARTNER AGENCIES" : "AGÊNCIAS PARCEIRAS"}
              </h3>
              <div className="w-8 h-0.5 bg-teal-600 mx-auto mt-1.5 rounded-full" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-14">
              {agencies.map((ag) => (
                <div
                  key={ag.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col items-center justify-between gap-4"
                >
                  <div className="aspect-[3/2] w-full rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center">
                    <img
                      src={optimizeCloudinaryUrl(ag.logo, 560)}
                      alt={ag.name}
                      width={600}
                      height={400}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {ag.whatsapp && (() => {
                      const cleanPhone = ag.whatsapp.replace(/\D/g, "");
                      const baseWa = ag.whatsapp.startsWith("http")
                        ? ag.whatsapp.split("?")[0]
                        : `https://wa.me/${cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`}`;
                      const defaultMsg = isEn
                        ? "I came from the Rota Além das Águas website, I would like more information."
                        : "Vim do site Rota Além das Águas, quero mais informações.";
                      const waHref = ag.whatsapp.includes("text=")
                        ? ag.whatsapp
                        : `${baseWa}?text=${encodeURIComponent(defaultMsg)}`;

                      return (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackClick(ag.name, "Agencia WhatsApp", true)}
                          aria-label={`WhatsApp de ${ag.name}`}
                          className="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 flex items-center justify-center transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      );
                    })()}
                    {ag.instagram && (
                      <a
                        href={ag.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackClick(ag.name, "Agencia Instagram")}
                        aria-label={`Instagram de ${ag.name}`}
                        className="w-8 h-8 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200/70 flex items-center justify-center transition-colors"
                      >
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mb-8 pt-6 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-600">
                {isEn ? "OFFICIAL SPONSORSHIP" : "PATROCÍNIO OFICIAL"}
              </h3>
              <div className="w-8 h-0.5 bg-teal-600 mx-auto mt-1.5 rounded-full" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-4xl mx-auto mb-8">
              {sponsors.map((sp) => (
                <a
                  key={sp.id}
                  href={sp.link || homeConfig.anuncieWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={sp.title || "Patrocínio Oficial - Anuncie Aqui"}
                  className="aspect-[16/9] rounded-2xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col items-center justify-center p-4 text-center relative"
                >
                  {sp.image ? (
                    <img
                      src={optimizeCloudinaryUrl(sp.image, 720)}
                      alt={sp.title}
                      width={720}
                      height={405}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <p className="text-sm font-bold tracking-tight">
                        <span className="text-blue-900">ANUNCIE </span>
                        <span className="text-orange-600">AQUI</span>
                      </p>
                      <p className="rota-subchamada text-[10px] text-slate-600 mt-1 max-w-[180px]">
                        Sua marca pode estar neste espaço! Alcance milhares de turistas na região.
                      </p>
                    </>
                  )}
                </a>
              ))}
            </div>

            <div className="text-center">
              <a
                href={homeConfig.anuncieWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {isEn ? "Advertise Here" : "Anuncie Aqui"}
              </a>
            </div>
          </div>
        </section>

        {/* 9. SEÇÃO APOIO */}
        <section className="bg-slate-50 pt-12 pb-14 border-t border-slate-200/60">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-600">
                {isEn ? "INSTITUTIONAL SUPPORT" : "APOIO"}
              </h3>
              <div className="w-8 h-0.5 bg-teal-600 mx-auto mt-1.5 rounded-full" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
              {supporters.map((sup) => (
                <div key={sup.id} className="flex flex-col items-center text-center">
                  <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl bg-white border border-slate-200/80 shadow-sm p-4 flex items-center justify-center mb-3">
                    {sup.logo ? (
                      <img
                        src={optimizeCloudinaryUrl(sup.logo, 400)}
                        alt={sup.name}
                        width={160}
                        height={160}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-500">
                        {sup.name}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 max-w-[140px]">
                    {sup.name}
                  </span>
                </div>
              ))}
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
                aria-label="Fechar vídeo"
                className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[9/16] bg-black">
              {modalYouTubeEmbed ? (
                <iframe
                  src={modalYouTubeEmbed}
                  title={videoModal.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <video
                  src={videoModal.url}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
