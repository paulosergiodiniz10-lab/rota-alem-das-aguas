"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  limit
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { translatePtToEn, slugify } from "@/lib/translate";
import {
  DEFAULT_PARTNERS,
  DEFAULT_SLIDES,
  DEFAULT_HOME_CONFIG,
  DEFAULT_AGENCIES,
  DEFAULT_SPONSORS,
  DEFAULT_SUPPORTERS,
  DEFAULT_FOOTER_CONFIG
} from "@/lib/defaultData";
import {
  Lock,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Save,
  X,
  Database,
  Layers,
  Image as ImageIcon,
  BarChart3,
  LayoutTemplate,
  BookOpen,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Sparkles,
  Download,
  Star
} from "lucide-react";

const EMPTY_PARTNER = {
  id: "",
  slug: "",
  order: 1,
  featured: false,
  active: true,
  namePt: "",
  nameEn: "",
  categoryPt: "Gastronomia",
  categoryEn: "Gastronomy",
  city: "Caldas Novas - GO",
  shortDescPt: "",
  shortDescEn: "",
  fullDescPt: "",
  fullDescEn: "",
  image: "",
  gallery: [],
  verticalVideos: [],
  whatsapp: "",
  video: "",
  maps: "",
  instagram: "",
  siteUrl: ""
};

const EMPTY_SLIDE = {
  id: "",
  order: 1,
  active: true,
  image: "",
  badgePt: "Caldas Novas | Rio Quente | Piracanjuba",
  badgeEn: "Caldas Novas | Rio Quente | Piracanjuba",
  titlePt: "",
  titleEn: "",
  subtitlePt: "",
  subtitleEn: ""
};

const ESSENCIA_DEFAULTS = {
  essenciaBadgePt: "NOSSA ESSÊNCIA",
  essenciaTitleStartPt: "Descubra a",
  essenciaTitleHighlightPt: "Verdadeira Alma",
  essenciaTitleEndPt: "do Sul de Goiás",
  essenciaP1Pt:
    "A Rota Além das Águas é um convite para ir muito além das famosas piscinas termais. Conectando os destinos encantadores de Caldas Novas, Piracanjuba e Rio Quente, oferecemos uma jornada profunda pela cultura, naturezas e gastronomia da nossa região.",
  essenciaP2Pt:
    "Nossa rota une empreendedores apaixonados, propriedades rurais acolhedoras e belezas naturais intocadas. Cada parada transforma um simples passeio em uma verdadeira imersão local, criando o mais puro turismo de experiência para você e sua família."
};

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  const [tab, setTab] = useState("dashboard");
  const [partners, setPartners] = useState([]);
  const [slides, setSlides] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [homeConfig, setHomeConfig] = useState({
    ...DEFAULT_HOME_CONFIG,
    ...ESSENCIA_DEFAULTS,
    extraBanners: []
  });
  const [footerConfig, setFooterConfig] = useState(DEFAULT_FOOTER_CONFIG);
  const [agencies, setAgencies] = useState(DEFAULT_AGENCIES);
  const [sponsors, setSponsors] = useState(DEFAULT_SPONSORS);
  const [supporters, setSupporters] = useState(DEFAULT_SUPPORTERS);
  const [bookPages, setBookPages] = useState([]);

  const [editingPartner, setEditingPartner] = useState(null);
  const [editingSlide, setEditingSlide] = useState(null);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newBookUrl, setNewBookUrl] = useState("");

  const [filterCompany, setFilterCompany] = useState("ALL");
  const [filterPeriod, setFilterPeriod] = useState("ALL");

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) loadAll();
    });
    return () => unsub();
  }, []);

  async function loadAll() {
    try {
      const pSnap = await getDocs(
        query(collection(db, "experiencias"), orderBy("order", "asc"))
      );
      setPartners(pSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const sSnap = await getDocs(
        query(collection(db, "slides"), orderBy("order", "asc"))
      );
      setSlides(sSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const cSnap = await getDocs(query(collection(db, "cliques"), limit(2000)));
      setClicks(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const cfgSnap = await getDoc(doc(db, "config", "home"));
      if (cfgSnap.exists()) {
        const data = cfgSnap.data();
        setHomeConfig((prev) => ({
          ...prev,
          ...ESSENCIA_DEFAULTS,
          ...data,
          extraBanners: Array.isArray(data.extraBanners) ? data.extraBanners : []
        }));
      }

      const ftSnap = await getDoc(doc(db, "config", "footer"));
      if (ftSnap.exists()) {
        setFooterConfig((prev) => ({ ...prev, ...ftSnap.data() }));
      }

      const bookSnap = await getDoc(doc(db, "config", "book"));
      if (bookSnap.exists() && Array.isArray(bookSnap.data().pages)) {
        setBookPages(bookSnap.data().pages);
      }

      const agSnap = await getDocs(collection(db, "agencias"));
      if (!agSnap.empty) {
        setAgencies(agSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }

      const spSnap = await getDocs(collection(db, "patrocinadores"));
      if (!spSnap.empty) {
        setSponsors(spSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }

      const supSnap = await getDocs(collection(db, "apoio"));
      if (!supSnap.empty) {
        setSupporters(supSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setLoginError("E-mail ou senha inválidos, ou usuário sem permissão.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSeedDefaultData() {
    if (!confirm("Importar os 12 parceiros, 3 slides e configurações iniciais?")) return;
    setBusy(true);
    try {
      for (const p of DEFAULT_PARTNERS) {
        await setDoc(doc(db, "experiencias", p.id), p);
      }
      for (const s of DEFAULT_SLIDES) {
        await setDoc(doc(db, "slides", s.id), s);
      }
      await setDoc(doc(db, "config", "home"), {
        ...DEFAULT_HOME_CONFIG,
        ...ESSENCIA_DEFAULTS,
        extraBanners: []
      });
      await setDoc(doc(db, "config", "footer"), DEFAULT_FOOTER_CONFIG);
      for (const ag of DEFAULT_AGENCIES) {
        await setDoc(doc(db, "agencias", ag.id), ag);
      }
      for (const sp of DEFAULT_SPONSORS) {
        await setDoc(doc(db, "patrocinadores", sp.id), sp);
      }
      for (const sup of DEFAULT_SUPPORTERS) {
        await setDoc(doc(db, "apoio", sup.id), sup);
      }
      await loadAll();
      notify("Todos os dados iniciais foram importados!");
    } catch (err) {
      alert("Erro ao importar: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadImage(file, onSuccess) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      onSuccess(url);
      notify("Imagem enviada e otimizada!");
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleUploadMultipleBookPages(fileList) {
    const files = Array.from(fileList || []).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const url = await uploadToCloudinary(file);
        uploadedUrls.push(url);
      }
      setBookPages((prev) => [...prev, ...uploadedUrls]);
      notify(`${uploadedUrls.length} página(s) adicionada(s) ao Book!`);
    } catch (err) {
      alert("Erro no envio em lote: " + err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveBook() {
    setBusy(true);
    try {
      await setDoc(doc(db, "config", "book"), {
        pages: bookPages,
        updatedAt: new Date().toISOString()
      });
      notify("Book Digital salvo e publicado!");
    } catch (err) {
      alert("Erro ao salvar Book: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  function moveBookPage(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= bookPages.length) return;
    const copy = [...bookPages];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setBookPages(copy);
  }

  function handleSetGalleryMainPhoto(photoUrl, index) {
    setEditingPartner((prev) => {
      if (!prev) return prev;
      const currentGallery = Array.isArray(prev.gallery) ? prev.gallery : [];
      const reorderedGallery = [
        photoUrl,
        ...currentGallery.filter((_, i) => i !== index)
      ];
      return {
        ...prev,
        image: photoUrl,
        gallery: reorderedGallery
      };
    });
    notify("Foto definida como principal!");
  }

  async function handleSavePartner(e) {
    e.preventDefault();
    if (!editingPartner.namePt) return;
    setBusy(true);
    try {
      const generatedSlug = editingPartner.slug || slugify(editingPartner.namePt);
      const id = editingPartner.id || generatedSlug;

      const [nameEn, categoryEn, shortDescEn, fullDescEn] = await Promise.all([
        translatePtToEn(editingPartner.namePt),
        translatePtToEn(editingPartner.categoryPt),
        translatePtToEn(editingPartner.shortDescPt),
        translatePtToEn(editingPartner.fullDescPt)
      ]);

      const payload = {
        ...editingPartner,
        id,
        slug: generatedSlug,
        order: Number(editingPartner.order) || 1,
        nameEn,
        categoryEn,
        shortDescEn,
        fullDescEn,
        video: editingPartner.verticalVideos?.[0] || editingPartner.video || ""
      };

      await setDoc(doc(db, "experiencias", id), payload);
      setEditingPartner(null);
      await loadAll();
      notify("Experiência salva e traduzida para EN!");
    } catch (err) {
      alert("Erro ao salvar: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeletePartner(id) {
    if (!confirm("Excluir esta experiência permanentemente?")) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "experiencias", id));
      await loadAll();
      notify("Experiência removida.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSlide(e) {
    e.preventDefault();
    if (!editingSlide.titlePt || !editingSlide.image) return;
    setBusy(true);
    try {
      const id = editingSlide.id || `slide-${Date.now()}`;
      const [badgeEn, titleEn, subtitleEn] = await Promise.all([
        translatePtToEn(editingSlide.badgePt),
        translatePtToEn(editingSlide.titlePt),
        translatePtToEn(editingSlide.subtitlePt)
      ]);

      const payload = {
        ...editingSlide,
        id,
        order: Number(editingSlide.order) || 1,
        badgeEn,
        titleEn,
        subtitleEn
      };

      await setDoc(doc(db, "slides", id), payload);
      setEditingSlide(null);
      await loadAll();
      notify("Slide salvo e traduzido!");
    } catch (err) {
      alert("Erro ao salvar slide: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSlide(id) {
    if (!confirm("Excluir este slide?")) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "slides", id));
      await loadAll();
      notify("Slide removido.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteAgency(id) {
    if (!confirm("Remover esta agência parceira?")) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "agencias", id));
      setAgencies((prev) => prev.filter((item) => item.id !== id));
      notify("Agência removida!");
    } catch (err) {
      alert("Erro ao remover agência: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSponsor(id) {
    if (!confirm("Remover este espaço de patrocínio?")) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "patrocinadores", id));
      setSponsors((prev) => prev.filter((item) => item.id !== id));
      notify("Patrocinador removido!");
    } catch (err) {
      alert("Erro ao remover patrocinador: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteSupporter(id) {
    if (!confirm("Remover este apoiador?")) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, "apoio", id));
      setSupporters((prev) => prev.filter((item) => item.id !== id));
      notify("Apoiador removido!");
    } catch (err) {
      alert("Erro ao remover apoiador: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveHomeSections(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const [
        essenciaBadgeEn,
        essenciaTitleStartEn,
        essenciaTitleHighlightEn,
        essenciaTitleEndEn,
        essenciaP1En,
        essenciaP2En
      ] = await Promise.all([
        translatePtToEn(homeConfig.essenciaBadgePt || "NOSSA ESSÊNCIA"),
        translatePtToEn(homeConfig.essenciaTitleStartPt || ""),
        translatePtToEn(homeConfig.essenciaTitleHighlightPt || ""),
        translatePtToEn(homeConfig.essenciaTitleEndPt || ""),
        translatePtToEn(homeConfig.essenciaP1Pt || ""),
        translatePtToEn(homeConfig.essenciaP2Pt || "")
      ]);

      const updatedHomeConfig = {
        ...homeConfig,
        essenciaBadgeEn,
        essenciaTitleStartEn,
        essenciaTitleHighlightEn,
        essenciaTitleEndEn,
        essenciaP1En,
        essenciaP2En
      };

      await setDoc(doc(db, "config", "home"), updatedHomeConfig);
      await setDoc(doc(db, "config", "footer"), footerConfig);
      for (const ag of agencies) {
        await setDoc(doc(db, "agencias", ag.id), ag);
      }
      for (const sp of sponsors) {
        await setDoc(doc(db, "patrocinadores", sp.id), sp);
      }
      for (const sup of supporters) {
        await setDoc(doc(db, "apoio", sup.id), sup);
      }
      setHomeConfig(updatedHomeConfig);
      notify("Todas as seções salvas e traduzidas para EN!");
    } catch (err) {
      alert("Erro ao salvar seções: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  // Cálculo do Dashboard e Exportação Excel
  const filteredClicks = clicks.filter((c) => {
    if (filterCompany !== "ALL" && c.empresa !== filterCompany) return false;
    if (filterPeriod === "ALL") return true;
    if (!c.data) return false;
    const [d, m, y] = c.data.split("/").map(Number);
    if (!d || !m || !y) return false;
    const clickDate = new Date(y, m - 1, d);
    const now = new Date();
    const diffDays = (now - clickDate) / (1000 * 60 * 60 * 24);
    if (filterPeriod === "TODAY") return diffDays < 1 && now.getDate() === d;
    if (filterPeriod === "7D") return diffDays <= 7;
    if (filterPeriod === "30D") return diffDays <= 30;
    return true;
  });

  const kpiSaibaMais = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("saiba mais")
  ).length;
  const kpiZap = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("whatsapp")
  ).length;
  const kpiVideo = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("video")
  ).length;
  const kpiMapa = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("chegar")
  ).length;
  const kpiInsta = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("instagram")
  ).length;
  const kpiSite = filteredClicks.filter((c) =>
    (c.acao || "").toLowerCase().includes("site")
  ).length;
  const kpiIcones = kpiVideo + kpiMapa + kpiInsta + kpiSite;

  const companyNames = Array.from(
    new Set([
      ...partners.map((p) => p.namePt),
      ...filteredClicks.map((c) => c.empresa).filter(Boolean)
    ])
  );

  const companySummary = companyNames
    .map((emp) => {
      const list = filteredClicks.filter((c) => c.empresa === emp);
      const saibaMais = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("saiba mais")
      ).length;
      const zap = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("whatsapp")
      ).length;
      const video = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("video")
      ).length;
      const mapa = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("chegar")
      ).length;
      const insta = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("instagram")
      ).length;
      const site = list.filter((c) =>
        (c.acao || "").toLowerCase().includes("site")
      ).length;
      return {
        empresa: emp,
        saibaMais,
        zap,
        video,
        mapa,
        insta,
        site,
        total: saibaMais + zap + video + mapa + insta + site
      };
    })
    .sort((a, b) => b.total - a.total);

  const maxTotal = Math.max(1, ...companySummary.map((r) => r.total));

  function handleExportExcel() {
    const headers = [
      "Empresa Parceira",
      "Saiba Mais",
      "WhatsApp (Zap)",
      "Icone Video",
      "Icone Mapa",
      "Icone Instagram",
      "Icone Site",
      "Total de Acessos"
    ];
    const rows = companySummary.map((r) => [
      `"${r.empresa}"`,
      r.saibaMais,
      r.zap,
      r.video,
      r.mapa,
      r.insta,
      r.site,
      r.total
    ]);
    rows.push([
      '"TOTAL GERAL"',
      kpiSaibaMais,
      kpiZap,
      kpiVideo,
      kpiMapa,
      kpiInsta,
      kpiSite,
      filteredClicks.length
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(";"), ...rows.map((e) => e.join(";"))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-acessos-rota-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-teal-950 text-white">
        <Loader2 className="w-8 h-8 animate-spin text-teal-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-teal-950 px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl space-y-5"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Painel Rota Além das Águas
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Acesso restrito à administração
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              E-mail administrativo
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Senha
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-11 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-sm cursor-pointer"
          >
            {busy ? "Entrando..." : "Entrar no Painel"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-teal-900 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-bold">
          <CheckCircle2 className="w-4 h-4 text-teal-300" />
          {toast}
        </div>
      )}

      <header className="bg-teal-950 text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-base sm:text-lg">
              Admin • Rota Além das Águas
            </span>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full"
            >
              Ver Site <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <button
            onClick={() => signOut(auth)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-200 hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setTab("dashboard")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap ${
                tab === "dashboard"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Dashboard ({clicks.length})
            </button>

            <button
              onClick={() => setTab("experiencias")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap ${
                tab === "experiencias"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <Layers className="w-4 h-4" />
              Experiências ({partners.length})
            </button>

            <button
              onClick={() => setTab("book")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap ${
                tab === "book"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Book Digital ({bookPages.length})
            </button>

            <button
              onClick={() => setTab("slides")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap ${
                tab === "slides"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              Slides Topo ({slides.length})
            </button>

            <button
              onClick={() => setTab("secoes")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap ${
                tab === "secoes"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <LayoutTemplate className="w-4 h-4" />
              Banners, Essência & Rodapé
            </button>
          </div>

          <button
            onClick={handleSeedDefaultData}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer shadow-sm"
          >
            <Database className="w-4 h-4" />
            Importar Dados Iniciais
          </button>
        </div>

        {/* ABA 1: DASHBOARD EXECUTIVO */}
        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "ALL", label: "Todo Período" },
                  { id: "TODAY", label: "Hoje" },
                  { id: "7D", label: "7 Dias" },
                  { id: "30D", label: "30 Dias" }
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setFilterPeriod(p.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      filterPeriod === p.id
                        ? "bg-teal-600 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}

                <select
                  value={filterCompany}
                  onChange={(e) => setFilterCompany(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white"
                >
                  <option value="ALL">Todas as Empresas</option>
                  {companyNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" />
                Baixar Excel (.csv)
              </button>
            </div>

            {/* Cards KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-teal-950 text-white rounded-3xl p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-teal-300">
                  Total de Acessos
                </p>
                <p className="text-3xl font-black mt-1">{filteredClicks.length}</p>
                <p className="text-[11px] text-teal-200/80 mt-1">
                  Cliques registrados no período
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-sky-600">
                  Botão Saiba Mais
                </p>
                <p className="text-3xl font-black text-slate-900 mt-1">
                  {kpiSaibaMais}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Aberturas da página interna
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-emerald-600">
                  Botão Zap (WhatsApp)
                </p>
                <p className="text-3xl font-black text-slate-900 mt-1">{kpiZap}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Leads diretos no WhatsApp
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
                <p className="text-xs font-bold uppercase text-amber-600">
                  Ícones (Vídeo/Mapa/Insta)
                </p>
                <p className="text-3xl font-black text-slate-900 mt-1">
                  {kpiIcones}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Vídeo: {kpiVideo} • Mapa: {kpiMapa} • Insta: {kpiInsta}
                </p>
              </div>
            </div>

            {/* Gráfico de Ranking */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  Ranking de Engajamento por Empresa
                </h3>
                <div className="flex items-center gap-4 text-[11px] font-bold">
                  <span className="flex items-center gap-1.5 text-sky-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Saiba Mais
                  </span>
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Zap
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Ícones
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {companySummary.map((r) => {
                  const icones = r.video + r.mapa + r.insta + r.site;
                  return (
                    <div key={r.empresa} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-800">{r.empresa}</span>
                        <span className="text-slate-900">{r.total} cliques</span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          style={{ width: `${(r.saibaMais / maxTotal) * 100}%` }}
                          className="bg-sky-500 h-full"
                        />
                        <div
                          style={{ width: `${(r.zap / maxTotal) * 100}%` }}
                          className="bg-emerald-500 h-full"
                        />
                        <div
                          style={{ width: `${(icones / maxTotal) * 100}%` }}
                          className="bg-amber-400 h-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tabela Detalhada */}
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                    <tr>
                      <th className="p-3.5">Empresa Parceira</th>
                      <th className="p-3.5 text-center text-sky-700">Saiba Mais</th>
                      <th className="p-3.5 text-center text-emerald-700">Zap</th>
                      <th className="p-3.5 text-center">Vídeo</th>
                      <th className="p-3.5 text-center">Mapa</th>
                      <th className="p-3.5 text-center">Instagram</th>
                      <th className="p-3.5 text-center">Site</th>
                      <th className="p-3.5 text-center font-black">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {companySummary.map((r) => (
                      <tr key={r.empresa} className="hover:bg-slate-50">
                        <td className="p-3.5 font-bold text-slate-900">{r.empresa}</td>
                        <td className="p-3.5 text-center font-bold text-sky-700">
                          {r.saibaMais}
                        </td>
                        <td className="p-3.5 text-center font-bold text-emerald-700">
                          {r.zap}
                        </td>
                        <td className="p-3.5 text-center text-slate-600">{r.video}</td>
                        <td className="p-3.5 text-center text-slate-600">{r.mapa}</td>
                        <td className="p-3.5 text-center text-slate-600">{r.insta}</td>
                        <td className="p-3.5 text-center text-slate-600">{r.site}</td>
                        <td className="p-3.5 text-center font-black text-teal-900 bg-teal-50/40">
                          {r.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: EXPERIÊNCIAS */}
        {tab === "experiencias" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Empresas e Experiências (Cards & Página Interna 3:2)
              </h2>
              <button
                onClick={() =>
                  setEditingPartner({
                    ...EMPTY_PARTNER,
                    order: partners.length + 1
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nova Experiência
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {partners.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4 shadow-sm"
                >
                  <img
                    src={p.image}
                    alt={p.namePt}
                    className="w-24 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-[11px] font-bold text-teal-700 uppercase">
                      #{p.order} • {p.categoryPt}
                    </span>
                    <h3 className="font-extrabold text-slate-900 truncate">
                      {p.namePt}
                    </h3>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => setEditingPartner(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-100 text-slate-800 text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        onClick={() => handleDeletePartner(p.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 3: BOOK DIGITAL DE EXPERIÊNCIAS */}
        {tab === "book" && (
          <div className="space-y-6 max-w-5xl">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Páginas do Book Digital (`/book-experiencias`)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Envie todas as lâminas do Book em lote (Proporção recomendada: <strong>16:11 ou 3:2</strong> — ex: 1600x1100 px). Elas aparecerão como slide interativo.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/book-experiencias"
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
                  >
                    Visualizar Book <ExternalLink className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={handleSaveBook}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold cursor-pointer shadow"
                  >
                    <Save className="w-4 h-4" />
                    {busy ? "Salvando..." : "Salvar Ordem & Publicar"}
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-teal-50/70 border border-dashed border-teal-300 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-extrabold text-teal-950">
                    Enviar várias páginas de uma vez
                  </p>
                  <p className="text-xs text-teal-800/80">
                    Selecione todas as imagens (1.jpg, 2.jpg, 3.jpg...) e elas serão ordenadas automaticamente.
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold cursor-pointer shrink-0 shadow-sm">
                  <Upload className="w-4 h-4" />
                  {uploading ? "Enviando Páginas..." : "Selecionar Fotos do Book"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => handleUploadMultipleBookPages(e.target.files)}
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="Ou cole a URL de uma página do Book (https://...)"
                  value={newBookUrl}
                  onChange={(e) => setNewBookUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBookUrl.trim()) return;
                    setBookPages((prev) => [...prev, newBookUrl.trim()]);
                    setNewBookUrl("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  + Adicionar URL
                </button>
              </div>

              {bookPages.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  Nenhuma página enviada ainda. Clique em <strong>Selecionar Fotos do Book</strong> acima.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-2">
                  {bookPages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[16/11] bg-slate-200">
                        <img
                          src={imgUrl}
                          alt={`Página ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-teal-950/85 text-white text-[11px] font-extrabold">
                          Página {idx + 1}
                        </span>
                      </div>

                      <div className="p-2 flex items-center justify-between gap-1 bg-white">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveBookPage(idx, -1)}
                            disabled={idx === 0}
                            title="Mover para trás"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBookPage(idx, 1)}
                            disabled={idx === bookPages.length - 1}
                            title="Mover para frente"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setBookPages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          title="Excluir página"
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 4: SLIDES */}
        {tab === "slides" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Slides do Topo (Hero 3:1)
              </h2>
              <button
                onClick={() =>
                  setEditingSlide({ ...EMPTY_SLIDE, order: slides.length + 1 })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Slide
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {slides.map((s) => (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                >
                  <div className="aspect-[3/1] bg-slate-200">
                    <img
                      src={s.image}
                      alt={s.titlePt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-teal-700 uppercase">
                        Slide #{s.order}
                      </span>
                      <h3 className="font-extrabold text-slate-900 truncate">
                        {s.titlePt}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setEditingSlide(s)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-100 text-xs font-bold cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteSlide(s.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 5: BANNERS, VÍDEO, ESSÊNCIA, PARCEIROS, APOIO & RODAPÉ */}
        {tab === "secoes" && (
          <form onSubmit={handleSaveHomeSections} className="space-y-6 max-w-4xl">
            {/* SEÇÃO 1: BANNERS ABAIXO DOS CARDS */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    1. Banners Abaixo dos Cards (Proporção 6:1 — 1200 x 200 px)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Envie novas artes, altere os links de destino ou adicione banners extras.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setHomeConfig((prev) => ({
                      ...prev,
                      extraBanners: [
                        ...(prev.extraBanners || []),
                        {
                          id: `banner-${Date.now()}`,
                          title: "Banner Extra",
                          image: "",
                          link: ""
                        }
                      ]
                    }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Banner Extra
                </button>
              </div>

              {/* Banner Novas Adesões */}
              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Banner Novas Adesões • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">6:1</span> (1200 x 200 px)
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? "..." : "Enviar Foto"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], (url) =>
                          setHomeConfig({ ...homeConfig, bannerAdesoesImg: url })
                        )
                      }
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="URL da Imagem (deixe vazio p/ padrão)"
                    value={homeConfig.bannerAdesoesImg}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, bannerAdesoesImg: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Link de Destino (ex: https://wa.me/...)"
                    value={homeConfig.bannerAdesoesLink}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, bannerAdesoesLink: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                  />
                </div>
              </div>

              {/* Banner Catálogo / Book */}
              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Banner Catálogo / Book de Experiências • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">6:1</span> (1200 x 200 px)
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? "..." : "Enviar Foto"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], (url) =>
                          setHomeConfig({ ...homeConfig, bannerCatalogoImg: url })
                        )
                      }
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="URL da Imagem (deixe vazio p/ padrão)"
                    value={homeConfig.bannerCatalogoImg}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, bannerCatalogoImg: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Link de Destino (padrão: /book-experiencias)"
                    value={homeConfig.bannerCatalogoLink}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, bannerCatalogoLink: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                  />
                </div>
              </div>

              {/* Banners Extras */}
              {(homeConfig.extraBanners || []).map((b, idx) => (
                <div key={b.id || idx} className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-teal-950">
                      Banner Extra #{idx + 1} • Proporção 6:1 (1200 x 200 px)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? "..." : "Enviar Foto"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadImage(e.target.files?.[0], (url) => {
                              const copy = [...(homeConfig.extraBanners || [])];
                              copy[idx] = { ...b, image: url };
                              setHomeConfig({ ...homeConfig, extraBanners: copy });
                            })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setHomeConfig({
                            ...homeConfig,
                            extraBanners: (homeConfig.extraBanners || []).filter(
                              (_, i) => i !== idx
                            )
                          })
                        }
                        className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="URL da Imagem do Banner"
                      value={b.image}
                      onChange={(e) => {
                        const copy = [...(homeConfig.extraBanners || [])];
                        copy[idx] = { ...b, image: e.target.value };
                        setHomeConfig({ ...homeConfig, extraBanners: copy });
                      }}
                      className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Link de Destino (https://... ou /pagina)"
                      value={b.link}
                      onChange={(e) => {
                        const copy = [...(homeConfig.extraBanners || [])];
                        copy[idx] = { ...b, link: e.target.value };
                        setHomeConfig({ ...homeConfig, extraBanners: copy });
                      }}
                      className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* SEÇÃO 2: VÍDEO & MAPA COMO CHEGAR */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                2. Vídeo Horizontal (16:9) & Mapa Como Chegar (1:1)
              </h3>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1">
                  URL Vídeo Horizontal (YouTube ou link direto .mp4) • Proporção: <span className="px-2 py-0.5 rounded bg-purple-700 text-white">16:9 (1920 x 1080 px)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... ou https://.../video.mp4"
                  value={homeConfig.promoVideoUrl}
                  onChange={(e) =>
                    setHomeConfig({ ...homeConfig, promoVideoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs"
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Mapa Ilustrado Como Chegar • Proporção: <span className="px-2 py-0.5 rounded bg-slate-800 text-white">1:1 (1000 x 1000 px)</span>
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Enviar Mapa
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleUploadImage(e.target.files?.[0], (url) =>
                          setHomeConfig({ ...homeConfig, mapaComoChegarImg: url })
                        )
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={homeConfig.mapaComoChegarImg}
                  onChange={(e) =>
                    setHomeConfig({ ...homeConfig, mapaComoChegarImg: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                />
              </div>
            </div>

            {/* SEÇÃO 3: NOSSA ESSÊNCIA (TEXTOS + FOTO 3:2) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    3. Seção Nossa Essência (Textos & Foto 3:2 — 1200 x 800 px)
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                    Edite a etiqueta, o título, os 2 parágrafos e a foto (tradução EN automática ao salvar).
                  </p>
                </div>
              </div>

              {/* Foto 3:2 com Preview */}
              <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/80 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-36 aspect-[3/2] rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0">
                  {homeConfig.essenciaImg ? (
                    <img
                      src={homeConfig.essenciaImg}
                      alt="Preview Nossa Essência"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                      Sem Foto
                    </div>
                  )}
                </div>

                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-teal-950">
                      Foto da Seção • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:2 (1200 x 800 px)</span>
                    </label>
                    <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? "..." : "Enviar Foto"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadImage(e.target.files?.[0], (url) =>
                            setHomeConfig({ ...homeConfig, essenciaImg: url })
                          )
                        }
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={homeConfig.essenciaImg}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaImg: e.target.value })
                    }
                    placeholder="URL da foto ou envie pelo botão acima"
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                  />
                </div>
              </div>

              {/* Etiqueta + Título em 3 partes */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Etiqueta Superior
                  </label>
                  <input
                    type="text"
                    value={homeConfig.essenciaBadgePt || ""}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaBadgePt: e.target.value })
                    }
                    placeholder="NOSSA ESSÊNCIA"
                    className="w-full px-3 py-2 rounded-xl border text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título (Início)
                  </label>
                  <input
                    type="text"
                    value={homeConfig.essenciaTitleStartPt || ""}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaTitleStartPt: e.target.value })
                    }
                    placeholder="Descubra a"
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-teal-700 mb-1">
                    Título (Destaque Verde)
                  </label>
                  <input
                    type="text"
                    value={homeConfig.essenciaTitleHighlightPt || ""}
                    onChange={(e) =>
                      setHomeConfig({
                        ...homeConfig,
                        essenciaTitleHighlightPt: e.target.value
                      })
                    }
                    placeholder="Verdadeira Alma"
                    className="w-full px-3 py-2 rounded-xl border border-teal-300 bg-teal-50/40 text-xs font-bold text-teal-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Título (Final)
                  </label>
                  <input
                    type="text"
                    value={homeConfig.essenciaTitleEndPt || ""}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaTitleEndPt: e.target.value })
                    }
                    placeholder="do Sul de Goiás"
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
              </div>

              {/* 2 Parágrafos */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Parágrafo 1
                  </label>
                  <textarea
                    rows={3}
                    value={homeConfig.essenciaP1Pt || ""}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaP1Pt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Parágrafo 2 (opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={homeConfig.essenciaP2Pt || ""}
                    onChange={(e) =>
                      setHomeConfig({ ...homeConfig, essenciaP2Pt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* SEÇÃO 4: AGÊNCIAS PARCEIRAS */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    4. Agências Parceiras (Proporção 3:2 — 900 x 600 px)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Envie as logos das agências parceiras, configure WhatsApp/Instagram ou adicione novas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setAgencies((prev) => [
                      ...prev,
                      {
                        id: `agencia-${Date.now()}`,
                        name: "Nova Agência",
                        logo: "",
                        whatsapp: "",
                        instagram: ""
                      }
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Agência
                </button>
              </div>

              <div className="space-y-3">
                {agencies.map((ag, idx) => (
                  <div
                    key={ag.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-3"
                  >
                    <div className="w-24 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {ag.logo ? (
                        <img
                          src={ag.logo}
                          alt={ag.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400">
                          Sem Foto
                        </span>
                      )}
                    </div>

                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={ag.name}
                        onChange={(e) => {
                          const copy = [...agencies];
                          copy[idx] = { ...ag, name: e.target.value };
                          setAgencies(copy);
                        }}
                        placeholder="Nome da Agência"
                        className="px-3 py-2 rounded-lg border bg-white text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={ag.logo}
                        onChange={(e) => {
                          const copy = [...agencies];
                          copy[idx] = { ...ag, logo: e.target.value };
                          setAgencies(copy);
                        }}
                        placeholder="URL Logo 3:2 (ou envie ao lado)"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={ag.whatsapp || ""}
                        onChange={(e) => {
                          const copy = [...agencies];
                          copy[idx] = { ...ag, whatsapp: e.target.value };
                          setAgencies(copy);
                        }}
                        placeholder="Link WhatsApp"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={ag.instagram || ""}
                        onChange={(e) => {
                          const copy = [...agencies];
                          copy[idx] = { ...ag, instagram: e.target.value };
                          setAgencies(copy);
                        }}
                        placeholder="Link Instagram"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? "..." : "Enviar Foto"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadImage(e.target.files?.[0], (url) => {
                              const copy = [...agencies];
                              copy[idx] = { ...ag, logo: url };
                              setAgencies(copy);
                            })
                          }
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleDeleteAgency(ag.id)}
                        title="Remover agência"
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SEÇÃO 5: PATROCÍNIO OFICIAL / ANUNCIE AQUI */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    5. Patrocínio Oficial / Anuncie Aqui (Proporção 16:9 — 960 x 540 px)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Envie os banners dos patrocinadores oficiais ou adicione novos espaços.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSponsors((prev) => [
                      ...prev,
                      {
                        id: `pat-${Date.now()}`,
                        title: `Anuncie Aqui ${prev.length + 1}`,
                        image: "",
                        link: ""
                      }
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Banner Patrocínio
                </button>
              </div>

              <div className="space-y-3">
                {sponsors.map((sp, idx) => (
                  <div
                    key={sp.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-3"
                  >
                    <div className="w-28 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {sp.image ? (
                        <img
                          src={sp.image}
                          alt={sp.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 text-center px-1">
                          Anuncie Aqui
                        </span>
                      )}
                    </div>

                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={sp.title}
                        onChange={(e) => {
                          const copy = [...sponsors];
                          copy[idx] = { ...sp, title: e.target.value };
                          setSponsors(copy);
                        }}
                        placeholder="Título do Espaço"
                        className="px-3 py-2 rounded-lg border bg-white text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={sp.image}
                        onChange={(e) => {
                          const copy = [...sponsors];
                          copy[idx] = { ...sp, image: e.target.value };
                          setSponsors(copy);
                        }}
                        placeholder="URL Banner 16:9 (ou envie ao lado)"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={sp.link}
                        onChange={(e) => {
                          const copy = [...sponsors];
                          copy[idx] = { ...sp, link: e.target.value };
                          setSponsors(copy);
                        }}
                        placeholder="Link de Destino"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? "..." : "Enviar Foto"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadImage(e.target.files?.[0], (url) => {
                              const copy = [...sponsors];
                              copy[idx] = { ...sp, image: url };
                              setSponsors(copy);
                            })
                          }
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleDeleteSponsor(sp.id)}
                        title="Remover patrocinador"
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SEÇÃO 6: APOIO INSTITUCIONAL (1:1 — 500 x 500 px) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    6. Apoio Institucional (Proporção 1:1 — 500 x 500 px)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Envie as logos do SEBRAE, Prefeituras e instituições apoiadoras.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSupporters((prev) => [
                      ...prev,
                      { id: `apoio-${Date.now()}`, name: "Novo Apoiador", logo: "" }
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Apoiador
                </button>
              </div>

              <div className="space-y-3">
                {supporters.map((sup, idx) => (
                  <div
                    key={sup.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-center gap-3"
                  >
                    <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                      {sup.logo ? (
                        <img
                          src={sup.logo}
                          alt={sup.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 text-center">
                          Sem Logo
                        </span>
                      )}
                    </div>

                    <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={sup.name}
                        onChange={(e) => {
                          const copy = [...supporters];
                          copy[idx] = { ...sup, name: e.target.value };
                          setSupporters(copy);
                        }}
                        placeholder="Nome da Instituição (ex: SEBRAE)"
                        className="px-3 py-2 rounded-lg border bg-white text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={sup.logo}
                        onChange={(e) => {
                          const copy = [...supporters];
                          copy[idx] = { ...sup, logo: e.target.value };
                          setSupporters(copy);
                        }}
                        placeholder="URL da Logo (ou envie ao lado)"
                        className="px-3 py-2 rounded-lg border bg-white text-xs"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploading ? "..." : "Enviar Logo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadImage(e.target.files?.[0], (url) => {
                              const copy = [...supporters];
                              copy[idx] = { ...sup, logo: url };
                              setSupporters(copy);
                            })
                          }
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleDeleteSupporter(sup.id)}
                        title="Remover apoiador"
                        className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SEÇÃO 7: RODAPÉ */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                7. Rodapé 100% Editável (Português & Inglês)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Descrição Institucional (PT)
                  </label>
                  <textarea
                    rows={3}
                    value={footerConfig.descPt}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, descPt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Descrição Institucional (EN)
                  </label>
                  <textarea
                    rows={3}
                    value={footerConfig.descEn}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, descEn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Cidades da Rota
                  </label>
                  <input
                    type="text"
                    value={footerConfig.citiesText}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, citiesText: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    @ do Instagram
                  </label>
                  <input
                    type="text"
                    value={footerConfig.instagramHandle}
                    onChange={(e) =>
                      setFooterConfig({
                        ...footerConfig,
                        instagramHandle: e.target.value
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Link Completo Instagram
                  </label>
                  <input
                    type="url"
                    value={footerConfig.instagramUrl}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, instagramUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Texto Canal Oficial (PT)
                  </label>
                  <input
                    type="text"
                    value={footerConfig.socialDescPt}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, socialDescPt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Texto Direitos Autorais (PT)
                  </label>
                  <input
                    type="text"
                    value={footerConfig.copyrightPt}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, copyrightPt: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome Desenvolvedor
                  </label>
                  <input
                    type="text"
                    value={footerConfig.devName}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, devName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Link Desenvolvedor
                  </label>
                  <input
                    type="url"
                    value={footerConfig.devUrl}
                    onChange={(e) =>
                      setFooterConfig({ ...footerConfig, devUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-sm cursor-pointer shadow"
            >
              <Save className="w-4 h-4" />
              {busy ? "Salvando..." : "Salvar Todas as Seções da Home"}
            </button>
          </form>
        )}
      </main>

      {/* MODAL DE EDIÇÃO DE EXPERIÊNCIA */}
      {editingPartner && (
        <div className="fixed inset-0 z-50 bg-black/75 overflow-y-auto p-4 flex items-start justify-center">
          <form
            onSubmit={handleSavePartner}
            className="bg-white rounded-3xl w-full max-w-3xl p-6 sm:p-8 my-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {editingPartner.id ? "Editar Experiência" : "Nova Experiência"}
                </h3>
                <p className="text-xs text-teal-700 flex items-center gap-1 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" /> Tradução PT → EN automática ao salvar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="p-2 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome da Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={editingPartner.namePt}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, namePt: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ordem de Exibição
                </label>
                <input
                  type="number"
                  value={editingPartner.order}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, order: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Categoria
                </label>
                <input
                  type="text"
                  required
                  value={editingPartner.categoryPt}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, categoryPt: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cidade - UF
                </label>
                <input
                  type="text"
                  value={editingPartner.city}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, city: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Descrição Curta (Card da Home) *
              </label>
              <textarea
                rows={2}
                required
                value={editingPartner.shortDescPt}
                onChange={(e) =>
                  setEditingPartner({ ...editingPartner, shortDescPt: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Descrição Completa (Página Interna Saiba Mais)
              </label>
              <textarea
                rows={4}
                value={editingPartner.fullDescPt}
                onChange={(e) =>
                  setEditingPartner({ ...editingPartner, fullDescPt: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-teal-950">
                  Foto Principal (Card + Topo Saiba Mais) • Proporção IA: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:2</span> • Tamanho: <strong>1200 x 800 px</strong>
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Enviando..." : "Enviar Foto"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) =>
                        setEditingPartner({ ...editingPartner, image: url })
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                required
                placeholder="Cole a URL ou envie acima"
                value={editingPartner.image}
                onChange={(e) =>
                  setEditingPartner({ ...editingPartner, image: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
              />
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-extrabold text-slate-800">
                    Galeria de Fotos (Aparece logo abaixo do topo) • Proporção IA: <span className="px-2 py-0.5 rounded bg-slate-800 text-white">3:2 (1200 x 800 px)</span>
                  </label>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Clique em <strong>Tornar Principal</strong> em qualquer foto para usá-la na capa do card e no topo da página interna.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  + Adicionar Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) =>
                        setEditingPartner((prev) => ({
                          ...prev,
                          image: prev.image || url,
                          gallery: [...(prev.gallery || []), url]
                        }))
                      )
                    }
                  />
                </label>
              </div>

              {(editingPartner.gallery || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {editingPartner.gallery.map((gUrl, idx) => {
                    const isMain = editingPartner.image === gUrl;
                    return (
                      <div
                        key={idx}
                        className={`group relative aspect-[3/2] rounded-xl overflow-hidden border-2 transition-all ${
                          isMain
                            ? "border-teal-600 ring-2 ring-teal-500/30"
                            : "border-slate-200 hover:border-teal-400"
                        }`}
                      >
                        <img
                          src={gUrl}
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />

                        {isMain ? (
                          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 bg-teal-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
                            <Star className="w-2.5 h-2.5 fill-current" /> Principal
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetGalleryMainPhoto(gUrl, idx)}
                            className="absolute inset-x-1.5 bottom-1.5 py-1 px-2 rounded-lg bg-slate-950/85 hover:bg-teal-600 text-white text-[10px] font-bold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all cursor-pointer text-center shadow"
                          >
                            Tornar Principal
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setEditingPartner((prev) => {
                              const nextGallery = (prev.gallery || []).filter(
                                (_, i) => i !== idx
                              );
                              return {
                                ...prev,
                                gallery: nextGallery,
                                image:
                                  prev.image === gUrl
                                    ? nextGallery[0] || ""
                                    : prev.image
                              };
                            })
                          }
                          title="Remover foto da galeria"
                          className="absolute top-1.5 right-1.5 bg-red-600 hover:bg-red-500 text-white rounded-full p-1 cursor-pointer shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-xs font-extrabold text-slate-800">
                Vídeos da Experiência via Link (Aparecem abaixo da Galeria) • <span className="px-2 py-0.5 rounded bg-purple-700 text-white">YouTube, Shorts, Google Drive ou MP4</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://youtube.com/shorts/... ou https://drive.google.com/file/d/... ou .mp4"
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newVideoUrl.trim()) return;
                    setEditingPartner({
                      ...editingPartner,
                      verticalVideos: [
                        ...(editingPartner.verticalVideos || []),
                        newVideoUrl.trim()
                      ]
                    });
                    setNewVideoUrl("");
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-700 text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  + Adicionar Vídeo
                </button>
              </div>
              {(editingPartner.verticalVideos || []).map((v, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-xs bg-white px-3 py-1.5 rounded-lg border"
                >
                  <span className="truncate font-medium text-slate-700">
                    Vídeo #{i + 1}: {v}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingPartner({
                        ...editingPartner,
                        verticalVideos: editingPartner.verticalVideos.filter(
                          (_, idx) => idx !== i
                        )
                      })
                    }
                    className="text-red-600 font-bold ml-2 cursor-pointer shrink-0"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Link do WhatsApp
                </label>
                <input
                  type="url"
                  value={editingPartner.whatsapp}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, whatsapp: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Link Google Maps
                </label>
                <input
                  type="url"
                  value={editingPartner.maps}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, maps: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Link do Instagram
                </label>
                <input
                  type="url"
                  value={editingPartner.instagram}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, instagram: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Site Oficial (Opcional)
                </label>
                <input
                  type="url"
                  value={editingPartner.siteUrl}
                  onChange={(e) =>
                    setEditingPartner({ ...editingPartner, siteUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-extrabold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {busy ? "Salvando..." : "Salvar Experiência"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE SLIDE */}
      {editingSlide && (
        <div className="fixed inset-0 z-50 bg-black/75 overflow-y-auto p-4 flex items-center justify-center">
          <form
            onSubmit={handleSaveSlide}
            className="bg-white rounded-3xl w-full max-w-2xl p-6 sm:p-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-xl font-extrabold text-slate-900">
                {editingSlide.id ? "Editar Slide do Topo" : "Novo Slide do Topo"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSlide(null)}
                className="p-2 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-teal-950">
                  Imagem do Banner • Proporção Ideal: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:1 (Panoramic)</span> • Tamanho: <strong>1920 x 640 px</strong>
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? "Enviando..." : "Enviar Banner"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) =>
                        setEditingSlide({ ...editingSlide, image: url })
                      )
                    }
                  />
                </label>
              </div>
              <input
                type="text"
                required
                value={editingSlide.image}
                onChange={(e) =>
                  setEditingSlide({ ...editingSlide, image: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Etiqueta Superior (Cidades / Tema)
                </label>
                <input
                  type="text"
                  value={editingSlide.badgePt}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, badgePt: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ordem
                </label>
                <input
                  type="number"
                  value={editingSlide.order}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, order: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Título Principal do Slide *
              </label>
              <input
                type="text"
                required
                value={editingSlide.titlePt}
                onChange={(e) =>
                  setEditingSlide({ ...editingSlide, titlePt: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Subtítulo / Descrição do Slide
              </label>
              <textarea
                rows={2}
                value={editingSlide.subtitlePt}
                onChange={(e) =>
                  setEditingSlide({ ...editingSlide, subtitlePt: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t">
              <button
                type="button"
                onClick={() => setEditingSlide(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-extrabold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {busy ? "Salvando..." : "Salvar Slide"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
