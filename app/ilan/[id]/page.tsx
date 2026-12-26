"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ArrowLeft, ShieldCheck, CheckCircle2, AlertTriangle, KeyRound } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface SecretData {
  game_username: string;
  game_password: string;
  email_address: string;
  email_password: string;
}

export default function ListingDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [userId, setUserId] = useState<string | null>(null);
  const [listing, setListing] = useState<any>(null);
  const [order, setOrder] = useState<any>(null);
  const [secrets, setSecrets] = useState<SecretData | null>(null);
  const [disputeText, setDisputeText] = useState("");
  const [showDisputeBox, setShowDisputeBox] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAll(uid: string | null) {
    const { data: item } = await supabase.from("listings").select("*").eq("id", id).maybeSingle();
    setListing(item);

    if (uid && item) {
      const { data: ord } = await supabase
        .from("orders")
        .select("*")
        .eq("listing_id", id)
        .eq("buyer_id", uid)
        .maybeSingle();

      if (ord) {
        setOrder(ord);
        const { data: sec } = await supabase
          .from("listing_secrets")
          .select("*")
          .eq("listing_id", id)
          .maybeSingle();
        setSecrets(sec);
      }
    }
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      const uid = user?.id || null;
      setUserId(uid);
      if (id) loadAll(uid);
    });
  }, [id]);

  async function handleBuy() {
    if (!userId) return setMsg("Satın almak için önce hesabına giriş yapmalısın.");
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/market", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "buy_listing", listingId: id, buyerId: userId }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg("Hata: " + data.error);
    setMsg("Satın alma başarılı! Ödemen havuza alındı, hesap bilgileri aşağıda açıldı.");
    loadAll(userId);
  }

  async function handleConfirm() {
    if (!order) return;
    setBusy(true);
    const res = await fetch("/api/market", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete_order", orderId: order.id }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setMsg("Hata: " + data.error);
    setMsg("Teslimat onaylandı! Ödeme satıcıya, %5 komisyon Feroxa kasasına aktarıldı.");
    loadAll(userId);
  }

  async function handleDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!order || !disputeText.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from("orders")
      .update({ status: "disputed", dispute_reason: disputeText.trim() })
      .eq("id", order.id);
    setBusy(false);
    if (error) return setMsg("Hata: " + error.message);
    setShowDisputeBox(false);
    setMsg("Şikayetin Feroxa yönetimine iletildi. Ödeme havuzda donduruldu.");
    loadAll(userId);
  }

  if (!listing) {
    return <div className="min-h-screen bg-[#060913] p-8 text-center text-slate-400">İlan yükleniyor...</div>;
  }

  return (
    <div className="min-h-screen bg-[#060913] p-4 text-white">
      <div className="mx-auto max-w-2xl space-y-6 py-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-blue-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Pazaryerine Dön
        </Link>

        <div className="rounded-2xl border border-blue-900/50 bg-[#090e1d] p-6 space-y-4">
          <span className="rounded-md bg-blue-950 px-2.5 py-1 text-xs font-semibold text-blue-300">
            {listing.game_category}
          </span>
          <h1 className="text-2xl font-bold">{listing.title}</h1>
          <p className="text-sm text-slate-300 whitespace-pre-wrap">{listing.description}</p>

          <div className="flex items-center justify-between border-t border-blue-950/60 pt-4">
            <div>
              <p className="text-xs text-slate-400">Toplam Tutar</p>
              <p className="text-3xl font-extrabold text-blue-400">{listing.price} €</p>
            </div>
            {listing.status === "active" && !order && (
              <button
                onClick={handleBuy}
                disabled={busy}
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {busy ? "İşleniyor..." : "Bakiyeyle Güvenli Al"}
              </button>
            )}
          </div>
        </div>

        {order && (
          <div className="rounded-2xl border border-blue-500/40 bg-[#081024] p-6 space-y-4">
            <div className="flex items-center gap-2 text-blue-400 font-bold">
              <KeyRound className="h-5 w-5" />
              <span>Teslim Edilen Hesap & Mail Bilgileri</span>
            </div>

            {secrets ? (
              <div className="grid gap-3 rounded-xl bg-[#050811] p-4 text-sm sm:grid-cols-2 border border-blue-950">
                <div><span className="text-slate-400 text-xs block">Oyun ID:</span><b>{secrets.game_username}</b></div>
                <div><span className="text-slate-400 text-xs block">Oyun Şifresi:</span><b>{secrets.game_password}</b></div>
                <div><span className="text-slate-400 text-xs block">Mail Adresi:</span><b>{secrets.email_address}</b></div>
                <div><span className="text-slate-400 text-xs block">Mail Şifresi:</span><b>{secrets.email_password}</b></div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Bilgiler yükleniyor...</p>
            )}

            {order.status === "pending_approval" && (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-blue-400" />
                  Ödemen şu an Feroxa havuzunda bekliyor. Hesaba girip kontrol ettikten sonra seçim yap:
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleConfirm}
                    disabled={busy}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Bilgiler Doğru, Onayla
                  </button>
                  <button
                    onClick={() => setShowDisputeBox(!showDisputeBox)}
                    className="flex items-center gap-1.5 rounded-xl border border-red-500/50 bg-red-950/30 px-4 py-2.5 text-xs font-semibold text-red-300 hover:bg-red-900/40"
                  >
                    <AlertTriangle className="h-4 w-4" /> Sorun Var / Feroxa Şikayet Et
                  </button>
                </div>
              </div>
            )}

            {showDisputeBox && (
              <form onSubmit={handleDispute} className="space-y-3 pt-2 border-t border-blue-950">
                <textarea
                  rows={3}
                  required
                  placeholder="Hesapta veya mailde neyin yanlış olduğunu yaz..."
                  value={disputeText}
                  onChange={(e) => setDisputeText(e.target.value)}
                  className="w-full rounded-xl border border-red-500/40 bg-[#050811] p-3 text-xs text-white"
                />
                <button className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white">
                  Şikayeti Gönder ve Ödemeyi Dondur
                </button>
              </form>
            )}

            {order.status === "disputed" && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/20 p-3 text-xs text-red-200">
                Bu sipariş için şikayet kaydı açıldı. Feroxa yönetimi hesap bilgilerini inceleyip karar verecek.
              </div>
            )}

            {order.status === "completed" && (
              <div className="rounded-xl border border-blue-500/40 bg-blue-950/20 p-3 text-xs text-blue-200">
                Sipariş tamamlandı. İyi oyunlar!
              </div>
            )}
          </div>
        )}

        {msg && (
          <p className="rounded-xl border border-blue-500/40 bg-blue-950/30 p-3 text-center text-sm text-blue-200">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
