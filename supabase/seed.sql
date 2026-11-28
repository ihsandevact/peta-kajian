-- Seed data for the LOCAL Supabase stack only (`supabase db reset`).
-- Never run against production. Rows keep is_test = false so the app shows them.

INSERT INTO public.venues (id, name, slug, address, city, province, location, facilities) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Masjid Istiqlal', 'masjid-istiqlal',
   'Jl. Taman Wijaya Kusuma, Ps. Baru, Sawah Besar, Jakarta Pusat', 'Jakarta Pusat', 'DKI Jakarta',
   public.ST_SetSRID(public.ST_MakePoint(106.8310, -6.1702), 4326),
   '{"akhwat_area": true, "parking_car": true, "kids_friendly": true}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'Masjid Sunda Kelapa', 'masjid-sunda-kelapa',
   'Jl. Taman Sunda Kelapa No.16, Menteng, Jakarta Pusat', 'Jakarta Pusat', 'DKI Jakarta',
   public.ST_SetSRID(public.ST_MakePoint(106.8331, -6.2023), 4326),
   '{"akhwat_area": true, "parking_car": true, "kids_friendly": false}'::jsonb),
  ('33333333-3333-3333-3333-333333333333', 'Masjid Jakarta Islamic Centre (JIC)', 'masjid-jakarta-islamic-centre',
   'Jl. Kramat Jaya Raya, Tugu Utara, Koja, Jakarta Utara', 'Jakarta Utara', 'DKI Jakarta',
   public.ST_SetSRID(public.ST_MakePoint(106.9152, -6.1215), 4326),
   '{"akhwat_area": true, "parking_car": true, "kids_friendly": true}'::jsonb);

-- start_datetime is relative to now() so the sessions always look current.
INSERT INTO public.study_sessions
  (venue_id, speaker_name, title, book_title, audience_type, start_datetime, status, is_online, stream_url)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ustadz Contoh Satu', 'Kajian Tauhid (seed)', 'Kitab Tauhid',
   'umum', date_trunc('hour', now()) + interval '3 hours', 'confirmed', false, null),
  ('22222222-2222-2222-2222-222222222222', 'Ustadz Contoh Dua', 'Kajian Fiqih Sholat (seed)', 'Sifat Sholat Nabi',
   'umum', date_trunc('day', now()) + interval '1 day 18 hours', 'confirmed', false, null),
  ('33333333-3333-3333-3333-333333333333', 'Ustadz Contoh Tiga', 'Kajian Akhlak (seed)', null,
   'ikhwan', date_trunc('day', now()) + interval '2 days 5 hours', 'confirmed', false, null),
  (null, 'Ustadz Contoh Empat', 'Kajian Online Tafsir (seed)', 'Tafsir Ibnu Katsir',
   'umum', date_trunc('day', now()) + interval '1 day 20 hours', 'confirmed', true,
   'https://www.youtube.com/@example/live'),
  ('11111111-1111-1111-1111-111111111111', 'Ustadz Contoh Lima', 'Kajian Menunggu Moderasi (seed)', null,
   'umum', date_trunc('day', now()) + interval '3 days 18 hours', 'pending', false, null);
