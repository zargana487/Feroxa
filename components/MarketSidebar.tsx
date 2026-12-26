"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";

const ICON_CDN = "https://simpleicons.org";

export const POPULAR_CATEGORIES = [
  { id: "Tümü", name: "Tüm İlanlar", type: "Genel", slug: "gamepad/3b82f6" },
  { id: "Discord", name: "Discord (Nitro / Boost)", type: "Platform", slug: "discord/5865F2" },
  { id: "Roblox", name: "Roblox (Robux / Hesap)", type: "Oyun", slug: "roblox/ffffff" },
  { id: "Fortnite", name: "Fortnite (V-Bucks / Hesap)", type: "Oyun", slug: "epicgames/ffffff" },
  { id: "Minecraft", name: "Minecraft (Premium / Cape)", type: "Oyun", slug: "minecraft/62B47A" },
  { id: "Valorant", name: "Valorant (VP / Hesap)", type: "Oyun", slug: "valorant/FA4454" },
  { id: "League of Legends", name: "League of Legends", type: "Oyun", slug: "leagueoflegends/C89B3C" },
  { id: "CS2", name: "Counter-Strike 2", type: "Oyun", slug: "counterstrike/F7941D" },
  { id: "Spotify", name: "Spotify Premium", type: "Platform", slug: "spotify/1DB954" },
  { id: "Netflix", name: "Netflix UHD", type: "Platform", slug: "netflix/E50914" },
  { id: "Brawl Stars", name: "Brawl Stars", type: "Oyun", slug: "supercell/ffffff" },
  { id: "Steam", name: "Steam Cüzdan / Hesap", type: "Platform", slug: "steam/66c0f4" },
];

interface Props {
  selectedCat: string;
  onSelect: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function MarketSidebar({ selectedCat, onSelect, mobileOpen, onCloseMobile }: Props) {
  const [catSearch, setCatSearch] = useState("");
  const filtered = POPULAR_CATEGORIES.filter((c) =>
    c.name.toLowerCase().includes(catSearch.toLowerCase())
  );

  return (
    <aside className={mobileOpen ? "fixed inset-0 z-40 block bg-[#060913] p-5 overflow-y-auto w-full shrink-0 lg:block lg:w-72" : "hidden w-full shrink-0 lg:block lg:w-72"}>
      <div className="rounded-2xl border border-blue-950/70 bg-[#090e1d] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-blue-400">Oyun & Platformlar</h2>
          {mobileOpen && (
            <button onClick={onCloseMobile} className="text-slate-400 lg:hidden">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="flex items-center rounded-xl border border-blue-900/50 bg-[#050811] px-3 py-2">
          <Search className="h-4 w-4 text-blue-500 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="Oyun veya platform ara..."
            value={catSearch}
            onChange={(e) => setCatSearch(e.target.value)}
            className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1 max-h-[540px] overflow-y-auto pr-1">
          {filtered.map((cat) => {
            const active = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => { onSelect(cat.id); onCloseMobile(); }}
                className={active ? "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm bg-blue-600/20 border border-blue-500/50 text-white font-semibold" : "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-300 hover:bg-[#0f172e] border border-transparent"}
              >
                <img src={ICON_CDN + "/" + cat.slug} alt={cat.name} className="h-6 w-6 rounded-md object-contain bg-[#050811] p-1" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{cat.name}</p>
                  <p className="text-[10px] text-slate-500">{cat.type}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
