# Unsaid — tulis yang tak terucap

Papan pengakuan anonim: tulis pengakuan/curhatan tanpa nama, tempel sebagai
kartu catatan, beri reaksi (hati, peluk, tertawa), komentar anonim, cari dan
filter kategori, urut terbaru/terbanyak reaksi, laporkan kartu bermasalah.

## Stack & ekosistem React

- Next.js 16 App Router + TypeScript strict, deploy Vercel
- Motion (animasi), Lucide React (ikon), CSS terstruktur satu konsep warna
- TanStack Query: data papan dari `/api/posts`, cache + refetch berkala
- Zustand: state UI (cari, filter, urutan, composer, toast)
- React Hook Form + Zod: form pengakuan + validasi
- date-fns: waktu relatif Bahasa Indonesia
- react-use: useDebounce (cari), useLocalStorage (draf/nama samaran),
  useCopyToClipboard (bagikan), useMedia (layout), useIntersection (muat lagi)
- Neon Postgres (`@neondatabase/serverless`): database, hanya server-side
- Firebase Cloud Messaging: notifikasi web push (menunggu project terhubung)

## Clean architecture

- `src/domain/` entitas, kategori, aturan moderasi murni
- `src/application/` use case kirim pengakuan, reaksi, komentar, laporan + ports
- `src/infrastructure/` Neon repository, Bynara moderation client (server),
  HTTP moderation client (browser), localStorage repository, Firebase notifikasi
- `src/presentation/` komponen UI, hook papan, store Zustand, providers
- `app/` halaman tipis + Route Handler `/api/posts`, `/api/moderate`,
  `/api/notifications/token`

## Moderasi AI Bynara

Route Handler server memanggil `https://router.bynara.id/v1/chat/completions`.
Token lama hanya di env server `NARAROUTER_API_KEY` (+ `NARAROUTER_MODEL`),
tidak pernah di frontend/repo. Hasil lolos/tahan/tolak: fitnah nama, doxing,
pelecehan, ancaman, spam promosi, konten seksual anak, menyakiti diri.
Yang meragukan masuk antrean. Tanpa token, fallback filter lokal + antrean.

## Database Neon

Skema `db/schema.sql` (posts, reactions, comments, notification tokens).
`DATABASE_URL` hanya di environment Vercel. Tanpa Neon terhubung, aplikasi
tetap jalan dengan localStorage perangkat + seed berlabel Contoh.

## Firebase notifikasi

Isi env publik `NEXT_PUBLIC_FIREBASE_*` + VAPID key, service account hanya
server-side `FIREBASE_SERVICE_ACCOUNT_JSON`. Lihat `.env.example`.

## Jalan lokal

```bash
npm install
npm run dev
npm run build
```

## Data kampus (JSON)

`src/data/kampus.json` — subset terverifikasi berbasis data PDDikti
(Pangkalan Data Pendidikan Tinggi, Kemdiktisaintek), diambil 2026-12-27.
Ambil massal 4.295 kampus dari API publik PDDikti terblokir saat pengambilan,
jadi subset awal 40 kampus dan siap dilengkapi dari ekspor PDDikti resmi.
Autocomplete membaca JSON ini secara lazy; pengakuan di Neon hanya menyimpan
nama kampus terpilih (`kampus_nama`), papan bisa difilter per kampus.


Emoji SVG: Twemoji (https://github.com/jdecked/twemoji), lisensi CC BY 4.0.

## Routes (English code naming, Indonesian UI)

- `/` board, `/write`, `/me`, `/campuses`, `/campuses/[id]`,
  `/confessions/[id]`, `/explore`, `/rules`, `/about`
- Legacy Indonesian routes redirect to the English routes.
- Visual: professional modern social UI — neutral light background, white
  surfaces, layered soft shadows, consistent radius, Instagram-gradient
  accents only for the logo, primary buttons, and active states.
- Instagram posting: owner posts an approved confession from `/me`;
  server renders a 1080x1350 JPEG card at `/api/posts/[id]/card` and
  publishes via Graph API container + publish. Instagram mentions are
  stored separately and included in the caption.

## Instagram posting (@unsaid.official.menfess)

- Only confessions that passed moderation (`lolos`) and belong to the
  requesting device can be posted, from `/me` via
  `POST /api/posts/[id]/instagram`.
- The server renders the confession as a JPEG card, creates a Graph API
  media container, waits for it to finish processing, then publishes.
  The published media id is stored (`ig_media_id`) so the same confession
  is never posted twice.
- Caption: confession text, alias/campus, Instagram mentions collected in
  the editor (`@username`), a link-in-bio call to action, and hashtags.
- Credentials live only in Vercel Production env
  (`INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID`). After changing them,
  a new production deployment is required before the running app sees the
  new values; pushing to `main` triggers that deployment automatically.

## Strict moderation policy

Confessions and comments are judged before they appear, by the Bynara AI
moderator plus local rules. Rejected: hate speech based on ethnicity,
religion, race, or identity; threats of violence; targeted harassment;
doxxing; defamation naming a person; sexual content involving minors;
encouragement of self-harm; fraud; spam; and incitement to crime.
Anything doubtful is held in queue: it does not appear on the board and
is never posted to Instagram. Rejection reasons are shown to the owner
in `/me`, the legal basis is written in `/rules`, and a card reported by
three different devices is hidden automatically.

## Threads dark full-bleed (2026-12-27)

- UI gaya Threads mode gelap, full-bleed mobile di semua halaman: hairline
  edge-to-edge, tanpa kotak inset, navigasi bawah hilang di `/explore` dan
  detail pengakuan (bar atas tombol kembali), zoom dikunci
  (`maximumScale: 1`, `userScalable: false`), tap highlight dimatikan.
- Avatar dari library Boring Avatars (SVG deterministik per alias + id),
  bukan inisial teks.
- Satu user satu reaksi per pengakuan: memilih reaksi lain mengganti,
  memilih yang sama membatalkan; dikunci unique index Neon
  `(post_id, voter)` dan dedupe data lama saat migrasi.
- Skeleton gelap gaya Threads di feed, detail, explore, me, campuses,
  dan rute loading; tombol proses menampilkan spinner.
