import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const MOVIE_GENRES: Record<number, string> = {
  27: "Korku", 28: "Aksiyon", 878: "Bilim Kurgu", 18: "Dram",
  35: "Komedi", 53: "Gerilim", 16: "Animasyon", 12: "Macera", 14: "Fantastik", 80: "Suç"
};

function slugify(text: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  return text.toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// YouTube video başlığından gereksiz kelimeleri temizleyip film adını çıkarır
function cleanTitle(raw: string) {
  return raw
    .replace(/\(.*?\)|\[.*?\]/g, "") // Parantez içlerini sil (örn: (Full HD), [1080p])
    .replace(/full hd|tek parça|türkçe dublaj|yerli film|hd film|izle|4k|1080p|720p/gi, "")
    .replace(/[-|]+/g, " ")
    .trim();
}

export async function POST(req: Request) {
  try {
    const { password, playlistId, ytApiKey, kind = "movie" } = await req.json();

    // Şifre Kontrolü
    if (password !== (process.env.IMPORT_SECRET || "feroxa2627badgevermedev")) {
      return NextResponse.json({ error: "Hatalı şifre!" }, { status: 401 });
    }

    if (!playlistId || !ytApiKey) {
      return NextResponse.json({ error: "Playlist ID ve YouTube API Key gerekli." }, { status: 400 });
    }

    // 1. YouTube Oynatma Listesindeki Tüm Videoları Çek
    let videos: { videoId: string; title: string }[] = [];
    let nextPageToken = "";

    do {
      const ytUrl = `https://googleapis.com{playlistId}&key=${ytApiKey}&pageToken=${nextPageToken}`;
      const ytRes = await fetch(ytUrl);
      const ytData = await ytRes.json();

      if (ytData.error) {
        return NextResponse.json({ error: `YouTube Hatası: ${ytData.error.message}` }, { status: 400 });
      }

      for (const item of ytData.items || []) {
        const vId = item.snippet?.resourceId?.videoId;
        const vTitle = item.snippet?.title;
        if (vId && vTitle && vTitle !== "Private video" && vTitle !== "Deleted video") {
          videos.push({ videoId: vId, title: vTitle });
        }
      }
      nextPageToken = ytData.nextPageToken || "";
    } while (nextPageToken && videos.length < 500); // Tek seferde en fazla 500 video

    // 2. Her Videoyu TMDB ile Eşleştir ve Hazırla
    const type = kind === "movie" ? "movie" : "tv";
    const rows = [];

    for (const v of videos) {
      const searchName = cleanTitle(v.title);
      if (!searchName) continue;

      const tmdbRes = await fetch(
        `https://themoviedb.org{type}?language=tr-TR&query=${encodeURIComponent(searchName)}`,
        { headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` } }
      );
      const tmdbData = await tmdbRes.json();
      const match = tmdbData.results?.[0];

      if (!match) continue;

      const title = match.title || match.name || searchName;
      const date = match.release_date || match.first_air_date || "";
      const cats = (match.genre_ids || []).map((id: number) => MOVIE_GENRES[id]).filter(Boolean);

      rows.push({
        slug: `${slugify(title)}-${match.id}`,
        kind,
        status: "published",
        title,
        original_title: match.original_title || match.original_name || null,
        poster_url: match.poster_path ? `https://tmdb.org{match.poster_path}` : null,
        backdrop_url: match.backdrop_path ? `https://tmdb.org{match.backdrop_path}` : null,
        overview: match.overview || null,
        year: date ? Number(date.slice(0, 4)) : null,
        imdb_rating: match.vote_average ? Math.round(match.vote_average * 10) / 10 : null,
        orig_embed_url: `https://youtube.com{v.videoId}`,
        categories: [...new Set(cats)],
        featured: false,
      });

      await new Promise((r) => setTimeout(r, 30));
    }

    // 3. Veritabanına Toplu Kaydet
    if (rows.length > 0) {
      const uniqueRows = Array.from(new Map(rows.map((r) => [r.slug, r])).values());
      const { error } = await supabase.from("titles").upsert(uniqueRows, { onConflict: "slug" });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, count: uniqueRows.length });
    }

    return NextResponse.json({ success: true, count: 0 });
  } catch {
    return NextResponse.json({ error: "Sunucu hatası oluştu." }, { status: 500 });
  }
}
