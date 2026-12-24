"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Film, Download, Megaphone, Inbox, Trash2, Loader2, Search, Plus, ShieldAlert } from "lucide-react";
import { CinemaNav } from "@/components/cinema/cinema-nav";
import { SiteFooterCinema } from "@/components/cinema/site-footer-cinema";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Kind = "movie" | "series";
type Status = "published" | "upcoming";
type AdType = "preroll" | "banner_html" | "banner_image";
type Placement = "home_top" | "sidebar" | "below_player";
type Notify = (text: string) => void;

interface Title { id: string; title: string; kind: Kind; status: Status; year: number | null; poster_url: string | null; featured: boolean }
interface Ad { id: string; type: AdType; placement: Placement | null; name: string; active: boolean }
interface Inquiry { id: string; name: string; email: string; company: string | null; message: string; created_at: string }
interface TmdbItem { id: number; title?: string; name?: string; release_date?: string; first_air_date?: string; poster_path: string | null; vote_average: number }
interface TmdbDetail extends TmdbItem {
  original_title?: string; original_name?: string; overview?: string; backdrop_path: string | null;
  runtime?: number; episode_run_time?: number[]; origin_country?: string[];
  production_countries?: { iso_3166_1: string }[]; genres?: { id: number }[];
  videos?: { results: { site: string; type: string; key: string }[] };
}

const CATEGORIES = ["Korku", "Aksiyon", "Bilim Kurgu", "Dram", "Komedi", "Gerilim", "Animasyon", "Macera", "Fantastik", "Suç"];
const MOVIE_GENRES: Record<string, number> = { Korku: 27, Aksiyon: 28, "Bilim Kurgu": 878, Dram: 18, Komedi: 35, Gerilim: 53, Animasyon: 16, Macera: 12, Fantastik: 14, "Suç": 80 };
const TV_GENRES: Record<string, number> = { Aksiyon: 10759, "Bilim Kurgu": 10765, Dram: 18, Komedi: 35, Animasyon: 16, Macera: 10759, Fantastik: 10765, "Suç": 80 };

const input = "w-full rounded-lg border border-white/15 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#ff4d1c] focus:outline-none";
const button = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#ff4d1c] px-4 py-2 text-sm font-semibold text-black disabled:opacity-50";
const ghost = "rounded-lg border border-white/20 px-3 py-1.5 text-sm hover:border-[#ff4d1c]";
const card = "rounded-xl border border-white/10 bg-neutral-950 p-4";

function slugify(text: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return text.toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export default function AdminPage() {
  const [access, setAccess] = useState<"loading" | "denied" | "ok">("loading");
  const [tab, setTab] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setAccess("denied");
      const { data } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
      setAccess(data?.is_admin === true ? "ok" : "denied");
    })();
  }, []);

  const tabs = [
    { label: "İçerikler", icon: Film },
    { label: "TMDB Toplu Ekle", icon: Download },
    { label: "Reklam Yönetimi", icon: Megaphone },
    { label: "Reklam Talepleri", icon: Inbox },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CinemaNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {access === "loading" && <Loader2 className="mx-auto mt-20 animate-spin text-[#ff4d1c]" />}
        {access === "denied" && (
          <div className="mt-20 text-center">
            <ShieldAlert className="mx-auto mb-3 h-12 w-12 text-[#ff4d1c]" />
            <h1 className="text-2xl font-bold">Yetkisiz Erişim</h1>
            <p className="mt-2 text-white/60">Bu sayfa için yönetici hesabıyla giriş yapmalısın.</p>
          </div>
        )}
        {access === "ok" && (
          <>
            <h1 className="mb-6 text-3xl font-bold">Feroxa Yönetim</h1>
            <div className="mb-6 flex gap-2 overflow-x-auto border-b border-white/10">
              {tabs.map(({ label, icon: Icon }, i) => (
                <button key={label} onClick={() => { setTab(i); setMessage(""); }}
                  className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm ${tab === i ? "border-[#ff4d1c] text-[#ff4d1c]" : "border-transparent text-white/60"}`}>
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            {message && <p role="status" className="mb-4 rounded-lg border border-[#ff4d1c]/50 p-3 text-sm">{message}</p>}
            {tab === 0 && <Contents notify={setMessage} />}
            {tab === 1 && <TmdbImport notify={setMessage} />}
            {tab === 2 && <Ads notify={setMessage} />}
            {tab === 3 && <Inquiries notify={setMessage} />}
          </>
        )}
      </main>
      <SiteFooterCinema />
    </div>
  );
}

const emptyTitle = {
  title: "", original_title: "", slug: "", kind: "movie" as Kind, status: "published" as Status,
  poster_url: "", backdrop_url: "", overview: "", year: "", country: "", runtime: "", imdb_rating: "",
  trailer_url: "", dub_video_url: "", dub_embed_url: "", orig_video_url: "", orig_embed_url: "",
  categories: [] as string[], featured: false,
};

const textFields = [
  ["title", "Başlık *"], ["original_title", "Orijinal başlık"], ["slug", "Slug (boşsa otomatik)"],
  ["poster_url", "Afiş URL"], ["backdrop_url", "Arka plan URL"], ["year", "Yıl"], ["country", "Ülke"],
  ["runtime", "Süre (dakika)"], ["imdb_rating", "IMDb puanı"], ["trailer_url", "Fragman URL"],
  ["dub_video_url", "Türkçe dublaj video URL"], ["dub_embed_url", "Türkçe dublaj embed URL"],
  ["orig_video_url", "Orijinal dil video URL"], ["orig_embed_url", "Orijinal dil embed URL"],
] as const;

function Contents({ notify }: { notify: Notify }) {
  const [form, setForm] = useState(emptyTitle);
  const [items, setItems] = useState<Title[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("titles")
      .select("id,title,kind,status,year,poster_url,featured").order("id", { ascending: false });
    if (error) return notify(`Liste alınamadı: ${error.message}`);
    setItems((data ?? []) as Title[]);
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v])
    );
    const num = (v: string) => (v.trim() ? Number(v.replace(",", ".")) : null);
    const { error } = await supabase.from("titles").insert({
      ...clean,
      slug: slugify(form.slug || form.title),
      year: num(form.year), runtime: num(form.runtime), imdb_rating: num(form.imdb_rating),
    });
    setBusy(false);
    if (error) return notify(error.code === "23505" ? "Bu slug zaten kullanılıyor." : error.message);
    notify("İçerik eklendi.");
    setForm(emptyTitle);
    load();
  }

  async function remove(item: Title) {
    if (!window.confirm(`"${item.title}" silinsin mi?`)) return;
    const { data, error } = await supabase.from("titles").delete().eq("id", item.id).select("id");
    if (error || !data?.length) return notify(error?.message ?? "Silinemedi. Yetki (RLS) ayarını kontrol et.");
    notify("İçerik silindi.");
    load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={save} className={`${card} grid gap-3 sm:grid-cols-2`}>
        <select aria-label="Tür" className={input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}>
          <option value="movie">Film</option><option value="series">Dizi</option>
        </select>
        <select aria-label="Durum" className={input} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Status })}>
          <option value="published">Yayında</option><option value="upcoming">Yakında</option>
        </select>
        {textFields.map(([key, label]) => (
          <input key={key} className={input} placeholder={label} aria-label={label} required={key === "title"}
            type={["year", "runtime"].includes(key) ? "number" : "text"}
            value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        ))}
        <textarea className={`${input} sm:col-span-2`} rows={4} placeholder="Özet" value={form.overview}
          onChange={(e) => setForm({ ...form, overview: e.target.value })} />
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          {CATEGORIES.map((c) => {
            const on = form.categories.includes(c);
            return (
              <button type="button" key={c} aria-pressed={on}
                onClick={() => setForm({ ...form, categories: on ? form.categories.filter((x) => x !== c) : [...form.categories, c] })}
                className={on ? button : ghost}>{c}</button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#ff4d1c]" checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Vitrine çıkar
        </label>
        <button className={button} disabled={busy}><Plus className="h-4 w-4" /> {busy ? "Ekleniyor" : "İçerik ekle"}</button>
      </form>

      <div className={`${card} max-h-[900px] overflow-y-auto`}>
        <h2 className="mb-3 font-semibold">Eklenen içerikler ({items.length})</h2>
        {!items.length && <p className="text-sm text-white/50">Henüz içerik yok.</p>}
        {items.map((t) => (
          <div key={t.id} className="flex items-center gap-3 border-b border-white/10 py-2">
            {t.poster_url ? <img src={t.poster_url} alt="" className="h-16 w-11 rounded object-cover" /> : <Film className="h-11 w-11 text-white/30" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{t.title}</p>
              <p className="text-xs text-white/50">{t.kind === "movie" ? "Film" : "Dizi"}, {t.year ?? "yıl yok"}{t.status === "upcoming" && ", yakında"}{t.featured && ", vitrinde"}</p>
            </div>
            <button onClick={() => remove(t)} aria-label={`${t.title} sil`} className="p-2 text-red-400"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TmdbImport({ notify }: { notify: Notify }) {
  const [key, setKey] = useState("");
  const [kind, setKind] = useState<Kind>("movie");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Aksiyon");
  const [results, setResults] = useState<TmdbItem[]>([]);
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setKey(localStorage.getItem("tmdb_key") ?? ""); }, []);

  const type = kind === "movie" ? "movie" : "tv";

  async function tmdb<T>(path: string, params: Record<string, string>): Promise<T> {
    const url = new URL(`https://api.themoviedb.org/3/${path}`);
    Object.entries({ language: "tr-TR", ...params }).forEach(([k, v]) => url.searchParams.set(k, v));
    const token = key.trim();
    const isToken = token.startsWith("eyJ");
    if (!isToken) url.searchParams.set("api_key", token);
    const res = await fetch(url, isToken ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
    if (!res.ok) throw new Error(res.status === 401 ? "TMDB API anahtarı geçersiz." : `TMDB hatası: ${res.status}`);
    return res.json() as Promise<T>;
  }

  async function list(search: boolean) {
    if (!key.trim()) return notify("Önce TMDB API anahtarını gir.");
    if (search && !query.trim()) return notify("Aranacak adı yaz.");
    const genre = (kind === "movie" ? MOVIE_GENRES : TV_GENRES)[category];
    if (!search && !genre) return notify(`TMDB'de diziler için "${category}" kategorisi yok. Adıyla ara.`);
    setBusy(true);
    notify("");
    try {
      const data = search
        ? await tmdb<{ results: TmdbItem[] }>(`search/${type}`, { query: query.trim() })
        : await tmdb<{ results: TmdbItem[] }>(`discover/${type}`, { with_genres: String(genre), sort_by: "popularity.desc" });
      setResults(data.results);
      if (!data.results.length) notify("Sonuç bulunamadı.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Bağlantı hatası.");
    }
    setBusy(false);
  }

  async function addOne(id: number): Promise<string | null> {
    try {
      const d = await tmdb<TmdbDetail>(`${type}/${id}`, { append_to_response: "videos", include_video_language: "tr,en,null" });
      const name = d.title ?? d.name ?? "";
      const date = d.release_date ?? d.first_air_date ?? "";
      const genreMap = kind === "movie" ? MOVIE_GENRES : TV_GENRES;
      const ids = d.genres?.map((g) => g.id) ?? [];
      const code = d.production_countries?.[0]?.iso_3166_1 ?? d.origin_country?.[0];
      const trailer = d.videos?.results.find((v) => v.site === "YouTube" && v.type === "Trailer");
      const image = (path: string | null, size: string) => (path ? `https://image.tmdb.org/t/p/${size}${path}` : null);
      const { error } = await supabase.from("titles").insert({
        slug: `${slugify(name) || "icerik"}-${id}`,
        kind,
        status: date && new Date(date) > new Date() ? "upcoming" : "published",
        title: name,
        original_title: d.original_title ?? d.original_name ?? null,
        poster_url: image(d.poster_path, "w500"),
        backdrop_url: image(d.backdrop_path, "w1280"),
        overview: d.overview || null,
        year: date ? Number(date.slice(0, 4)) : null,
        country: code ? new Intl.DisplayNames(["tr"], { type: "region" }).of(code) : null,
        runtime: d.runtime || d.episode_run_time?.[0] || null,
        imdb_rating: d.vote_average ? Math.round(d.vote_average * 10) / 10 : null,
        trailer_url: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null,
        categories: CATEGORIES.filter((c) => ids.includes(genreMap[c])),
        featured: false,
      });
      if (error && error.code !== "23505") return error.message;
      setAdded((prev) => [...prev, `${type}-${id}`]);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Eklenemedi.";
    }
  }

  async function add(ids: number[]) {
    setBusy(true);
    let failed = 0;
    let reason = "";
    for (const id of ids) {
      const error = await addOne(id);
      if (error) { failed++; reason = error; }
    }
    setBusy(false);
    notify(failed ? `${failed} içerik eklenemedi: ${reason}` : "İçerikler kütüphanede.");
  }

  const pending = results.filter((r) => !added.includes(`${type}-${r.id}`)).map((r) => r.id);

  return (
    <div className="space-y-4">
      <div className={`${card} grid gap-3 sm:grid-cols-2`}>
        <input type="password" className={input} placeholder="TMDB API Key" value={key}
          onChange={(e) => { setKey(e.target.value); localStorage.setItem("tmdb_key", e.target.value); }} />
        <select aria-label="Tür" className={input} value={kind} onChange={(e) => { setKind(e.target.value as Kind); setResults([]); }}>
          <option value="movie">Film</option><option value="series">Dizi</option>
        </select>
        <div className="flex gap-2">
          <input className={input} placeholder="Film veya dizi adı" value={query}
            onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && list(true)} />
          <button className={button} disabled={busy} onClick={() => list(true)}><Search className="h-4 w-4" /> Ara</button>
        </div>
        <div className="flex gap-2">
          <select aria-label="Kategori" className={input} value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className={`${button} shrink-0`} disabled={busy} onClick={() => list(false)}>Popülerleri getir</button>
        </div>
      </div>
      {busy && <Loader2 className="mx-auto animate-spin text-[#ff4d1c]" />}
      {pending.length > 0 && <button className={button} disabled={busy} onClick={() => add(pending)}>Tümünü ekle ({pending.length})</button>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {results.map((r) => {
          const done = added.includes(`${type}-${r.id}`);
          return (
            <div key={r.id} className="flex flex-col gap-2">
              {r.poster_path
                ? <img src={`https://image.tmdb.org/t/p/w342${r.poster_path}`} alt="" className="aspect-[2/3] w-full rounded-lg object-cover" />
                : <div className="aspect-[2/3] rounded-lg bg-neutral-900" />}
              <p className="flex-1 text-sm">{r.title ?? r.name} ({(r.release_date ?? r.first_air_date ?? "").slice(0, 4)}), puan {r.vote_average.toFixed(1)}</p>
              <button className={button} disabled={busy || done} onClick={() => add([r.id])}>{done ? "Kütüphanede" : "Ekle"}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const emptyAd = { type: "preroll" as AdType, placement: "home_top" as Placement, name: "", vast_code: "", video_url: "", click_url: "", image_url: "", html_code: "" };

function Ads({ notify }: { notify: Notify }) {
  const [ads, setAds] = useState<Ad[]>([]);
  const [preroll, setPreroll] = useState(false);
  const [form, setForm] = useState(emptyAd);

  const load = useCallback(async () => {
    const [settings, list] = await Promise.all([
      supabase.from("ad_settings").select("preroll_enabled").eq("id", "global").maybeSingle(),
      supabase.from("ads").select("id,type,placement,name,active").order("id", { ascending: false }),
    ]);
    const error = settings.error ?? list.error;
    if (error) return notify(error.message);
    setPreroll(settings.data?.preroll_enabled ?? false);
    setAds((list.data ?? []) as Ad[]);
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function togglePreroll() {
    const { error } = await supabase.from("ad_settings")
      .upsert({ id: "global", preroll_enabled: !preroll, updated_at: new Date().toISOString() });
    if (error) return notify(error.message);
    setPreroll(!preroll);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const pre = form.type === "preroll";
    const image = form.type === "banner_image";
    const html = form.type === "banner_html";
    if (pre && !form.vast_code.trim() && !form.video_url.trim()) return notify("VAST kodu veya MP4 adresi gir.");
    if (image && !form.image_url.trim()) return notify("Görsel adresi gir.");
    if (html && !form.html_code.trim()) return notify("HTML kodu gir.");
    const { error } = await supabase.from("ads").insert({
      type: form.type,
      name: form.name.trim(),
      placement: pre ? null : form.placement,
      vast_code: pre ? form.vast_code.trim() || null : null,
      video_url: pre ? form.video_url.trim() || null : null,
      click_url: html ? null : form.click_url.trim() || null,
      image_url: image ? form.image_url.trim() : null,
      html_code: html ? form.html_code : null,
      active: true,
    });
    if (error) return notify(error.message);
    notify("Reklam eklendi.");
    setForm(emptyAd);
    load();
  }

  async function change(ad: Ad, remove: boolean) {
    if (remove && !window.confirm(`"${ad.name}" silinsin mi?`)) return;
    const table = supabase.from("ads");
    const request = remove ? table.delete() : table.update({ active: !ad.active });
    const { data, error } = await request.eq("id", ad.id).select("id");
    if (error || !data?.length) return notify(error?.message ?? "İşlem yapılamadı. Yetki ayarını kontrol et.");
    load();
  }

  const field = (key: "name" | "video_url" | "click_url" | "image_url", label: string) => (
    <input className={input} placeholder={label} aria-label={label} required={key === "name"}
      value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className={`${card} flex items-center justify-between`}>
          <span>Film başı reklamı: <b>{preroll ? "Açık" : "Kapalı"}</b></span>
          <button className={button} onClick={togglePreroll}>{preroll ? "Kapat" : "Aç"}</button>
        </div>
        <form onSubmit={save} className={`${card} space-y-3`}>
          <select aria-label="Reklam türü" className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as AdType })}>
            <option value="preroll">Pre-Roll</option><option value="banner_image">Görsel banner</option><option value="banner_html">HTML banner</option>
          </select>
          {field("name", "Reklam adı")}
          {form.type === "preroll" ? (
            <>
              <textarea className={input} rows={3} placeholder="VAST etiketi (URL veya XML)" value={form.vast_code}
                onChange={(e) => setForm({ ...form, vast_code: e.target.value })} />
              {field("video_url", "veya MP4 video URL")}
              {field("click_url", "Tıklama linki")}
            </>
          ) : (
            <>
              <select aria-label="Konum" className={input} value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value as Placement })}>
                <option value="home_top">Ana sayfa üstü</option><option value="sidebar">Yan panel</option><option value="below_player">Oynatıcı altı</option>
              </select>
              {form.type === "banner_image" ? (
                <>{field("image_url", "Görsel URL")}{field("click_url", "Tıklama linki")}</>
              ) : (
                <textarea className={input} rows={5} placeholder="HTML reklam kodu" value={form.html_code}
                  onChange={(e) => setForm({ ...form, html_code: e.target.value })} />
              )}
            </>
          )}
          <button className={button}><Plus className="h-4 w-4" /> Reklam ekle</button>
        </form>
      </div>
      <div className={card}>
        <h2 className="mb-3 font-semibold">Reklamlar ({ads.length})</h2>
        {ads.map((ad) => (
          <div key={ad.id} className="flex items-center gap-3 border-b border-white/10 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{ad.name}</p>
              <p className="text-xs text-white/50">{ad.type}{ad.placement && `, ${ad.placement}`}</p>
            </div>
            <button className={ghost} onClick={() => change(ad, false)}>{ad.active ? "Aktif" : "Pasif"}</button>
            <button aria-label={`${ad.name} sil`} className="p-2 text-red-400" onClick={() => change(ad, true)}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function Inquiries({ notify }: { notify: Notify }) {
  const [rows, setRows] = useState<Inquiry[] | null>(null);

  useEffect(() => {
    supabase.from("ad_inquiries").select("*").order("created_at", { ascending: false }).then(({ data, error }) => {
      if (error) notify(error.message);
      setRows((data ?? []) as Inquiry[]);
    });
  }, [notify]);

  if (!rows) return <Loader2 className="mx-auto animate-spin text-[#ff4d1c]" />;
  if (!rows.length) return <p className="text-white/50">Henüz reklam talebi yok.</p>;

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <article key={r.id} className={card}>
          <p className="font-semibold">{r.name}{r.company && ` (${r.company})`}</p>
          <a href={`mailto:${r.email}`} className="text-sm text-[#ff4d1c]">{r.email}</a>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm text-white/80">{r.message}</p>
          <time className="mt-2 block text-xs text-white/40">{new Date(r.created_at).toLocaleString("tr-TR")}</time>
        </article>
      ))}
    </div>
  );
}
