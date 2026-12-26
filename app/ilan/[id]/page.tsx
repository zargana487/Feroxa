"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ArrowLeft, ShieldAlert, Lock } from "lucide-react";
import { POPULAR_CATEGORIES } from "@/components/MarketSidebar";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function CreateListingPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [category, setCategory] = useState("Discord");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");

  // Zorunlu Gizli Teslimat Bilgileri
  const [gameUser, setGameUser] = useState("");
  const [gamePass, setGamePass] = useState("");
  const [mailAddr, setMailAddr] = useState("");
  const [mailPass, setMailPass] = useState("");

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true);
    setMsg("");

    // 1. Önce ilanı oluştur
    const { data: listing, error: listErr } = await supabase
      .from("listings")
      .insert({
        seller_id: userId,
        game_category: category,
        title: title.trim(),
        description: description.trim() || null,
        price: Number(price),
        status: "active",
      })
      .select("id")
      .single();

    if (listErr || !listing) {
      setBusy(false);
      return setMsg("İlan oluşturulamadı: " + (listErr?.message || "Hata"));
    }

    // 2. Hesap ve mail şifrelerini gizli kasaya kaydet
    const { error: secErr } = await supabase.from("listing_secrets").insert({
      listing_id: listing.id,
      game_username: gameUser.trim(),
      game_password: gamePass.trim(),
      email_address: mailAddr.trim(),
      email_password: mailPass.trim(),
    });

    setBusy(false);
    if (secErr) {
      return setMsg("Gizli bilgiler kaydedilemedi: " + secErr.message);
    }

    router.push("/");
  }

  if (!userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060913] p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-blue-900/50 bg-[#090e1d] p-6 text-center space-y-4">
          <Lock className="mx-auto h-10 w-10 text-blue-500" />
          <h1 className="text-xl font-bold">İlan Vermek İçin Giriş Yap</h1>
          <p className="text-sm text-slate-400">Satış yapabilmek ve ödemeni havuzda alabilmek için hesabına giriş yapmalısın.</p>
          <Link href="/" className="inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold">Ana Sayfaya Dön</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060913] p-4 text-white">
      <div className="mx-auto max-w-2xl space-y-6 py-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-blue-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Pazaryerine Dön
        </Link>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-blue-900/50 bg-[#090e1d] p-6 space-y-5">
          <h1 className="text-2xl font-bold text-white">Yeni İlan Oluştur</h1>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Oyun / Platform Seç</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3 py-2.5 text-sm text-white"
              >
                {POPULAR_CATEGORIES.filter((c) => c.id !== "Tümü").map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Satış Fiyatı (€)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="10.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">İlan Başlığı</label>
            <input
              type="text"
              required
              placeholder="Örn: Valorant Full Skinli İlk Mailli Hesap"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Açıklama</label>
            <textarea
              rows={3}
              placeholder="Hesap detaylarını yaz..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3 py-2.5 text-sm text-white"
            />
          </div>

          {/* Zorunlu Gizli Teslimat Kasası */}
          <div className="rounded-xl border border-blue-500/30 bg-[#050811] p-4 space-y-3">
            <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold">
              <ShieldAlert className="h-4 w-4" />
              <span>Zorunlu Otomatik Teslimat Bilgileri (Sadece satın alan kişiye ve Feroxa yönetimine görünür)</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Oyun Kullanıcı Adı / ID *"
                value={gameUser}
                onChange={(e) => setGameUser(e.target.value)}
                className="w-full rounded-lg border border-blue-900/50 bg-[#090e1d] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Oyun Şifresi *"
                value={gamePass}
                onChange={(e) => setGamePass(e.target.value)}
                className="w-full rounded-lg border border-blue-900/50 bg-[#090e1d] px-3 py-2 text-xs text-white"
              />
              <input
                type="email"
                required
                placeholder="Hesaba Bağlı Mail Adresi *"
                value={mailAddr}
                onChange={(e) => setMailAddr(e.target.value)}
                className="w-full rounded-lg border border-blue-900/50 bg-[#090e1d] px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Mail Şifresi *"
                value={mailPass}
                onChange={(e) => setMailPass(e.target.value)}
                className="w-full rounded-lg border border-blue-900/50 bg-[#090e1d] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {msg && <p className="text-sm text-red-400">{msg}</p>}

          <button
            disabled={busy}
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {busy ? "Yayınlanıyor..." : "İlanı Yayınla (%5 Komisyon)"}
          </button>
        </form>
      </div>
    </div>
  );
}
