  async function list(search: boolean) {
    if (!key.trim()) return notify("Önce TMDB API anahtarını gir.");
    if (search && !query.trim()) return notify("Aranacak adı yaz.");
    const genre = (kind === "movie" ? MOVIE_GENRES : TV_GENRES)[category];
    if (!search && !genre) return notify(`TMDB'de diziler için "${category}" kategorisi yok. Adıyla ara.`);
    setBusy(true);
    notify("İçerikler çekiliyor, lütfen bekleyin...");
    try {
      if (search) {
        const data = await tmdb<{ results: TmdbItem[] }>(`search/${type}`, { query: query.trim() });
        setResults(data.results);
        if (!data.results.length) notify("Sonuç bulunamadı.");
      } else {
        // 1'den 25'e kadar olan sayfaları (500 içerik) tek seferde getirir
        let allItems: TmdbItem[] = [];
        for (let page = 1; page <= 25; page++) {
          const data = await tmdb<{ results: TmdbItem[] }>(`discover/${type}`, {
            with_genres: String(genre),
            sort_by: "popularity.desc",
            page: String(page),
          });
          allItems = [...allItems, ...data.results];
        }
        const unique = Array.from(new Map(allItems.map((item) => [item.id, item])).values());
        setResults(unique);
        if (!unique.length) notify("Sonuç bulunamadı.");
      }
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
      const image = (path: string | null, size: string) => (path ? `https://tmdb.org{size}${path}` : null);

      // BURAYA YASAL EMBED / OYNATICI ADRESİNİ YAZACAKSIN:
      const embedUrl = kind === "movie"
        ? `https://senin-player-adresin.com{id}`
        : `https://senin-player-adresin.com{id}`;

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
        trailer_url: trailer ? `https://youtube.com{trailer.key}` : null,
        orig_embed_url: embedUrl,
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
