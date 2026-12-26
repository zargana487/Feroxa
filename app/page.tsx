"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { Search, ShieldCheck, ArrowRightLeft, PlusCircle, Wallet, Menu } from "lucide-react";
import { MarketSidebar } from "@/components/MarketSidebar";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const SUB_TYPES = ["Tümü", "Hesaplar", "Para Birimi", "Yüklemeler", "Eşyalar", "Hediye Kartları"];

interface Listing {
  id: string;
  game_category: string;
  title: string;
  description: string | null;
  price: number;
}

export default function FeroxaMarketHome() {
  const [selectedCat, setSelectedCat] = useState("Tümü");
  const [subType, setSubType] = useState("Tümü");
  const [search, setSearch] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    let q = supabase.from("listings").select("id,game_category,title,description,price").eq("status", "active").order("created_at", { ascending: false });
    if (selectedCat !== "Tümü") q = q.eq("game_category", selectedCat);
    q.then(({ data }) => {
      setListings((data as Listing[]) || []);
      setLoading(false);
    });
  }, [selectedCat]);

  const visible = listings.filter((l) => l.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-blue-950/60 bg-[#080d1a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-lg border border-blue-900/50 p-2 text-blue-400 lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center gap-2 text-xl font-extrabold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">F</span>
              <span className="text-white">FEROXA</span>
            </Link>
          </div>

          <div className="hidden flex-1 max-w-md md:flex items-center rounded-xl border border-blue-900/50 bg-[#0c1326] px-3 py-2">
            <Search className="h-4 w-4 text-blue-400 mr-2" />
            <input
              type="text"
              placeholder="Oyun, hesap, Nitro veya Robux ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/atm" className="flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-950/40 px-3 py-2 text-xs font-semibold text-blue-300">
              <ArrowRightLeft className="h-4 w-4 text-blue-400" />
              <span>ATM Gönder</span>
            </Link>
            <Link href="/ilan-ver" className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white">
              <PlusCircle className="h-4 w-4" />
              <span>İlan Ver</span>
            </Link>
            <Link href="/hesabim" className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#0c1326] px-3 py-2 text-xs font-medium text-slate-300">
              <Wallet className="h-4 w-4 text-blue-400" />
              <span className="hidden sm:inline">Cüzdan</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6">
        <MarketSidebar selectedCat={selectedCat} onSelect={setSelectedCat} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

        <main className="min-w-0 flex-1 space-y-6">
          <div className="rounded-2xl border border-blue-900/40 bg-gradient-to-r from-[#0a1229] via-[#0c1938] to-[#080d1a] p-6 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 px-3 py-1 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" /> %100 Havuz Korumalı Teslimat • %5 Komisyon
            </span>
            <h1 className="text-2xl font-bold text-white">
              {selectedCat === "Tümü" ? "Popüler Oyun & Dijital Hesap Pazarı" : selectedCat + " İlanları"}
            </h1>
            <div className="flex gap-2 overflow-x-auto pt-2">
              {SUB_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setSubType(t)}
                  className={subType === t ? "shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium bg-blue-600 text-white" : "shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium bg-[#060913]/80 text-slate-400 border border-blue-950"}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-blue-950/60 bg-[#090e1d] p-4 text-center text-xs text-slate-400">
            Sponsorlu Reklam Alanı
          </div>

          {loading ? (
            <p className="text-center text-sm text-slate-400 py-10">İlanlar yükleniyor...</p>
          ) : visible.length === 0 ? (
            <div className="rounded-2xl border border-blue-950/60 bg-[#090e1d] p-10 text-center space-y-3">
              <p className="text-base font-semibold text-white">Henüz aktif ilan bulunmuyor.</p>
              <Link href="/ilan-ver" className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
                <PlusCircle className="h-4 w-4" /> İlk İlanı Ekle
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((item) => (
                <Link key={item.id} href={"/ilan/" + item.id} className="rounded-2xl border border-blue-950/70 bg-[#090e1d] p-4 hover:border-blue-500/60 space-y-2">
                  <span className="rounded bg-blue-950 px-2 py-0.5 text-xs text-blue-300">{item.game_category}</span>
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
                  <div className="pt-2 flex items-center justify-between border-t border-blue-950/60">
                    <span className="font-extrabold text-blue-400">{item.price} €</span>
                    <span className="text-xs text-blue-300">İncele →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
