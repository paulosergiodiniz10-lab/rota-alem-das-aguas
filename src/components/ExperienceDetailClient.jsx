"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { DEFAULT_PARTNERS } from "@/lib/defaultData";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary";
import { trackClick } from "@/lib/tracking";
import Footer from "./Footer";
import {
  ArrowLeft,
  MapPin,
  MessageCircle,
  Navigation,
  Instagram,
  Globe,
  Play,
  X,
  Image as ImageIcon
} from "lucide-react";

const BRAND_LOGO_WHITE_URL =
  "https://res.cloudinary.com/lk47ibsw/image/upload/f_auto,q_auto,w_400,c_limit/v1797630082/logo-site-cloudinary.fw.png";

function parseVideoEmbed(url) {
  if (!url) return null;
  const cleanUrl = url.trim();

  // YouTube (watch?v=, youtu.be/, shorts/, embed/)
  const ytMatch = cleanUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: "iframe",
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
      isVertical: cleanUrl.includes("/shorts/")
    };
  }

  // Google Drive (/file/d/ID/view ou open?id=ID)
  const driveMatch =
    cleanUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    cleanUrl.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return {
      type: "iframe",
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      isVertical: true
    };
  }

  // MP4 ou link direto de vídeo
  return {
    type: "video",
    src: cleanUrl,
    isVertical: true
  };
}

export default function ExperienceDetailClient({ slug, lang = "pt" }) {
  const isEn = lang === "en";
  const initial = DEFAULT_PARTNERS.find((p) => p.slug === slug) || null;
  const [partner, setPartner] = useState(initial);
  const [loading, setLoading] = useState(!initial);
  const [activePhoto, setActivePhoto] = useState(null);

  useEffect(() => {
    async function fetchPartner() {
      try {
        const q = query(collection(db, "experiencias"), where("slug", "==", slug));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setPartner({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch {
        // Mantém fallback estático
      } finally {
        setLoading(false);
      }
    }
    fetchPartner();
  }, [slug]);

  if (loading && !partner) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-teal-800 font-bold">
        {isEn ? "Loading experience..." : "Carregando experiência..."}
      </div>
    );
  }

  if (!partner) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-3">
          {isEn ? "Experience not found" : "Experiência não encontrada"}
        </h1>
        <Link
          href={isEn ? "/en" : "/"}
          className="px-6 py-3 rounded-full bg-teal-600 text-white font-bold text-sm"
        >
          {isEn ? "Back to Home" : "Voltar para o Início"}
        </Link>
      </div>
    );
  }

  const name = isEn ? partner.nameEn || partner.namePt : partner.namePt;
  const category = isEn ? partner.categoryEn || partner.categoryPt : partner.categoryPt;
  const fullDesc = isEn
    ? partner.fullDescEn || partner.fullDescPt || partner.shortDescEn || partner.shortDescPt
    : partner.fullDescPt || partner.shortDescPt;

  const photos = Array.from(
    new Set([...(partner.gallery || []), partner.image].filter(Boolean))
  );

  const videos = Array.from(
    new Set([...(partner.verticalVideos || []), partner.video].filter(Boolean))
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Barra Superior */}
      <header className="sticky top-0 z-30 bg-teal-950/95 backdrop-blur-md text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link
            href={isEn ? "/en" : "/"}
            className="inline-flex items-center gap-2 text-sm font-bold text-teal-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? "Back to Route" : "Voltar à Rota"}
          </Link>

          <Link href={isEn ? "/en" : "/"} className="shrink-0">
            <img
              src={BRAND_LOGO_WHITE_URL}
              alt="Rota Além das Águas"
              width={153}
              height={112}
              decoding="async"
              className="max-h-12 sm:max-h-14 max-w-[170px] w-auto h-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={`/experiencia/${slug}`}
              className={`p-1 rounded ${!isEn ? "ring-2 ring-teal-400" : "opacity-60"}`}
            >
              <img
                src="https://flagcdn.com/w40/br.png"
                alt="PT"
                width={24}
                height={17}
                className="w-6 rounded-[2px]"
              />
            </Link>
            <Link
              href={`/en/experiencia/${slug}`}
              className={`p-1 rounded ${isEn ? "ring-2 ring-teal-400" : "opacity-60"}`}
            >
              <img
                src="https://flagcdn.com/w40/us.png"
                alt="EN"
                width={24}
                height={13}
                className="w-6 rounded-[2px]"
              />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* 1. CABEÇALHO DA EMPRESA (FOTO PRINCIPAL 3:2 SEM CORTES) */}
        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm mb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 aspect-[3/2] bg-slate-100 overflow-hidden">
              <img
                src={optimizeCloudinaryUrl(partner.image, 1080)}
                alt={name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  <span className="rota-chamada px-3.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200/80 text-xs uppercase">
                    {category}
                  </span>
                  {partner.city && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                      <MapPin className="w-4 h-4 text-teal-600" />
                      {partner.city}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">
                  {name}
                </h1>

                <p className="rota-subchamada text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {fullDesc}
                </p>
              </div>

              {/* Botões de Ação Leves */}
              <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {partner.whatsapp && (
                  <a
                    href={partner.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick(partner.namePt, "WhatsApp", true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isEn ? "Chat on WhatsApp" : "Falar no WhatsApp"}
                  </a>
                )}

                {partner.maps && (
                  <a
                    href={partner.maps}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick(partner.namePt, "Como Chegar", true)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs sm:text-sm transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    {isEn ? "Get Directions" : "Como Chegar"}
                  </a>
                )}

                {partner.instagram && partner.instagram !== "https://www.instagram.com/" && (
                  <a
                    href={partner.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick(partner.namePt, "Instagram")}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200/70 font-bold text-xs sm:text-sm transition-colors"
                  >
                    <Instagram className="w-4 h-4 text-pink-600" />
                    Instagram
                  </a>
                )}

                {partner.siteUrl && (
                  <a
                    href={partner.siteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick(partner.namePt, "Site Oficial")}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm transition-colors"
                  >
                    <Globe className="w-4 h-4 text-teal-700" />
                    {isEn ? "Official Website" : "Site Oficial"}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. GALERIA DE FOTOS (LOGO ABAIXO DA SEÇÃO PRINCIPAL) */}
        {photos.length > 0 && (
          <section className="mb-12">
            <h2 className="rota-chamada text-xl sm:text-2xl text-slate-900 mb-5 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-teal-600" />
              {isEn ? "Photo Gallery" : "Galeria de Fotos"}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {photos.map((photoUrl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActivePhoto(photoUrl)}
                  className="aspect-[3/2] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200/80 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <img
                    src={optimizeCloudinaryUrl(photoUrl, 600)}
                    alt={`${name} ${i + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3. VÍDEOS DA EXPERIÊNCIA (ABAIXO DA GALERIA — YOUTUBE, SHORTS, DRIVE OU MP4) */}
        {videos.length > 0 && (
          <section>
            <h2 className="rota-chamada text-xl sm:text-2xl text-slate-900 mb-5 flex items-center gap-2">
              <Play className="w-5 h-5 text-teal-600 fill-current" />
              {isEn ? "Experience Videos" : "Vídeos da Experiência"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {videos.map((rawUrl, i) => {
                const parsed = parseVideoEmbed(rawUrl);
                if (!parsed) return null;

                return (
                  <div
                    key={i}
                    className="aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-slate-200 shadow-md"
                  >
                    {parsed.type === "iframe" ? (
                      <iframe
                        src={parsed.src}
                        title={`${name} vídeo ${i + 1}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        loading="lazy"
                      />
                    ) : (
                      <video
                        src={parsed.src}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer lang={lang} />

      {/* Lightbox de Foto Ampliada */}
      {activePhoto && (
        <div
          onClick={() => setActivePhoto(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            onClick={() => setActivePhoto(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={optimizeCloudinaryUrl(activePhoto, 1400)}
            alt={name}
            className="max-h-[90vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
