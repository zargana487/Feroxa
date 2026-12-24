/*
# Feroxa Cinema schema

1. New Tables
- `profiles`: one row per member. `id` matches `auth.users.id`.
  - `username` (text, unique, not null) - member's public handle; a UNIQUE constraint guarantees a taken name can never be reused.
  - `display_name`, `avatar_url`, `is_admin` (boolean, default false) - admin flag drives /admin access.
  - `watch_count` (integer, default 0) - total movies watched; drives the leaderboard.
- `titles`: every movie/series entry added from the admin panel. Starts EMPTY - no seeded content.
  - `slug` (text, unique) - URL identifier.
  - `kind` ('movie' | 'series'), `status` ('published' | 'upcoming') - upcoming items appear in "Yakında Gelecekler".
  - Metadata columns: title, original_title, poster_url, backdrop_url, overview, year, country, runtime, imdb_rating, trailer_url.
  - `categories` (text[]) - Korku, Aksiyon, Bilim Kurgu, Dram, Komedi, Gerilim, Animasyon.
  - `cast_members` (jsonb) - array of { name, photo_url, role }.
  - `dub_video_url`, `dub_embed_url`, `orig_video_url`, `orig_embed_url` - per-language video sources (direct/HLS or embed).
  - `featured` (boolean) - homepage showcase. `sort_order`, `created_at`.
- `watch_events`: one row per "İzledim" click (user_id, title_id), unique per pair; profiles.watch_count is incremented via the mark_watched RPC.
- `ratings`: user's 0-10 "Feroxa Puanı" per title, unique per (user_id, title_id).
- `watchlist`: "Listeye Ekle" saved titles, unique per (user_id, title_id).
- `ad_settings`: single-row (id='global') toggle for pre-roll ads.
- `ads`: admin-managed ads. `type` ('preroll' | 'banner_html' | 'banner_image'), `placement` ('home_top' | 'sidebar' | 'below_player'), `active` boolean, plus vast_code / video_url / click_url / image_url / html_code fields.
- `ad_inquiries`: "Reklam Ver" form submissions.
2. Security
- RLS enabled on all tables.
- Public read (anon + authenticated) on `titles`, `profiles` (leaderboard) and active `ads`.
- Users update only their own profile; watch/rating/watchlist rows are owner-scoped.
- `ads` / `ad_settings` writes and `ad_inquiries` reads are admin-only via is_admin().
3. Functions
- `mark_watched(p_title_id uuid)`: SECURITY DEFINER, inserts a watch event and increments the caller's watch_count atomically. Authenticated only.
- `is_admin()` helper for admin-only policies.
4. Notes
- All lists start empty: no INSERT of content rows anywhere.
- Username uniqueness is a hard UNIQUE constraint.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text,
  avatar_url text,
  is_admin boolean NOT NULL DEFAULT false,
  watch_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.titles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  kind text NOT NULL DEFAULT 'movie' CHECK (kind IN ('movie', 'series')),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'upcoming')),
  title text NOT NULL,
  original_title text,
  poster_url text,
  backdrop_url text,
  overview text,
  year integer,
  country text,
  runtime integer,
  imdb_rating numeric(4, 1),
  trailer_url text,
  categories text[] NOT NULL DEFAULT '{}',
  cast_members jsonb NOT NULL DEFAULT '[]',
  dub_video_url text,
  dub_embed_url text,
  orig_video_url text,
  orig_embed_url text,
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.watch_events (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title_id uuid NOT NULL REFERENCES public.titles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, title_id)
);

CREATE TABLE IF NOT EXISTS public.ratings (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title_id uuid NOT NULL REFERENCES public.titles (id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, title_id)
);

CREATE TABLE IF NOT EXISTS public.watchlist (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title_id uuid NOT NULL REFERENCES public.titles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, title_id)
);

CREATE TABLE IF NOT EXISTS public.ad_settings (
  id text PRIMARY KEY DEFAULT 'global',
  preroll_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('preroll', 'banner_html', 'banner_image')),
  placement text NOT NULL DEFAULT 'home_top' CHECK (placement IN ('home_top', 'sidebar', 'below_player')),
  name text NOT NULL DEFAULT '',
  vast_code text,
  video_url text,
  click_url text,
  image_url text,
  html_code text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ad_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  company text,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.titles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_inquiries ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  );
$$;

CREATE OR REPLACE FUNCTION public.mark_watched(p_title_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.watch_events (user_id, title_id)
  VALUES (auth.uid(), p_title_id)
  ON CONFLICT (user_id, title_id) DO NOTHING;

  UPDATE public.profiles
  SET watch_count = watch_count + 1
  WHERE id = auth.uid();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_watched(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_watched(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;

DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public" ON public.profiles FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
CREATE POLICY "profiles_insert_self" ON public.profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_self" ON public.profiles;
CREATE POLICY "profiles_update_self" ON public.profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "titles_select_public" ON public.titles;
CREATE POLICY "titles_select_public" ON public.titles FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "titles_admin_insert" ON public.titles;
CREATE POLICY "titles_admin_insert" ON public.titles FOR INSERT
TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "titles_admin_update" ON public.titles;
CREATE POLICY "titles_admin_update" ON public.titles FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "titles_admin_delete" ON public.titles;
CREATE POLICY "titles_admin_delete" ON public.titles FOR DELETE
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "watch_events_select_own" ON public.watch_events;
CREATE POLICY "watch_events_select_own" ON public.watch_events FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "watch_events_insert_own" ON public.watch_events;
CREATE POLICY "watch_events_insert_own" ON public.watch_events FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ratings_select_own" ON public.ratings;
CREATE POLICY "ratings_select_own" ON public.ratings FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ratings_insert_own" ON public.ratings;
CREATE POLICY "ratings_insert_own" ON public.ratings FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ratings_update_own" ON public.ratings;
CREATE POLICY "ratings_update_own" ON public.ratings FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "watchlist_select_own" ON public.watchlist;
CREATE POLICY "watchlist_select_own" ON public.watchlist FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "watchlist_insert_own" ON public.watchlist;
CREATE POLICY "watchlist_insert_own" ON public.watchlist FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "watchlist_delete_own" ON public.watchlist;
CREATE POLICY "watchlist_delete_own" ON public.watchlist FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ads_select_public" ON public.ads;
CREATE POLICY "ads_select_public" ON public.ads FOR SELECT
TO anon, authenticated USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "ads_admin_insert" ON public.ads;
CREATE POLICY "ads_admin_insert" ON public.ads FOR INSERT
TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ads_admin_update" ON public.ads;
CREATE POLICY "ads_admin_update" ON public.ads FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ads_admin_delete" ON public.ads;
CREATE POLICY "ads_admin_delete" ON public.ads FOR DELETE
TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "ad_settings_select_public" ON public.ad_settings;
CREATE POLICY "ad_settings_select_public" ON public.ad_settings FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "ad_settings_admin_insert" ON public.ad_settings;
CREATE POLICY "ad_settings_admin_insert" ON public.ad_settings FOR INSERT
TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ad_settings_admin_update" ON public.ad_settings;
CREATE POLICY "ad_settings_admin_update" ON public.ad_settings FOR UPDATE
TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ad_inquiries_insert_anon" ON public.ad_inquiries;
CREATE POLICY "ad_inquiries_insert_anon" ON public.ad_inquiries FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "ad_inquiries_admin_select" ON public.ad_inquiries;
CREATE POLICY "ad_inquiries_admin_select" ON public.ad_inquiries FOR SELECT
TO authenticated USING (public.is_admin());

GRANT SELECT ON public.profiles TO anon, authenticated;
GRANT INSERT ON public.profiles TO authenticated;
GRANT UPDATE (display_name, avatar_url, username) ON public.profiles TO authenticated;

GRANT SELECT ON public.titles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.titles TO authenticated;

GRANT SELECT, INSERT ON public.watch_events TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.ratings TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.watchlist TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ads TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.ad_settings TO authenticated;

GRANT INSERT ON public.ad_inquiries TO anon, authenticated;
GRANT SELECT ON public.ad_inquiries TO authenticated;

GRANT SELECT ON public.ads TO service_role;
GRANT SELECT, UPDATE ON public.ad_settings TO service_role;
GRANT INSERT, SELECT ON public.ad_inquiries TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.titles TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO service_role;
GRANT SELECT ON public.ratings, public.watchlist, public.watch_events TO service_role;
