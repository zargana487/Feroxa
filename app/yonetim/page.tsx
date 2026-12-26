"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface DisputeOrder {
  id: string;
  amount: number;
  commission_amount: number;
  status: string;
  dispute_reason: string | null;
  created_at: string;
  listings: { title: string; game_category: string } | null;
  listing_secrets: {
    game_username: string;
    game_password: string;
    email_address: string;
    email_password: string;
  } | null;
}

export default function AdminControlPage() {
  const [code, setCode] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [orders, setOrders] = useState<DisputeOrder[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (res.ok) {
      setAuthorized(true);
      loadDisputes();
    } else {
      setMsg("Hatalı şifre!");
    }
  }

  async function loadDisputes() {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("id, amount, commission_amount, status, dispute_reason, created_at, listings(title, game_category), listing_secrets(game_username, game_password, email_address, email_password)")
      .in("status", ["disputed", "pending_approval"])
      .order("created_at", { ascending: false });

    if (error) setMsg(error.message);
    else setOrders((data as unknown as DisputeOrder[]) || []);
    setLoading(false);
  }

  async function resolveDispute(orderId: string, decision: "approve_seller" | "refund_buyer") {
    setMsg("İşlem yapılıyor...");
    if (decision === "approve_seller") {
      // Satıcıyı haklı bul: %95 satıcıya, %5 senin site bakiyene aktarılır
      const { error } = await supabase.rpc("complete_order_escrow", { p_order_id: orderId });
      if (error) return setMsg(`Hata: ${error.message}`);
      setMsg("Satıcı onaylandı. %5 komisyon senin bakiyene aktarıldı.");
    } else {
      // Alıcıyı haklı bul: Parayı alıcının bakiyesine iade et
      const { error } = await supabase.rpc("refund_order_escrow", { p_order_id: orderId });
      if (error) return setMsg(`Hata: ${error.message}`);
      setMsg("Sipariş iptal edildi, bakiye alıcıya iade edildi.");
    }
    loadDisputes();
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4 rounded-xl border border-white/10 bg-neutral-950 p-6">
          <h1 className="text-xl font-bold text-[#ff4d1c]">Feroxa Yönetim Girişi</h1>
          <input
            type="password"
            placeholder="Yönetim kodunu gir"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-neutral-900 px-3 py-2 text-sm text-white focus:border-[#ff4d1c] focus:outline-none"
          />
          {msg && <p className="text-sm text-red-400">{msg}</p>}
          <button className="w-full rounded-lg bg-[#ff4d1c] py-2 text-sm font-semibold text-black">
            Giriş Yap
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-6 text-white">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h1 className="text-2xl font-bold text-[#ff4d1c]">Feroxa Şikayet ve Havuz Kontrolü</h1>
          <button onClick={loadDisputes} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm">
            Yenile
          </button>
        </div>

        {msg && <p className="rounded-lg border border-[#ff4d1c]/50 bg-neutral-900 p-3 text-sm">{msg}</p>}
        {loading && <p className="text-white/60">Yükleniyor...</p>}

        {!loading && orders.length === 0 && (
          <p className="rounded-xl border border-white/10 bg-neutral-950 p-6 text-center text-white/50">
            Şu an incelenecek şikayet veya bekleyen havuz işlemi yok.
          </p>
        )}

        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-white/10 bg-neutral-950 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-xs">{o.listings?.game_category}</span>
                  <h2 className="mt-1 text-lg font-semibold">{o.listings?.title}</h2>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-[#ff4d1c]">{o.amount} €</p>
                  <p className="text-xs text-white/50">Senin Komisyonun (%5): {o.commission_amount} €</p>
                </div>
              </div>

              {o.status === "disputed" && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/20 p-3 text-sm text-red-200">
                  <b>Alıcı Şikayeti:</b> {o.dispute_reason || "Açıklama girilmemiş."}
                </div>
              )}

              {o.listing_secrets && (
                <div className="grid gap-2 rounded-lg bg-neutral-900 p-3 text-xs sm:grid-cols-2">
                  <p><b>Oyun ID:</b> {o.listing_secrets.game_username}</p>
                  <p><b>Oyun Şifre:</b> {o.listing_secrets.game_password}</p>
                  <p><b>Mail Adresi:</b> {o.listing_secrets.email_address}</p>
                  <p><b>Mail Şifre:</b> {o.listing_secrets.email_password}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => resolveDispute(o.id, "approve_seller")}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-black"
                >
                  Bilgiler Doğru → Satıcıya Aktar (%5 Al)
                </button>
                <button
                  onClick={() => resolveDispute(o.id, "refund_buyer")}
                  className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white"
                >
                  Bilgiler Yanlış → Alıcıya İade Et
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
