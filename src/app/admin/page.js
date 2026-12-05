"use client";

import { useState, useEffect, useMemo } from "react";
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
  ExternalLink,
  CheckCircle2,
  Loader2,
  Sparkles,
  Download,
  MessageCircle,
  Info,
  MousePointerClick,
  Play,
  MapPin,
  Instagram,
  Globe,
  TrendingUp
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

function classifyAction(acaoRaw = "") {
  const a = acaoRaw.toLowerCase();
  if (a.includes("saiba mais") || a.includes("detalhes") || a.includes("abrir")) {
    return "saibaMais";
  }
  if (a.includes("whatsapp") || a.includes("zap")) {
    return "zap";
  }
  if (a.includes("video") || a.includes("vídeo")) {
    return "video";
  }
  if (a.includes("chegar") || a.includes("mapa") || a.includes("maps")) {
    return "mapa";
  }
  if (a.includes("instagram")) {
    return "instagram";
  }
  if (a.includes("site")) {
    return "site";
  }
  return "outros";
}

function parseBrDate(dateStr = "") {
  const parts = dateStr.split("/");
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts.map(Number);
  if (!dd || !mm || !yyyy) return null;
  return new Date(yyyy, mm - 1, dd);
}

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
  const [homeConfig, setHomeConfig] = useState(DEFAULT_HOME_CONFIG);
  const [footerConfig, setFooterConfig] = useState(DEFAULT_FOOTER_CONFIG);
  const [agencies, setAgencies] = useState(DEFAULT_AGENCIES);
  const [sponsors, setSponsors] = useState(DEFAULT_SPONSORS);

  // Filtros do Dashboard
  const [periodFilter, setPeriodFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");

  const [editingPartner, setEditingPartner] = useState(null);
  const [editingSlide, setEditingSlide] = useState(null);
  const [newVideoUrl, setNewVideoUrl] = useState("");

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

      const cSnap = await getDocs(query(collection(db, "cliques"), limit(5000)));
      setClicks(cSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const cfgSnap = await getDoc(doc(db, "config", "home"));
      if (cfgSnap.exists()) {
        setHomeConfig((prev) => ({ ...prev, ...cfgSnap.data() }));
      }

      const ftSnap = await getDoc(doc(db, "config", "footer"));
      if (ftSnap.exists()) {
        setFooterConfig((prev) => ({ ...prev, ...ftSnap.data() }));
      }

      const agSnap = await getDocs(collection(db, "agencias"));
      if (!agSnap.empty) {
        setAgencies(agSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }

      const spSnap = await getDocs(collection(db, "patrocinadores"));
      if (!spSnap.empty) {
        setSponsors(spSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    } catch (err) {
      console.error(err);
    }
  }

  // Filtragem e agregação do Dashboard
  const filteredClicks = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return clicks.filter((c) => {
      if (companyFilter !== "ALL" && c.empresa !== companyFilter) return false;
      if (periodFilter === "ALL") return true;

      const d = parseBrDate(c.data);
      if (!d) return true;

      if (periodFilter === "TODAY") {
        return d.getTime() === todayStart.getTime();
      }
      if (periodFilter === "7D") {
        const diffDays = (todayStart - d) / (1000 * 60 * 60 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }
      if (periodFilter === "30D") {
        const diffDays = (todayStart - d) / (1000 * 60 * 60 * 24);
        return diffDays >= 0 && diffDays <= 30;
      }
      return true;
    });
  }, [clicks, periodFilter, companyFilter]);

  const dashboardStats = useMemo(() => {
    const totals = {
      total: 0,
      saibaMais: 0,
      zap: 0,
      video: 0,
      mapa: 0,
      instagram: 0,
      site: 0,
      iconesTotal: 0
    };

    const byCompanyMap = new Map();

    // Inicializa com todas as empresas cadastradas para aparecerem mesmo com 0 cliques
    partners.forEach((p) => {
      if (companyFilter === "ALL" || companyFilter === p.namePt) {
        byCompanyMap.set(p.namePt, {
          empresa: p.namePt,
          categoria: p.categoryPt || "-",
          cidade: p.city || "-",
          saibaMais: 0,
          zap: 0,
          video: 0,
          mapa: 0,
          instagram: 0,
          site: 0,
          iconesTotal: 0,
          total: 0
        });
      }
    });

    filteredClicks.forEach((c) => {
      const emp = c.empresa || "Outros";
      const type = classifyAction(c.acao);

      totals.total += 1;
      if (type === "saibaMais") totals.saibaMais += 1;
      else if (type === "zap") totals.zap += 1;
      else {
        totals.iconesTotal += 1;
        if (totals[type] !== undefined) totals[type] += 1;
      }

      if (!byCompanyMap.has(emp)) {
        byCompanyMap.set(emp, {
          empresa: emp,
          categoria: "-",
          cidade: "-",
          saibaMais: 0,
          zap: 0,
          video: 0,
          mapa: 0,
          instagram: 0,
          site: 0,
          iconesTotal: 0,
          total: 0
        });
      }

      const row = byCompanyMap.get(emp);
      row.total += 1;
      if (type === "saibaMais") row.saibaMais += 1;
      else if (type === "zap") row.zap += 1;
      else {
        row.iconesTotal += 1;
        if (row[type] !== undefined) row[type] += 1;
      }
    });

    const ranking = Array.from(byCompanyMap.values()).sort(
      (a, b) => b.total - a.total
    );

    const maxClicks = ranking.length > 0 ? Math.max(ranking[0].total, 1) : 1;

    return { totals, ranking, maxClicks };
  }, [filteredClicks, partners, companyFilter]);

  function handleExportExcel() {
    const headers = [
      "Empresa Parceira",
      "Categoria",
      "Cidade",
      "Saiba Mais",
      "WhatsApp (Zap)",
      "Icone Video",
      "Icone Mapa",
      "Icone Instagram",
      "Site Oficial",
      "Total Icones",
      "Total Geral de Acessos"
    ];

    const rows = dashboardStats.ranking.map((r) => [
      `"${(r.empresa || "").replace(/"/g, '""')}"`,
      `"${(r.categoria || "").replace(/"/g, '""')}"`,
      `"${(r.cidade || "").replace(/"/g, '""')}"`,
      r.saibaMais,
      r.zap,
      r.video,
      r.mapa,
      r.instagram,
      r.site,
      r.iconesTotal,
      r.total
    ]);

    // Linha de Total Geral no final da planilha
    rows.push([
      '"TOTAL GERAL"',
      '""',
      '""',
      dashboardStats.totals.saibaMais,
      dashboardStats.totals.zap,
      dashboardStats.totals.video,
      dashboardStats.totals.mapa,
      dashboardStats.totals.instagram,
      dashboardStats.totals.site,
      dashboardStats.totals.iconesTotal,
      dashboardStats.totals.total
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(";"), ...rows.map((e) => e.join(";"))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `relatorio-acessos-rota-${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify("Planilha Excel exportada com sucesso!");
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
      await setDoc(doc(db, "config", "home"), DEFAULT_HOME_CONFIG);
      await setDoc(doc(db, "config", "footer"), DEFAULT_FOOTER_CONFIG);
      for (const ag of DEFAULT_AGENCIES) {
        await setDoc(doc(db, "agencias", ag.id), ag);
      }
      for (const sp of DEFAULT_SPONSORS) {
        await setDoc(doc(db, "patrocinadores", sp.id), sp);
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

  async function handleSaveHomeSections(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await setDoc(doc(db, "config", "home"), homeConfig);
      await setDoc(doc(db, "config", "footer"), footerConfig);
      for (const ag of agencies) {
        await setDoc(doc(db, "agencias", ag.id), ag);
      }
      for (const sp of sponsors) {
        await setDoc(doc(db, "patrocinadores", sp.id), sp);
      }
      notify("Banners, vídeo, parceiros e rodapé salvos com sucesso!");
    } catch (err) {
      alert("Erro ao salvar seções: " + err.message);
    } finally {
      setBusy(false);
    }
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
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setTab("dashboard")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "dashboard"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Dashboard & Relatórios ({clicks.length})
            </button>

            <button
              onClick={() => setTab("experiencias")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "experiencias"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <Layers className="w-4 h-4" />
              Experiências ({partners.length})
            </button>

            <button
              onClick={() => setTab("slides")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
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
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                tab === "secoes"
                  ? "bg-teal-600 text-white shadow"
                  : "bg-white text-slate-700"
              }`}
            >
              <LayoutTemplate className="w-4 h-4" />
              Banners, Vídeo, Parceiros & Rodapé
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

        {/* ABA 1: DASHBOARD EXECUTIVO & EXPORTAÇÃO EXCEL */}
        {tab === "dashboard" && (
          <div className="space-y-6">
            {/* Cabeçalho Executivo com Filtros e Botão Excel */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-teal-600">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Indicadores de Desempenho
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Dashboard de Acessos por Empresa e Botão
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Filtro Período */}
                <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: "ALL", label: "Todo Período" },
                    { id: "TODAY", label: "Hoje" },
                    { id: "7D", label: "7 Dias" },
                    { id: "30D", label: "30 Dias" }
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPeriodFilter(p.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        periodFilter === p.id
                          ? "bg-white text-teal-800 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Filtro Empresa */}
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="ALL">Todas as Empresas</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.namePt}>
                      {p.namePt}
                    </option>
                  ))}
                </select>

                {/* Botão Exportar Excel */}
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Baixar Excel (.csv)
                </button>
              </div>
            </div>

            {/* 4 Cards de KPIs Principais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-teal-900 to-teal-950 text-white rounded-3xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-200">
                    Total de Acessos
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                    <MousePointerClick className="w-5 h-5 text-teal-300" />
                  </div>
                </div>
                <p className="text-3xl font-black">{dashboardStats.totals.total}</p>
                <p className="text-[11px] text-teal-200/80 mt-1">
                  Soma de todos os botões e ícones
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Saiba Mais (Página)
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                    <Info className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-3xl font-black text-slate-900">
                  {dashboardStats.totals.saibaMais}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Visitas na página interna do parceiro
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Cliques no Zap
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-3xl font-black text-emerald-600">
                  {dashboardStats.totals.zap}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Conversões diretas para atendimento
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Ícones (Vídeo/Mapa/Insta)
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
                    <Instagram className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-3xl font-black text-slate-900">
                  {dashboardStats.totals.iconesTotal}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Vídeo: {dashboardStats.totals.video} • Mapa: {dashboardStats.totals.mapa} • Insta: {dashboardStats.totals.instagram}
                </p>
              </div>
            </div>

            {/* Gráfico Visual de Barras Horizontais (Ranking para Reunião) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Ranking de Engajamento por Empresa
                  </h3>
                  <p className="text-xs text-slate-500">
                    Distribuição visual entre Saiba Mais, WhatsApp e Ícones
                  </p>
                </div>
                <div className="hidden sm:flex items-center gap-4 text-[11px] font-bold">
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

              <div className="space-y-3.5">
                {dashboardStats.ranking.map((row, index) => {
                  const pctSaiba = (row.saibaMais / dashboardStats.maxClicks) * 100;
                  const pctZap = (row.zap / dashboardStats.maxClicks) * 100;
                  const pctIcones = (row.iconesTotal / dashboardStats.maxClicks) * 100;

                  return (
                    <div key={row.empresa} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          <span className="text-teal-600 mr-1.5">#{index + 1}</span>
                          {row.empresa}
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {row.total} {row.total === 1 ? "acesso" : "acessos"}
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                        <div
                          style={{ width: `${pctSaiba}%` }}
                          className="bg-sky-500 h-full transition-all duration-500"
                          title={`Saiba Mais: ${row.saibaMais}`}
                        />
                        <div
                          style={{ width: `${pctZap}%` }}
                          className="bg-emerald-500 h-full transition-all duration-500"
                          title={`Zap: ${row.zap}`}
                        />
                        <div
                          style={{ width: `${pctIcones}%` }}
                          className="bg-amber-400 h-full transition-all duration-500"
                          title={`Ícones: ${row.iconesTotal}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tabela Detalhada por Empresa e Tipo de Botão/Ícone */}
            <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                  Detalhamento Completo por Empresa
                </h3>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar Tabela
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase border-b border-slate-200/70">
                    <tr>
                      <th className="p-3.5">Empresa Parceira</th>
                      <th className="p-3.5 text-center text-sky-700">Saiba Mais</th>
                      <th className="p-3.5 text-center text-emerald-700">Zap</th>
                      <th className="p-3.5 text-center text-rose-600">
                        <span className="inline-flex items-center gap-1">
                          <Play className="w-3 h-3" /> Vídeo
                        </span>
                      </th>
                      <th className="p-3.5 text-center text-sky-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> Mapa
                        </span>
                      </th>
                      <th className="p-3.5 text-center text-pink-600">
                        <span className="inline-flex items-center gap-1">
                          <Instagram className="w-3 h-3" /> Insta
                        </span>
                      </th>
                      <th className="p-3.5 text-center text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="w-3 h-3" /> Site
                        </span>
                      </th>
                      <th className="p-3.5 text-center font-black text-slate-900 bg-slate-100/70">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboardStats.ranking.map((row) => (
                      <tr key={row.empresa} className="hover:bg-slate-50/80">
                        <td className="p-3.5">
                          <p className="font-bold text-slate-900">{row.empresa}</p>
                          <p className="text-[11px] text-slate-400">{row.categoria}</p>
                        </td>
                        <td className="p-3.5 text-center font-bold text-sky-700">
                          {row.saibaMais}
                        </td>
                        <td className="p-3.5 text-center font-bold text-emerald-700">
                          {row.zap}
                        </td>
                        <td className="p-3.5 text-center font-semibold text-slate-700">
                          {row.video}
                        </td>
                        <td className="p-3.5 text-center font-semibold text-slate-700">
                          {row.mapa}
                        </td>
                        <td className="p-3.5 text-center font-semibold text-slate-700">
                          {row.instagram}
                        </td>
                        <td className="p-3.5 text-center font-semibold text-slate-700">
                          {row.site}
                        </td>
                        <td className="p-3.5 text-center font-black text-teal-900 bg-teal-50/40">
                          {row.total}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-teal-950 text-white font-extrabold">
                    <tr>
                      <td className="p-3.5">TOTAL GERAL</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.saibaMais}</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.zap}</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.video}</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.mapa}</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.instagram}</td>
                      <td className="p-3.5 text-center">{dashboardStats.totals.site}</td>
                      <td className="p-3.5 text-center bg-teal-800">
                        {dashboardStats.totals.total}
                      </td>
                    </tr>
                  </tfoot>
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

        {/* ABA 3: SLIDES */}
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

        {/* ABA 4: BANNERS, VÍDEO HORIZONTAL, COMO CHEGAR, ESSÊNCIA, PARCEIROS & RODAPÉ */}
        {tab === "secoes" && (
          <form onSubmit={handleSaveHomeSections} className="space-y-6 max-w-4xl">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                1. Banners Abaixo dos Cards
              </h3>

              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Banner Novas Adesões • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:1</span> (1400 x 320 px)
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Enviar Arte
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
                <input
                  type="text"
                  placeholder="Deixe vazio para usar o banner padrão ou cole URL da imagem"
                  value={homeConfig.bannerAdesoesImg}
                  onChange={(e) =>
                    setHomeConfig({ ...homeConfig, bannerAdesoesImg: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                />
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Banner Catálogo de Experiências • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:1</span> (1400 x 320 px)
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Enviar Arte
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
                <input
                  type="text"
                  placeholder="Deixe vazio para usar o banner padrão ou cole URL da imagem"
                  value={homeConfig.bannerCatalogoImg}
                  onChange={(e) =>
                    setHomeConfig({ ...homeConfig, bannerCatalogoImg: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                2. Vídeo Horizontal (16:9), Mapa Como Chegar (1:1) & Nossa Essência (3:2)
              </h3>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 mb-1">
                  URL Vídeo Horizontal • Proporção: <span className="px-2 py-0.5 rounded bg-purple-700 text-white">16:9 (1920 x 1080 px)</span>
                </label>
                <input
                  type="text"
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

              <div className="p-4 rounded-2xl bg-slate-50 border space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold text-slate-800">
                    Foto Seção Nossa Essência • Proporção: <span className="px-2 py-0.5 rounded bg-teal-600 text-white">3:2 (1200 x 800 px)</span>
                  </label>
                  <label className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Enviar Foto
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
                  className="w-full px-3 py-2 rounded-xl border text-xs bg-white"
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                3. Agências Parceiras (Proporção 3:2 — 900 x 600 px)
              </h3>
              {agencies.map((ag, idx) => (
                <div key={ag.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border">
                  <input
                    type="text"
                    value={ag.name}
                    onChange={(e) => {
                      const copy = [...agencies];
                      copy[idx] = { ...ag, name: e.target.value };
                      setAgencies(copy);
                    }}
                    placeholder="Nome Agência"
                    className="px-3 py-2 rounded-lg border bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={ag.logo}
                    onChange={(e) => {
                      const copy = [...agencies];
                      copy[idx] = { ...ag, logo: e.target.value };
                      setAgencies(copy);
                    }}
                    placeholder="URL Logo 3:2"
                    className="px-3 py-2 rounded-lg border bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={ag.whatsapp}
                    onChange={(e) => {
                      const copy = [...agencies];
                      copy[idx] = { ...ag, whatsapp: e.target.value };
                      setAgencies(copy);
                    }}
                    placeholder="Link WhatsApp"
                    className="px-3 py-2 rounded-lg border bg-white text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                4. Patrocínio Oficial / Anuncie Aqui (Proporção 16:9 — 960 x 540 px)
              </h3>
              {sponsors.map((sp, idx) => (
                <div key={sp.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border">
                  <input
                    type="text"
                    value={sp.title}
                    onChange={(e) => {
                      const copy = [...sponsors];
                      copy[idx] = { ...sp, title: e.target.value };
                      setSponsors(copy);
                    }}
                    placeholder="Título"
                    className="px-3 py-2 rounded-lg border bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={sp.image}
                    onChange={(e) => {
                      const copy = [...sponsors];
                      copy[idx] = { ...sp, image: e.target.value };
                      setSponsors(copy);
                    }}
                    placeholder="URL Banner 16:9 (opcional)"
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
                    placeholder="Link destino"
                    className="px-3 py-2 rounded-lg border bg-white text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-extrabold text-slate-900">
                5. Rodapé 100% Editável (Português & Inglês)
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
                <label className="text-xs font-extrabold text-slate-800">
                  Galeria de Fotos (Aparece logo abaixo do topo) • Proporção IA: <span className="px-2 py-0.5 rounded bg-slate-800 text-white">3:2 (1200 x 800 px)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  + Adicionar Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadImage(e.target.files?.[0], (url) =>
                        setEditingPartner({
                          ...editingPartner,
                          gallery: [...(editingPartner.gallery || []), url]
                        })
                      )
                    }
                  />
                </label>
              </div>

              {(editingPartner.gallery || []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {editingPartner.gallery.map((gUrl, idx) => (
                    <div key={idx} className="relative w-24 h-16 rounded-xl overflow-hidden border">
                      <img src={gUrl} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPartner({
                            ...editingPartner,
                            gallery: editingPartner.gallery.filter((_, i) => i !== idx)
                          })
                        }
                        className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full p-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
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
