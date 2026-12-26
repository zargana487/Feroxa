"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";
import { ArrowLeft, Wallet, LogOut, ShieldCheck } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AccountPage() {
  const [user, setUser] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadUser() {
    const { data: { user: current } } = await supabase.auth.getUser();
    setUser(current);
    if (current) {
      const { data } = await supabase
        .from("user_wallets")
        .select("*")
        .eq("user_id", current.id)
        .maybeSingle();
      setWallet(data);
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");

    if (isRegister) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setBusy(false);
        return setMsg("Kayıt hatası: " + error.message);
      }
      if (data.user) {
        await supabase.from("user_wallets").upsert({ user_id: data.user.id, available_balance: 0 });
      }
      setMsg("Hesap oluşturuldu! Giriş yapılıyor...");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setBusy(false);
        return setMsg("Giriş hatası: " + error.message);
      }
    }

    setBusy(false);
    loadUser();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    setWallet(null);
  }

  return (
    <div className="min-h-screen bg-[#060913] p-4 text-white">
      <div className="mx-auto max-w-lg space-y-6 pt-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-blue-400 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Pazaryerine Dön
        </Link>

        {!user ? (
          <form onSubmit={handleAuth} className="rounded-2xl border border-blue-900/50 bg-[#090e1d] p-6 space-y-4">
            <h1 className="text-2xl font-bold text-white">
              {isRegister ? "Feroxa Hesabı Oluştur" : "Feroxa Giriş Yap"}
            </h1>
            <p className="text-xs text-slate-400">
              İlan vermek, hesap satın almak ve ATM bakiye transferi yapmak için giriş yapmalısın.
            </p>

            <div>
              <label className="mb-1 block text-xs text-slate-400">E-Posta Adresi</label>
              <input
                type="email"
                required
                placeholder="ornek@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Şifre</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="En az 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-blue-900/60 bg-[#050811] px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {msg && <p className="text-xs text-blue-300">{msg}</p>}

            <button
              disabled={busy}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              {busy ? "Bekleyin..." : isRegister ? "Kayıt Ol" : "Giriş Yap"}
            </button>

            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setMsg(""); }}
              className="w-full text-center text-xs text-blue-400 hover:underline"
            >
              {isRegister ? "Zaten hesabın var mı? Giriş Yap" : "Hesabın yok mu? Hemen Kayıt Ol"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-[#0c1938] to-[#080d1a] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Giriş Yapılan Hesap</p>
                  <p className="text-sm font-semibold text-white">{user.email}</p>
                </div>
                <Wallet className="h-6 w-6 text-blue-400" />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl bg-[#050811]/80 p-3.5 border border-blue-950">
                  <span className="text-[11px] text-slate-400 block">Kullanılabilir Bakiye</span>
                  <span className="text-2xl font-extrabold text-blue-400">
                    {Number(wallet?.available_balance || 0).toFixed(2)} €
                  </span>
                </div>
                <div className="rounded-xl bg-[#050811]/80 p-3.5 border border-blue-950">
                  <span className="text-[11px] text-slate-400 block">Havuzda Bekleyen</span>
                  <span className="text-2xl font-extrabold text-slate-300">
                    {Number(wallet?.pending_balance || 0).toFixed(2)} €
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <span>ATM Kullanıcı Adın: <b className="text-blue-400">{wallet?.transfer_tag ? "@" + wallet.transfer_tag : "Henüz alınmadı"}</b></span>
                {wallet?.is_platform_owner && (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" /> Platform Sahibi (%5 Komisyon Aktif)
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link href="/atm" className="rounded-xl bg-blue-600 py-3 text-center text-sm font-semibold text-white hover:bg-blue-500">
                ATM Bakiye Gönder
              </Link>
              <Link href="/ilan-ver" className="rounded-xl border border-blue-500/40 bg-blue-950/30 py-3 text-center text-sm font-semibold text-blue-300">
                Yeni İlan Ver
              </Link>
            </div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#090e1d] py-2.5 text-xs text-slate-400 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" /> Çıkış Yap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
