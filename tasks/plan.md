# Implementation Plan: Aplikasi Android Peta Kajian

_Revisi 4 · 2026-11-28 · Status: keputusan terbuka sudah dijawab, siap dieksekusi mulai T1_
Source spec: tidak ada SPEC.md; diturunkan dari diskusi (Expo + Hono + Turborepo + React Native Reusables + Reanimated, tanpa ORM).
Task list: [todo.md](todo.md)

## Overview

Membangun aplikasi Android native (Expo) berisi semua fitur jamaah & kontributor — **tanpa Portal Admin** —
dengan tampilan konsisten dengan mobile view web saat ini dan animasi yang smooth. Repo diubah menjadi
monorepo Turborepo sehingga web (Next.js) dan mobile berbagi logika domain, konten, tipe database, design
tokens, dan API (Hono). Supabase tetap menjadi backend utama.

## Architecture Decisions

| Keputusan | Alasan |
|---|---|
| **Turborepo + pnpm workspaces** (diputuskan) | Berbagi paket web↔mobile, cache build/test. pnpm didukung Expo untuk monorepo |
| **appId Android `id.petakajian.app`** (diputuskan) | Dipakai di `app.json`, OAuth client Android, `assetlinks.json` |
| **Phone + tablet** (diputuskan) | Satu codebase dengan breakpoint: phone = layout mobile web; tablet = two-pane (list + detail) & grid lebih lebar, rotasi diizinkan |
| **Rilis Play Store setelah fitur lengkap** (diputuskan) | Internal testing setelah CP-J, bukan setelah MVP |
| **Tanpa staging → Supabase lokal (Docker) sebagai pengganti** | Docker sudah terpasang; skema baseline belum ada di repo (tabel inti seperti `study_sessions`, `venues` tidak ada di `supabase/migrations`), jadi baseline di-dump dulu (T5b). Data uji di produksi memakai flag `study_sessions.is_test` |
| **Next.js tetap di `apps/web`** | Portal Admin, SEO, cron Vercel tidak berubah |
| **Expo (expo-router, dev build, New Architecture) di `apps/mobile`** | Native penuh, EAS Build/Submit/Update |
| **React Native Reusables + NativeWind** | Port shadcn/ui untuk RN; web sudah shadcn → komponen & gaya sama. Kode di-copy ke repo (milik kita) |
| **Reanimated + Gesture Handler** | Animasi di UI thread; dipakai RNR dan `@gorhom/bottom-sheet` |
| **Hono di `packages/api`, di-mount di Next `/api/v1/*`** | Satu deployment Vercel; typed RPC client (`hc`) untuk web & mobile; bisa dipindah ke server sendiri nanti |
| **Tanpa ORM (Drizzle/Prisma ditunda)** | Hono membuat Supabase client per request dengan JWT user → RLS tetap berlaku otomatis. Query rumit → fungsi Postgres via `supabase.rpc()`. Lihat "Ditunda" |
| **Bacaan publik langsung dari Supabase** di mobile | RLS sudah ada; Hono hanya untuk tulis & logika istimewa |
| **Auth: Google Sign-In native → `signInWithIdToken`** | OAuth di WebView/redirect diblokir Google; session di SecureStore |
| **Service bersama untuk logika tulis** | Server action web & route Hono memanggil service yang sama di `packages/api` → tanpa duplikasi |

### Struktur target

```
apps/web        Next.js (isi repo saat ini)
apps/mobile     Expo
packages/api        Hono app, services, zod schemas, export AppType
packages/domain     prayerTimes, hijri, qibla, recurring, distance, regions, kajianQuery, livePlayerMachine, youtubeIframe
packages/content    doa, dzikir, hadits harian, sifat sholat, initialArticles
packages/db         tipe Supabase (supabase gen types) + factory client
packages/ui-tokens  warna light/dark, radius, spacing, font, durasi/easing animasi
packages/config     tsconfig & eslint bersama
```

### Pedoman UI & animasi (berlaku untuk setiap layar)
- Setiap layar: skeleton loading, empty state, error state, dark mode, dan **screenshot dibandingkan dengan web mobile 360×800**.
- Setiap layar juga dicek di **tablet (800×1280 portrait & landscape)** memakai primitif layout T10b: list + detail berdampingan bila lebar ≥ 768dp, grid kartu 2–3 kolom, konten dibatasi lebar maksimum agar tidak melebar berlebihan.
- Animasi hanya via Reanimated (shared values, `withTiming`/`withSpring`, layout animations); gesture via Gesture Handler.
- List panjang: FlashList. Bottom sheet: `@gorhom/bottom-sheet`.
- Durasi/easing dari `ui-tokens`; `useReducedMotion()` mematikan animasi dekoratif.
- Target performa: ≥55fps saat scroll/transisi di device kelas menengah (perf monitor dev build).

## Dependency Graph

```
T1 monorepo ─► T2 Vercel/CI ─► CP-A
CP-A ─► T3 domain ─► T4 content ─► T5 db ─► T5b baseline skema + Supabase lokal ─► T6 ui-tokens ─► CP-B
CP-B ─┬─► T7 Hono skeleton ─► T8 auth middleware + /me ───────────────────────┐
      └─► T9 Expo scaffold ─► T10 RNR + tab bar ─► T10b layout tablet ─► T11 login ─┴─► CP-C
CP-C ─► T12 kajian list ─► T13 detail ─► T14 filter ─► T15 peta ─► CP-D
     ─► T16 masjid list ─► T17 masjid detail ─► T18 beranda ─► CP-E
     ─► T19 live list ─► T20 player ─► T21 mini-player ─► CP-F
     ─► T22 sholat ─► T23 kiblat ─► T24 kalender ─► T25 profil ─► CP-G (MVP)
CP-G ─► T26 service kajian ─► T27 route tulis ─► T28 dashboard kontributor ─► T29 form kajian ─► CP-H
     ─► T30 token push ─► T31 dispatcher ─► T32 notif lokal ─► CP-I
     ─► T33 artikel ─► T34 doa/dzikir/sifat sholat ─► T35 puasa/leaderboard/faq ─► CP-J
CP-J ─► T36 deep link ─► T37 aset + offline ─► T38 EAS + CI ─► T39 Play internal ─► CP-K
```

**Paralel:** setelah CP-B, jalur API (T7–T8) dan jalur Expo (T9–T10) independen. Setelah CP-C, grup
Kajian / Masjid / Live / Sholat-Profil independen (T18 Beranda butuh T12 & T22 — kerjakan setelahnya bila paralel).
Setelah CP-G, grup Kontributor / Push / Konten independen. **Sequential wajib:** T1→T2 dan migrasi DB (T30).

**Tanpa staging — aturan pengujian:**
- Migrasi DB selalu diuji dulu di Supabase lokal (`supabase db reset` dari baseline T5b + migrasi), lalu di produksi hanya perubahan **additive** (tambah kolom/tabel, nullable/default) — tidak ada drop/rename di rilis yang sama.
- Sebelum menerapkan migrasi ke produksi: backup (`supabase db dump` data + skema) dan terapkan saat trafik rendah.
- Dev build & preview deploy memakai DB produksi → data uji (kajian) wajib `is_test = true` dan dihapus setelah uji.
- Kredensial DB/`supabase login`/`supabase link` dijalankan sendiri oleh user; tidak disimpan di repo.

**Konvensi verifikasi** (perintah final tergantung Open Question #1):
- Web: `pnpm turbo run lint test build --filter=web`
- Paket: `pnpm turbo run test typecheck --filter=<paket>`
- Mobile: `pnpm --filter mobile test` (jest-expo + RN Testing Library), `pnpm --filter mobile typecheck`, dev build `npx expo run:android`

---

## Task List

### Phase 0 — Fondasi monorepo (perilaku web tidak berubah)

#### Task 1: Ubah repo menjadi workspace Turborepo dengan Next di `apps/web`
**Description:** Pindahkan seluruh aplikasi Next ke `apps/web` dengan `git mv`, buat `pnpm-workspace.yaml`, `turbo.json` (build, dev, lint, test, typecheck), dan root `package.json`. Migrasi lockfile npm → pnpm.
**Acceptance criteria:**
- [ ] `pnpm install` lalu `pnpm turbo run lint test build` hijau dari root
- [ ] `pnpm --filter web dev` menjalankan situs seperti sebelumnya
- [ ] Histori git file terjaga (`git log --follow` pada satu file)
**Verification:** perintah di atas + buka beranda, `/peta`, `/live`, `/admin` di localhost.
**Dependencies:** None
**Files likely touched:** `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `apps/web/package.json`, `.gitignore` (+ pemindahan mekanis seluruh `src/`, `public/`, config)
**Estimated scope:** M (banyak file dipindah, sedikit yang diedit)

#### Task 2: Sesuaikan Vercel, GitHub Actions, dan skrip ke struktur baru
**Description:** Ubah Root Directory project Vercel ke `apps/web`, perbarui path di `.github/workflows/telegram-scraper.yml`, `vercel.json` cron, dan skrip `predev/prebuild`.
**Acceptance criteria:**
- [ ] Preview deploy Vercel sukses dan identik dengan produksi
- [ ] Cron `/api/cron/*` merespons di preview (dengan `CRON_SECRET`)
- [ ] Workflow telegram-scraper berjalan hijau
**Verification:** buka URL preview; panggil satu endpoint cron; jalankan workflow manual (`workflow_dispatch`).
**Dependencies:** T1
**Files likely touched:** `apps/web/vercel.json`, `.github/workflows/telegram-scraper.yml`, `apps/web/package.json`; pengaturan Vercel (manual oleh user)
**Estimated scope:** S

### Checkpoint A — setelah T1–T2
- [ ] Produksi bisa di-deploy dari monorepo tanpa regresi
- [ ] Review dengan user sebelum memecah paket

#### Task 3: Ekstrak `packages/domain`
**Description:** Pindahkan modul murni (`src/lib/domain/*`, `src/utils/{prayerTimes,hijri,qibla,recurring,distance,regions}.ts`) beserta test ke `packages/domain`; web mengimpor `@peta-kajian/domain`.
**Acceptance criteria:**
- [ ] Semua test vitest yang dipindah lulus dari paket
- [ ] Paket tidak mengimpor `next`, `react-dom`, atau API DOM (lint `no-restricted-imports` + `lib: ["ES2022"]` tanpa DOM)
- [ ] Build web sukses
**Verification:** `pnpm turbo run test typecheck --filter=@peta-kajian/domain`; build web.
**Dependencies:** CP-A
**Files likely touched:** `packages/domain/{package.json,tsconfig.json,src/index.ts}`, import di web (dibatasi via re-export bila >5 file)
**Estimated scope:** M

#### Task 4: Ekstrak `packages/content`
**Description:** Pindahkan `src/data/*` (doa, dzikir, hadits, sifat sholat, initialArticles) ke `packages/content`.
**Acceptance criteria:**
- [ ] Halaman Doa, Dzikir, Sifat Sholat, Beranda (hadits) di web tampil sama
- [ ] Build web sukses
**Verification:** build + buka keempat halaman.
**Dependencies:** T3 (pola paket sudah ada)
**Files likely touched:** `packages/content/*`, 4–5 import di web
**Estimated scope:** S

#### Task 5: Buat `packages/db` (tipe Supabase + factory client)
**Description:** Generate `Database` type dengan `supabase gen types`, tambahkan skrip `db:types`, dan factory `createSupabase({ storage, accessToken })` yang dipakai web (cookie) dan mobile (SecureStore).
**Acceptance criteria:**
- [ ] `pnpm --filter @peta-kajian/db db:types` menghasilkan tipe dari skema terkini
- [ ] Client web (`utils/supabase/*`) memakai tipe `Database` tanpa error typecheck
**Verification:** typecheck web; satu query typed (mis. `study_sessions`) mendapat autocomplete.
**Dependencies:** T3
**Files likely touched:** `packages/db/*`, `apps/web/src/utils/supabase/{client,server,admin}.ts`
**Estimated scope:** S

#### Task 5b: Baseline skema dan Supabase lokal (pengganti staging)
**Description:** Tabel inti (`study_sessions`, `venues`, dst.) tidak ada di `supabase/migrations`. Dump skema produksi (schema-only, termasuk RLS & fungsi) menjadi migrasi baseline, tambahkan `supabase/config.jsonc`, dan skrip untuk menjalankan Supabase lokal via Docker. Seed minimal yang cocok dengan skema saat ini.
**Hasil (2026-11-28):** produksi tidak punya riwayat migrasi dan file lama punya versi duplikat + perubahan data, jadi file lama diarsip ke `supabase/migrations_legacy/` dan baseline tunggal `20261128000000_baseline.sql` menggantikannya. `db diff --remote` hanya melaporkan drop/add ulang dua CHECK constraint `study_sessions` dengan definisi identik (artefak normalisasi alat diff). Mendaftarkan baseline sebagai applied di produksi (`migration repair`) ditunda sampai migrasi baru pertama (T30) dan butuh izin user.
**Acceptance criteria:**
- [ ] `supabase db reset` lokal membangun skema lengkap tanpa error (baseline + semua migrasi)
- [ ] `supabase db diff` antara lokal dan produksi kosong (tidak ada drift)
- [ ] Web bisa dijalankan terhadap Supabase lokal lewat `.env.local` alternatif
**Verification:** perintah di atas; buka beranda web dengan DB lokal.
**Dependencies:** T5 (user menjalankan `supabase login` + `supabase link`)
**Files likely touched:** `supabase/config.toml`, `supabase/migrations/20261001_baseline.sql`, `supabase/seed.sql`, `package.json` (skrip)
**Estimated scope:** S

#### Task 6: Buat `packages/ui-tokens` dan preset Tailwind web
**Description:** Ekstrak token warna light/dark, radius, font, plus token animasi dari `globals.css` ke `ui-tokens`; web memakai token tersebut via CSS variables yang dihasilkan.
**Acceptance criteria:**
- [ ] Screenshot beranda, `/peta`, `/masjid` light & dark identik sebelum/sesudah
- [ ] Token tersedia dalam format yang bisa dipakai NativeWind (JS object)
**Verification:** build web; perbandingan screenshot manual.
**Dependencies:** T3
**Files likely touched:** `packages/ui-tokens/*`, `apps/web/src/app/globals.css`, `apps/web/postcss.config.mjs`
**Estimated scope:** M

### Checkpoint B — setelah T3–T6
- [ ] `pnpm turbo run lint test typecheck build` hijau
- [ ] Web produksi tanpa perubahan visual/perilaku
- [ ] Review dengan user

### Phase 1 — API & kerangka aplikasi

#### Task 7: Kerangka Hono di `packages/api` dan mount di Next
**Description:** Buat app Hono (`basePath('/api/v1')`, error handler, zod validator), export `AppType`, mount via `apps/web/src/app/api/v1/[[...route]]/route.ts`. Route `GET /health`.
**Acceptance criteria:**
- [ ] `GET /api/v1/health` → 200 di dev & preview
- [ ] `/api/cron/*` tetap berfungsi (tidak bentrok)
- [ ] `hc<AppType>` typed bisa dipakai dari web
**Verification:** test `app.request('/api/v1/health')` di vitest; curl preview.
**Dependencies:** CP-B
**Files likely touched:** `packages/api/{package.json,src/app.ts,src/index.ts}`, `apps/web/src/app/api/v1/[[...route]]/route.ts`
**Estimated scope:** S

#### Task 8: Middleware auth Hono dan endpoint `/me`
**Description:** Middleware membaca Bearer JWT (mobile) atau cookie session (web), membuat Supabase client per request dengan token user (RLS berlaku), dan menaruh `user` di context. `GET /me` mengembalikan profil + role.
**Acceptance criteria:**
- [ ] `/me` tanpa token → 401; token valid → 200 dengan role (`user`/`kontributor`/`admin`)
- [ ] Token kadaluarsa/palsu → 401
**Verification:** test vitest dengan Supabase di-mock; uji manual dengan token asli.
**Dependencies:** T7, T5
**Files likely touched:** `packages/api/src/middleware/auth.ts`, `packages/api/src/routes/me.ts`, test
**Estimated scope:** S

#### Task 9: Scaffold Expo di `apps/mobile`
**Description:** Buat app Expo (expo-router, TypeScript), pasang NativeWind dengan preset `ui-tokens`, Reanimated, Gesture Handler, TanStack Query, jest-expo. Selaraskan versi React dengan web.
**Acceptance criteria:**
- [ ] Dev build Android jalan di device/emulator
- [ ] Satu layar contoh memakai warna dari `ui-tokens` dan satu animasi Reanimated
- [ ] `pnpm --filter mobile test` dan `typecheck` hijau di Turbo
**Verification:** `npx expo run:android`; test.
**Dependencies:** CP-B
**Files likely touched:** `apps/mobile/{package.json,app.json,metro.config.js,babel.config.js,tailwind.config.js,app/_layout.tsx}`
**Estimated scope:** M

#### Task 10: Init React Native Reusables dan tab bar seperti web
**Description:** Init RNR, tambahkan komponen dasar (Button, Card, Badge, Text, Skeleton). Tab navigator Beranda · Kajian · Live · Masjid · Profil meniru `MobileBottomNav` (indikator aktif beranimasi, badge live), dark mode.
**Acceptance criteria:**
- [ ] Tab bar terlihat sama dengan web mobile (screenshot 360×800, light/dark)
- [ ] Perpindahan tab dengan indikator beranimasi tanpa jank
**Verification:** perbandingan screenshot; test render tab bar.
**Dependencies:** T9
**Files likely touched:** `apps/mobile/components/ui/*`, `apps/mobile/app/(tabs)/_layout.tsx`, `apps/mobile/components/TabBar.tsx`
**Estimated scope:** M

#### Task 10b: Primitif layout responsif phone/tablet
**Description:** Hook `useLayout()` (phone < 768dp, tablet ≥ 768dp, orientasi), komponen `SplitView` (list + detail berdampingan di tablet, push/sheet di phone), `ResponsiveGrid`, dan `ContentContainer` (lebar maksimum). Izinkan rotasi di tablet, kunci portrait di phone; tab bar menjadi navigation rail di tablet landscape.
**Acceptance criteria:**
- [ ] Layar contoh tampil benar di emulator phone dan tablet, portrait & landscape
- [ ] Rotasi tidak me-reset state layar
- [ ] Phone tetap identik dengan web mobile
**Verification:** test unit `useLayout` (breakpoint); screenshot di emulator Pixel 7 dan Pixel Tablet.
**Dependencies:** T10
**Files likely touched:** `apps/mobile/lib/layout.ts`, `apps/mobile/components/layout/{SplitView,ResponsiveGrid,ContentContainer}.tsx`, `apps/mobile/app.json`
**Estimated scope:** M

#### Task 11: Login Google native dan panggil `/me`
**Description:** Google Sign-In native → `supabase.auth.signInWithIdToken`; session di SecureStore; layar login meniru `LoginNudgePrompt`; panggil `/api/v1/me` via `hc` dengan Bearer token. Siapkan OAuth client Android (SHA-1 debug & release).
**Acceptance criteria:**
- [ ] Login & logout berhasil di device; session bertahan setelah app ditutup
- [ ] Role kontributor tampil dari `/me`
**Verification:** manual di device; test hook auth dengan mock.
**Dependencies:** T8, T10b
**Files likely touched:** `apps/mobile/lib/{supabase,auth,api}.ts`, `apps/mobile/app/login.tsx`, `apps/mobile/app.json`
**Estimated scope:** M

### Checkpoint C — setelah T7–T11
- [ ] App terbuka, tab berfungsi, login, API typed
- [ ] Kerangka tampil benar di phone dan tablet
- [ ] Review dengan user (risiko utama — login native & versi React — sudah terjawab)

### Phase 2 — Layar MVP (vertical slices)

#### Task 12: Daftar kajian
**Description:** Tab Kajian menampilkan sesi kajian dari Supabase dengan ekspansi kajian rutin (`domain`), jarak (bila lokasi tersedia), FlashList, skeleton, pull-to-refresh.
**Acceptance criteria:**
- [ ] Data & urutan sama dengan `/peta` di web untuk filter default
- [ ] Skeleton → konten dengan animasi masuk; empty/error state
**Verification:** test hook query; bandingkan dengan web.
**Dependencies:** CP-C
**Files likely touched:** `apps/mobile/app/(tabs)/kajian/index.tsx`, `apps/mobile/features/kajian/{useKajianList.ts,KajianCard.tsx}`
**Estimated scope:** M

#### Task 13: Detail kajian (bottom sheet) dan bookmark
**Description:** Padanan `KajianPreviewModal`: bottom sheet detail, tombol share, buka navigasi Google Maps, bookmark (Supabase untuk user login, MMKV untuk tamu).
**Acceptance criteria:**
- [ ] Sheet bisa di-swipe dengan gesture halus
- [ ] Bookmark tersinkron dengan web untuk akun yang sama
**Verification:** manual; test util bookmark.
**Dependencies:** T12
**Files likely touched:** `apps/mobile/features/kajian/{KajianDetailSheet.tsx,useBookmarks.ts}`, `apps/mobile/lib/storage.ts`
**Estimated scope:** M

#### Task 14: Filter kajian dan pemilih wilayah
**Description:** Padanan `SidebarFilter` + `RegionPickerModal` (kategori, waktu, online/offline, wilayah).
**Acceptance criteria:**
- [ ] Hasil filter sama dengan web untuk kombinasi yang sama
- [ ] Pilihan filter tersimpan antar sesi
**Verification:** test logika filter (di `domain` bila belum ada); manual.
**Dependencies:** T12
**Files likely touched:** `apps/mobile/features/kajian/{FilterSheet.tsx,RegionPicker.tsx}`, `packages/domain/src/kajianQuery.ts`
**Estimated scope:** M

#### Task 15: Peta kajian (MapLibre)
**Description:** Toggle list/peta memakai `@maplibre/maplibre-react-native` dengan style MapTiler yang sama, marker kajian, tap marker → detail sheet.
**Acceptance criteria:**
- [ ] Marker sesuai daftar terfilter; pan/zoom ≥55fps
- [ ] Tap marker membuka detail kajian
**Verification:** manual di device kelas menengah.
**Dependencies:** T13, T14
**Files likely touched:** `apps/mobile/features/kajian/KajianMap.tsx`, `apps/mobile/app.json` (plugin), `apps/mobile/app/(tabs)/kajian/index.tsx`
**Estimated scope:** M

### Checkpoint D — setelah T12–T15
- [ ] Alur cari → filter → detail → navigasi bekerja; review singkat user

#### Task 16: Daftar masjid
**Description:** Tab Masjid: daftar dengan region picker & pencarian, skeleton (padanan `MosqueClient`, `MosqueCardItem`).
**Acceptance criteria:**
- [ ] Data & pencarian sama dengan `/masjid` web
- [ ] Scroll list panjang tanpa jank
**Verification:** manual; test hook query.
**Dependencies:** CP-C
**Files likely touched:** `apps/mobile/app/(tabs)/masjid/index.tsx`, `apps/mobile/features/masjid/{useMosques.ts,MosqueCard.tsx}`
**Estimated scope:** M

#### Task 17: Detail masjid dan peta masjid
**Description:** Layar detail (`/masjid/[slug]`): info, fasilitas, kajian di masjid tsb, peta, navigasi.
**Acceptance criteria:**
- [ ] Semua informasi web tampil; daftar kajian masjid benar
- [ ] Shared-element/transisi masuk halus dari kartu ke detail
**Verification:** manual dibandingkan dengan web.
**Dependencies:** T16, T15 (komponen peta)
**Files likely touched:** `apps/mobile/app/masjid/[slug].tsx`, `apps/mobile/features/masjid/MosqueDetail.tsx`
**Estimated scope:** M

#### Task 18: Beranda
**Description:** Padanan `HomeDashboardClient`: ringkasan waktu sholat, kajian terdekat, live aktif, hadits harian; animasi kartu bertahap.
**Acceptance criteria:**
- [ ] Bagian & urutan sama dengan beranda web mobile
- [ ] Tap tiap kartu membuka layar terkait
**Verification:** perbandingan screenshot; manual.
**Dependencies:** T12, T19, T22 (data yang ditampilkan)
**Files likely touched:** `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/features/home/*`
**Estimated scope:** M

### Checkpoint E — setelah T16–T18
- [ ] Beranda & Masjid setara web; review singkat user

#### Task 19: Daftar live
**Description:** Tab Live: channel YouTube, stream live/upcoming/ended dari Supabase, badge verified, badge live di tab bar.
**Acceptance criteria:**
- [ ] Status live sama dengan `/live` web
- [ ] Badge di tab bar muncul saat ada live
**Verification:** manual; test hook.
**Dependencies:** CP-C
**Files likely touched:** `apps/mobile/app/(tabs)/live/index.tsx`, `apps/mobile/features/live/{useChannels.ts,VideoCard.tsx}`
**Estimated scope:** S

#### Task 20: Layar pemutar live
**Description:** `react-native-youtube-iframe`, fullscreen landscape, keep-awake saat menonton, info kajian di bawah video.
**Acceptance criteria:**
- [ ] Video live & rekaman diputar; rotasi ke fullscreen berfungsi
- [ ] Layar tidak mati selama video diputar
**Verification:** manual di device.
**Dependencies:** T19
**Files likely touched:** `apps/mobile/app/live/[videoId].tsx`, `apps/mobile/features/live/Player.tsx`
**Estimated scope:** S

#### Task 21: Mini-player persisten (drag & minimize)
**Description:** Pemutar tetap jalan saat pindah tab; bisa di-drag, di-minimize, ditutup dengan gesture — state dikendalikan `livePlayerMachine` dari `domain`.
**Acceptance criteria:**
- [ ] Transisi full ↔ mini ↔ closed halus (Reanimated) dan sesuai mesin status
- [ ] Test `livePlayerMachine` tetap hijau
**Verification:** test domain; manual.
**Dependencies:** T20
**Files likely touched:** `apps/mobile/features/live/{MiniPlayer.tsx,LivePlayerProvider.tsx}`, `apps/mobile/app/_layout.tsx`
**Estimated scope:** M

### Checkpoint F — setelah T19–T21
- [ ] Menonton live lancar termasuk mini-player; review singkat user

#### Task 22: Jadwal sholat dengan lokasi device
**Description:** `expo-location` (izin runtime), jadwal sholat via `domain/prayerTimes`, hitung mundur waktu berikutnya.
**Acceptance criteria:**
- [ ] Jadwal sama dengan `/sholat` web untuk koordinat yang sama
- [ ] Penolakan izin → pilih kota manual
**Verification:** test domain (sudah ada); manual.
**Dependencies:** CP-C
**Files likely touched:** `apps/mobile/app/sholat.tsx`, `apps/mobile/lib/location.ts`
**Estimated scope:** S

#### Task 23: Kompas kiblat
**Description:** Arah kiblat dari `domain/qibla` + heading `expo-location`, jarum beranimasi, petunjuk kalibrasi.
**Acceptance criteria:**
- [ ] Selisih ≤5° dibanding aplikasi kompas pembanding di 2 device
**Verification:** manual di 2 device.
**Dependencies:** T22
**Files likely touched:** `apps/mobile/app/kiblat.tsx`, `apps/mobile/features/sholat/QiblaCompass.tsx`
**Estimated scope:** S

#### Task 24: Kalender hijriah
**Description:** Padanan `HijriCalendarGrid` memakai `domain/hijri`, swipe antar bulan.
**Acceptance criteria:**
- [ ] Tanggal sama dengan `/kalender` web
**Verification:** manual; test domain.
**Dependencies:** CP-C
**Files likely touched:** `apps/mobile/app/kalender.tsx`, `apps/mobile/features/kalender/HijriGrid.tsx`
**Estimated scope:** S

#### Task 25: Profil
**Description:** Tab Profil: info akun, bookmark & kehadiran, toggle tema, menu ke fitur lain (padanan `ProfileMenuBottomSheet` tanpa menu admin), logout.
**Acceptance criteria:**
- [ ] Tidak ada entry ke Portal Admin walau akun admin
- [ ] Tema tersimpan; logout membersihkan session
**Verification:** manual dengan akun user, kontributor, admin.
**Dependencies:** T11, T13
**Files likely touched:** `apps/mobile/app/(tabs)/profil/index.tsx`, `apps/mobile/features/profile/*`
**Estimated scope:** M

### Checkpoint G (MVP) — setelah T22–T25
- [ ] Semua layar MVP dipakai end-to-end di device nyata
- [ ] Lint/test/typecheck hijau di seluruh workspace
- [ ] Review dengan user (belum dirilis ke Play Store — rilis setelah fitur lengkap)

### Phase 3 — Tulis data, notifikasi, konten

#### Task 26: Service kajian bersama
**Description:** Pindahkan logika `submitKajian`, `updateKajian`, `deleteKajian`, `requestContributorAccess` dari `apps/web/src/app/actions/kajian.ts` ke `packages/api/src/services/kajian.ts` (input zod); server action web memanggil service.
**Acceptance criteria:**
- [ ] Perilaku form kajian di web tidak berubah (termasuk moderasi & recurring)
- [ ] Test unit service untuk jalur sukses, validasi gagal, dan bukan pemilik
**Verification:** test; uji manual submit di web.
**Dependencies:** CP-G
**Files likely touched:** `packages/api/src/services/kajian.ts`, `packages/api/src/schemas/kajian.ts`, `apps/web/src/app/actions/kajian.ts`, test
**Estimated scope:** M

#### Task 27: Route Hono untuk tulis kajian
**Description:** `POST/PATCH/DELETE /api/v1/kajian`, `POST /api/v1/contributor-requests` memakai service T26 dan auth T8.
**Acceptance criteria:**
- [ ] User biasa tidak bisa mengubah kajian milik orang lain (403/RLS)
- [ ] Respons typed via `hc`
**Verification:** test Hono `app.request` untuk tiap role.
**Dependencies:** T26
**Files likely touched:** `packages/api/src/routes/kajian.ts`, `packages/api/src/app.ts`, test
**Estimated scope:** S

#### Task 28: Dashboard kontributor di mobile
**Description:** Daftar kajian milik kontributor dengan status moderasi, hapus kajian, dan alur request akses kontributor.
**Acceptance criteria:**
- [ ] Data sama dengan `/kontributor/dashboard` web
- [ ] Hapus dengan konfirmasi; request akses terkirim
**Verification:** manual dengan akun kontributor.
**Dependencies:** T27
**Files likely touched:** `apps/mobile/app/kontributor/index.tsx`, `apps/mobile/features/kontributor/*`
**Estimated scope:** M

#### Task 29: Form tambah/edit kajian di mobile
**Description:** Form (padanan `EditSessionModal`, `RecurringRuleSelector`, `VenueLocationPicker`) dengan validasi zod yang sama, upload poster ke Supabase Storage.
**Acceptance criteria:**
- [ ] Kajian dibuat dari app tampil di web setelah moderasi
- [ ] Error validasi sama dengan web
**Verification:** manual end-to-end; test form.
**Dependencies:** T28
**Files likely touched:** `apps/mobile/app/kontributor/form.tsx`, `apps/mobile/features/kontributor/{KajianForm.tsx,RecurringPicker.tsx,VenuePicker.tsx}`
**Estimated scope:** M

### Checkpoint H — setelah T26–T29
- [ ] Kontributor bisa mengelola kajian dari app & web; review user

#### Task 30: Registrasi token push
**Description:** Migrasi `push_subscriptions` (kolom `channel`, `expo_push_token`; kolom Web Push jadi nullable untuk baris mobile); route `POST/DELETE /api/v1/push-tokens`; registrasi `expo-notifications` + izin `POST_NOTIFICATIONS`.
**Acceptance criteria:**
- [ ] Mengaktifkan pengingat menyimpan token terkait user; menonaktifkan menghapusnya
- [ ] Baris Web Push lama tetap valid
**Verification:** `supabase db reset` lokal + uji Web Push & token mobile terhadap DB lokal; di produksi: backup dulu, terapkan migrasi additive saat trafik rendah, cek Web Push masih terkirim.
**Dependencies:** CP-G, T5b
**Files likely touched:** `supabase/migrations/<tgl>_mobile_push_tokens.sql`, `packages/api/src/routes/push.ts`, `apps/mobile/lib/notifications.ts`
**Estimated scope:** M

#### Task 31: Dispatcher push (Web Push + Expo/FCM)
**Description:** `packages/api/src/services/pushDispatcher.ts` mengirim ke Web Push atau Expo Push (FCM) sesuai `channel`, menghapus token invalid; cron `push-reminders` & `sendTestNotificationAction` memakainya; tap notifikasi membuka detail kajian.
**Acceptance criteria:**
- [ ] Pengingat H-2 jam diterima di app (foreground & background) dan di browser
- [ ] Token invalid terhapus otomatis
**Verification:** test dispatcher (mock); kirim notifikasi tes manual.
**Dependencies:** T30
**Files likely touched:** `packages/api/src/services/pushDispatcher.ts`, `apps/web/src/app/api/cron/push-reminders/route.ts`, `apps/web/src/app/actions/notifications.ts`, test
**Estimated scope:** M

#### Task 32: Notifikasi lokal pengingat
**Description:** Pengingat kajian yang di-bookmark dijadwalkan lokal (padanan `utils/reminders.ts`); opsional notifikasi waktu sholat.
**Acceptance criteria:**
- [ ] Notifikasi muncul walau app ditutup; batal saat bookmark dihapus
**Verification:** manual (jadwalkan 2 menit ke depan).
**Dependencies:** T30, T13
**Files likely touched:** `apps/mobile/lib/localReminders.ts`, `apps/mobile/features/kajian/useBookmarks.ts`
**Estimated scope:** S

### Checkpoint I — setelah T30–T32
- [ ] Notifikasi server & lokal bekerja tanpa merusak Web Push; review user

#### Task 33: Artikel
**Description:** Daftar artikel & reader (padanan `/artikel`, `ArticleReaderClient`), ukuran font tersimpan.
**Acceptance criteria:**
- [ ] Artikel & sumber sama dengan web; placeholder nama sumber saat tanpa gambar
**Verification:** manual.
**Dependencies:** CP-G
**Files likely touched:** `apps/mobile/app/artikel/{index,[slug]}.tsx`, `apps/mobile/features/artikel/*`
**Estimated scope:** M

#### Task 34: Doa, Dzikir, Sifat Sholat
**Description:** Layar dari `packages/content`; mode fokus dzikir dengan counter beranimasi & haptic.
**Acceptance criteria:**
- [ ] Konten identik dengan web; progres dzikir tersimpan
**Verification:** manual.
**Dependencies:** CP-G
**Files likely touched:** `apps/mobile/app/{doa,dzikir,sifat-sholat}.tsx`, `apps/mobile/features/dzikir/DzikirFocus.tsx`
**Estimated scope:** M

#### Task 35: Puasa, Leaderboard, FAQ
**Description:** Tiga layar sederhana dari `domain`/Supabase.
**Acceptance criteria:**
- [ ] Data & isi sama dengan web
**Verification:** manual.
**Dependencies:** CP-G
**Files likely touched:** `apps/mobile/app/{puasa,leaderboard,faq}.tsx`
**Estimated scope:** M

### Checkpoint J — setelah T33–T35
- [ ] Semua fitur non-admin tersedia; review user

### Phase 4 — Rilis

#### Task 36: Deep link / Android App Links
**Description:** Linking expo-router untuk `/masjid/*`, `/artikel/*`, `/peta`, `/live`; `apps/web/public/.well-known/assetlinks.json`.
**Acceptance criteria:**
- [ ] Link dari WhatsApp membuka layar yang tepat di app (dan web bila app tidak terpasang)
**Verification:** `adb shell am start -a android.intent.action.VIEW -d <url>`; manual.
**Dependencies:** CP-J
**Files likely touched:** `apps/mobile/app.json`, `apps/web/public/.well-known/assetlinks.json`
**Estimated scope:** S

#### Task 37: Ikon, splash, cache offline
**Description:** Ikon adaptif & splash dari `petakajian-logo`; persist cache TanStack Query ke MMKV; banner offline.
**Acceptance criteria:**
- [ ] Mode pesawat: data terakhir tetap tampil + banner offline
- [ ] Ikon adaptif benar di launcher
**Verification:** manual.
**Dependencies:** T36
**Files likely touched:** `apps/mobile/app.json`, `apps/mobile/assets/*`, `apps/mobile/lib/queryClient.ts`
**Estimated scope:** S

#### Task 38: EAS build profiles dan CI
**Description:** `eas.json` (development/preview/production), keystore di EAS credentials, EAS Update channel, GitHub Actions dengan Turbo (hanya build yang terdampak).
**Acceptance criteria:**
- [ ] Build `production` menghasilkan AAB bertanda tangan
- [ ] PR yang hanya mengubah web tidak memicu build mobile
**Verification:** jalankan workflow; cek artifact.
**Dependencies:** T37
**Files likely touched:** `apps/mobile/eas.json`, `.github/workflows/mobile.yml`, `.github/workflows/ci.yml`
**Estimated scope:** M

#### Task 39: Play Store internal testing
**Description:** Listing, kebijakan privasi (lokasi, notifikasi, akun Google), formulir Data Safety, `eas submit` ke track internal.
**Acceptance criteria:**
- [ ] Tester bisa memasang dari Play Store internal track
**Verification:** install dari Play Store di device tester.
**Dependencies:** T38
**Files likely touched:** `apps/mobile/eas.json`; halaman kebijakan privasi di web (`apps/web/src/app/privasi/page.tsx`)
**Estimated scope:** S (sebagian besar manual oleh user)

### Checkpoint K — Complete
- [ ] Semua acceptance criteria terpenuhi
- [ ] Uji internal ≥1 minggu tanpa crash blocker
- [ ] Go/no-go produksi bersama user

## Ditunda (di luar cakupan)
- **Portal Admin di app.**
- **iOS** — stack siap; butuh Apple Sign-In dan akun developer Apple.
- **ORM (Drizzle)** — ditinjau ulang bila: banyak transaksi multi-tabel di server, RPC/query agregasi sulit dirawat, atau ada rencana pindah dari Supabase. Semua akses data server terkumpul di `packages/api`/`packages/db` sehingga bisa ditambah tanpa mengubah app.
- **Hono sebagai server terpisah** (Cloudflare Workers/Node).
- **Migrasi semua server actions web ke Hono** — hanya yang dibutuhkan mobile.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Versi React web (19.2.8) tidak sama dengan yang dikunci Expo SDK | High | Diuji di T9 (awal); pnpm mengizinkan versi per app atau samakan ke versi Expo |
| Migrasi monorepo merusak deploy/cron | High | T2 diverifikasi di preview deploy sebelum merge; CP-A |
| Konfigurasi Google Sign-In (SHA-1, nonce) | Med | T11 di Phase 1; uji keystore debug & release |
| Tampilan app melenceng dari web | Med | `ui-tokens` bersama + RNR + perbandingan screenshot di setiap task |
| Animasi berat di device low-end | Med | Reanimated UI thread, FlashList, reduce-motion, target ≥55fps |
| Duplikasi logika web vs Hono | Med | Service bersama (T26) |
| Migrasi `push_subscriptions` mengganggu Web Push | Med | Kolom tambahan + nullable, diuji di Supabase lokal (T5b) lalu backup sebelum produksi (T30) |
| Tidak ada staging; dev build & preview menulis ke DB produksi | High | Supabase lokal untuk migrasi, flag `is_test` untuk data uji, migrasi additive-only, backup sebelum apply |
| Baseline skema tidak ada di repo | Med | T5b: dump baseline + `db diff` harus kosong sebelum migrasi baru |
| Layout tablet menambah effort tiap layar | Med | Primitif `SplitView`/`ResponsiveGrid` dibuat sekali (T10b), dipakai ulang |
| Scope rewrite besar & rilis baru setelah lengkap | Med | Checkpoint per grup fitur; APK preview (EAS internal distribution) bisa dibagikan ke tester terbatas sebelum Play Store |

## Keputusan (terjawab 2026-11-28)
1. Package manager: **pnpm**.
2. appId: **`id.petakajian.app`**.
3. Tablet: **didukung penuh** (phone + tablet, T10b).
4. Rilis Play Store: **setelah fitur lengkap** (setelah CP-J).
5. Staging: **tidak ada** → Supabase lokal via Docker + aturan pengujian di atas.

## Open Questions
- Tidak ada yang memblokir. Perlu disiapkan user sebelum T5b: akses `supabase login`/`supabase link` ke project produksi. Sebelum T11: akses Google Cloud Console untuk membuat OAuth client Android.
