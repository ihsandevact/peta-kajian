# Todo: Aplikasi Android Peta Kajian (Expo + Hono + Turborepo)

Detail, acceptance criteria, dan verifikasi tiap task ada di [plan.md](plan.md).
Ukuran: S = 1–2 file · M = 3–5 file.
Keputusan: pnpm · `id.petakajian.app` · phone + tablet · rilis Play Store setelah lengkap · tanpa staging (Supabase lokal + `is_test`).

## Phase 0 — Fondasi monorepo
- [x] T1 (M) Ubah repo jadi workspace Turborepo, Next pindah ke `apps/web` — typecheck/test/build hijau, route build identik; lint sama dengan baseline (374 error lama, bukan regresi)
- [ ] T2 (S) Sesuaikan Vercel Root Directory, GitHub Actions, skrip
- [ ] **Checkpoint A** — deploy dari monorepo tanpa regresi; review user
- [x] T3 (M) Ekstrak `packages/domain` (+ test) — `youtubeIframe` tetap di web (adapter DOM); lint paket menyusul bersama `packages/config`
- [x] T4 (S) Ekstrak `packages/content`
- [x] T5 (S) `packages/db`: tipe Supabase + factory client — `pnpm --filter @peta-kajian/db db:types` untuk regenerate
- [x] T5b (S) Baseline skema + Supabase lokal via Docker (pengganti staging) — migrasi lama diarsip ke `supabase/migrations_legacy/`; `pnpm db:start` / `db:reset` / `db:local:on|off`
  - [ ] Nanti, sebelum migrasi baru pertama di-push: `supabase migration repair --status applied 20261128000000` di produksi (tulis ke tabel riwayat migrasi; minta izin user dulu)
- [x] T6 (M) `packages/ui-tokens` + preset Tailwind web — 112 nilai CSS variable (light/dark) identik sebelum/sesudah; web impor `tokens.css` via path relatif (resolver Tailwind di Turbopack tidak mengikuti export workspace)
- [ ] **Checkpoint B** — lint/test/typecheck/build hijau, web tanpa perubahan visual; review user

## Keamanan (ditemukan saat T8)
- [x] S1 Perbaikan RLS `user_roles`: user bisa angkat diri jadi admin + data kontak terbaca publik — migrasi `20261128120000_protect_user_roles_columns.sql` (trigger) + `20261128120100_restrict_user_roles_reads.sql` (baca), 14 tes pgTAP (`pnpm db:test`), terbukti gagal tanpa perbaikan
- [x] S2a Terapkan trigger (`…120000`) ke produksi — dijalankan user lewat SQL Editor 2026-11-28. Riwayat migrasi produksi belum mencatatnya: sebelum `db push` pertama, `supabase migration repair --status applied 20261128000000 20261128120000`
- [ ] S2b Terapkan pembatasan baca (`…120100`) ke produksi — HANYA setelah kode web commit cc15f59 ter-deploy di produksi
- [x] S3 Audit produksi: cek baris `user_roles` dengan role `admin`/`is_trusted` yang tidak dikenal — dicek user 2026-11-28, aman

## Phase 1 — API & kerangka app
- [x] T7 (S) Kerangka Hono di `packages/api`, mount `/api/v1`, `/health` — zod validator ditambahkan saat route pertama yang menerima input (T27)
- [x] T8 (S) Middleware auth (Bearer/cookie, RLS per request) + `/me` — diuji ke Supabase lokal: Bearer valid/cookie valid 200, tanpa/garbage/tampered 401
- [x] T9 (M) Scaffold Expo: expo-router, NativeWind, Reanimated, Gesture Handler, TanStack Query, jest-expo — SDK 58 (React 19.3 / RN 0.88), NativeWind 4.2.7; bundle Android lolos, light/dark dicek di web. Belum dicoba di device/emulator Android
  - [ ] Cek runtime di device/emulator Android (NativeWind 4.2.7 baru mendokumentasikan SDK 57)
- [ ] T10 (M) Init React Native Reusables + tab bar seperti web
- [ ] T10b (M) Primitif layout phone/tablet (SplitView, ResponsiveGrid, rotasi, navigation rail)
- [ ] T11 (M) Login Google native → `signInWithIdToken`, `/me` via `hc` — user siapkan OAuth client Android
- [ ] **Checkpoint C** — buka app, tab, login, API typed, phone & tablet; review user

## Phase 2 — Layar MVP
- [ ] T12 (M) Daftar kajian
- [ ] T13 (M) Detail kajian (bottom sheet) + bookmark
- [ ] T14 (M) Filter kajian + pemilih wilayah
- [ ] T15 (M) Peta kajian MapLibre
- [ ] **Checkpoint D** — cari → filter → detail → navigasi
- [ ] T16 (M) Daftar masjid
- [ ] T17 (M) Detail masjid + peta
- [ ] T18 (M) Beranda (butuh T12, T19, T22)
- [ ] **Checkpoint E** — Beranda & Masjid setara web
- [ ] T19 (S) Daftar live + badge live di tab
- [ ] T20 (S) Layar pemutar live (fullscreen, keep-awake)
- [ ] T21 (M) Mini-player persisten (drag/minimize, `livePlayerMachine`)
- [ ] **Checkpoint F** — menonton live lancar
- [ ] T22 (S) Jadwal sholat dengan lokasi device
- [ ] T23 (S) Kompas kiblat
- [ ] T24 (S) Kalender hijriah
- [ ] T25 (M) Profil (tanpa menu admin)
- [ ] **Checkpoint G (MVP)** — end-to-end di phone & tablet nyata; review user (belum rilis)

## Phase 3 — Tulis data, notifikasi, konten
- [ ] T26 (M) Service kajian bersama (server action web memakai service)
- [ ] T27 (S) Route Hono tulis kajian + request kontributor
- [ ] T28 (M) Dashboard kontributor di mobile
- [ ] T29 (M) Form tambah/edit kajian di mobile
- [ ] **Checkpoint H** — kontributor kelola kajian dari app & web
- [ ] T30 (M) Migrasi + registrasi token push (uji di Supabase lokal, backup sebelum produksi)
- [ ] T31 (M) Dispatcher push Web Push + Expo/FCM, dipakai cron
- [ ] T32 (S) Notifikasi lokal pengingat
- [ ] **Checkpoint I** — notifikasi server & lokal, Web Push tetap jalan
- [ ] T33 (M) Artikel (list + reader)
- [ ] T34 (M) Doa, Dzikir (mode fokus), Sifat Sholat
- [ ] T35 (M) Puasa, Leaderboard, FAQ
- [ ] **Checkpoint J** — semua fitur non-admin tersedia; review user

## Phase 4 — Rilis
- [ ] T36 (S) Deep link / Android App Links
- [ ] T37 (S) Ikon, splash, cache offline
- [ ] T38 (M) EAS build profiles + CI Turbo
- [ ] T39 (S) Play Store internal testing
- [ ] **Checkpoint K** — uji internal ≥1 minggu, go/no-go produksi
