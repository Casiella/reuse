# ReUse

PWA **ReUse — Your Old, Their Gold**: tempat mahasiswa menjual, menukar, atau mendonasikan barang bekas di sekitar kampus.
Data tersimpan di Supabase: barang yang diposting satu akun langsung terlihat di akun lain.

Repo ini dipakai terus untuk semua sprint. Sprint 1 (versi lama, belum pakai database) ada di [reuse-sprint1](https://github.com/anasyadyandra/reuse-sprint1).

## Riwayat sprint

| Sprint | Tanggal | Goal | Catatan |
|---|---|---|---|
| 1 | 6–13 Nov 2026 | Mahasiswa terverifikasi bisa memposting barang dan melihat detailnya | [docs/sprint-1.md](docs/sprint-1.md) |
| 2 | 14–21 Nov 2026 | Seeker bisa menemukan barang di kampusnya dan menghubungi owner | [docs/sprint-2.md](docs/sprint-2.md) |
| 3 | [tanggal] | Transaksi selesai sampai barang berpindah tangan + panel admin | [docs/sprint-3.md](docs/sprint-3.md) |

## Cakupan Sprint 2 (sprint berjalan)

| ID | Sprint Backlog | SP | PIC | Status |
|---|---|---|---|---|
| PBI-05 | Home: listing terbaru per kampus | 8 | Fikriyyah | ✅ |
| PBI-06 | Search kata kunci + chip kategori | 5 | Casiella | ✅ |
| PBI-07 | Campus filter: kampus, area kos, mode | 3 | Wella | ✅ |
| PBI-08 | Chat realtime + 3 template pesan | 8 | Anassya | ✅ |

Juga di sprint ini: PBI-01 (OTP) dan PBI-02 (posting) yang sebelumnya disimulasikan sekarang **benar-benar memakai Supabase Auth, Storage, dan Database**.

## Struktur folder

```
reuse/
├── index.html              # semua layar (section.screen)
├── manifest.webmanifest    # PWA: nama, ikon, mode layar penuh
├── sw.js                   # service worker: offline + notifikasi push
├── css/styles.css          # gaya & token warna
├── js/config.js            # URL & publishable key Supabase
├── js/qris.js, js/vendor/  # QRIS dinamis, pembaca & pembuat QR
├── js/app/                 # logika aplikasi, satu file per fitur (dimuat berurutan, berbagi ruang lingkup)
│   ├── core.js     ikon, koneksi, data, navigasi, query barang (sinonim, halaman)
│   ├── trust.js    verifikasi email, password, ketentuan, tangguhkan, blokir, tanya admin
│   ├── auth.js     masuk/daftar, pilih kampus
│   ├── browse.js   beranda, filter, pencarian, muat lagi
│   ├── post.js     posting & edit barang
│   ├── item.js     detail, tandai selesai, sundul, favorit, peta COD
│   ├── deal.js     kartu COD di chat
│   ├── pay.js      bayar QRIS
│   ├── rating.js   rating penjual
│   ├── chat.js     chat, foto chat, tanda dibaca, realtime
│   ├── profile.js  profil, favorit, komplain + bukti
│   ├── admin.js    panel admin
│   ├── cs.js       bot customer service
│   ├── pwa.js      pasang aplikasi, notifikasi push, tautan notifikasi
│   └── boot.js     start aplikasi (paling akhir)
├── supabase/migrations/    # 001–015, jalankan berurutan
├── supabase/functions/push # Edge Function pengirim notifikasi
├── supabase/tests/rls_test.sql  # 217 skenario uji keamanan
├── img/ (icons/ untuk PWA)
├── vercel.json
└── docs/ (sprint-N.md, changelog.md)
```

## Setup Supabase (± 10 menit)

1. **Buat project** di https://supabase.com → New project.
2. **Buat tabel:** buka *SQL Editor → New query*, tempel seluruh isi `supabase/migrations/001_sprint2_schema.sql`, klik **Run**. Ini membuat tabel `profiles`, `items`, `conversations`, `messages`, bucket foto `item-photos`, aturan keamanan (RLS), dan mengaktifkan Realtime. Aman dijalankan ulang.
3. **Isi `js/config.js`:** ambil *Project URL* dan *anon public key* dari *Project Settings → API*.
4. **Pilih cara login** (`AUTH_MODE` di `js/config.js`):

   **a. `'otp'` (sesuai desain, kode dikirim ke email kampus)**
   - *Authentication → Email Templates*: di template **Magic Link** dan **Confirm signup**, ganti isinya supaya memuat kode, misalnya:
     `<h2>Kode ReUse kamu: {{ .Token }}</h2><p>Berlaku 1 jam.</p>`
   - *Authentication → Sign In / Providers → Email*: cek **Email OTP Length**. Samakan dengan `OTP_LENGTH` di `config.js` (default 6).
   - **Wajib pasang SMTP sendiri** di *Authentication → Emails → SMTP Settings* (contoh gratis: Resend atau Brevo). Email bawaan Supabase hanya mengirim ke alamat anggota tim project dan dibatasi beberapa email per jam, jadi email `.ac.id` teman-teman tidak akan menerima kode.

   **b. `'password'` (paling cepat untuk demo)**
   - *Authentication → Sign In / Providers → Email*: matikan **Confirm email**.
   - Login pakai email `.ac.id` + password. Akun baru otomatis dibuat saat pertama masuk.

5. **Jalankan lokal:** `npx serve .` lalu buka http://localhost:3000. Kalau `config.js` belum diisi, aplikasi menampilkan layar "Supabase belum tersambung".

## GitHub + Vercel

```bash
git remote add origin https://github.com/anasyadyandra/reuse.git
git push -u origin main
```

Lalu di Vercel: **Add New → Project →** pilih repo `reuse` → Framework Preset **Other**, Build Command kosong, Output Directory `.` → Deploy. Setiap `git push` ke `main` otomatis ter-deploy.

## Cara demo (19 Nov)

1. Buka app di **dua browser/HP** (atau satu jendela biasa + satu incognito), login dengan dua email kampus berbeda.
2. Akun A: tombol **+** → posting barang (foto, mode, area kos, titik COD).
3. Akun B: barang A langsung muncul di **Beranda** (live, tanpa refresh).
4. Akun B: **Cari** kata kunci / pilih chip kategori; di Beranda pakai tombol **filter** (kampus, area kos, mode).
5. Akun B: buka barang → **Chat pemilik** → ketuk salah satu dari **3 template pesan**.
6. Akun A: titik merah muncul di tab **Chat** → buka → balas. Pesan muncul realtime di akun B.

## Melanjutkan ke sprint berikutnya

1. Buat `docs/sprint-3.md` (salin format `sprint-2.md`) dan tambahkan barisnya di tabel **Riwayat sprint**.
2. Perbarui label sprint di aplikasi: tombol `#scopeBtn` dan `#scopeBtn2` di `index.html`, serta isi modal di fungsi `scope()` di `js/app.js`.
3. Perubahan database: tambahkan file baru `supabase/migrations/NNN_nama.sql` (jangan ubah yang lama), lalu jalankan di SQL Editor.
4. Catat perubahan di `docs/changelog.md`.

## Biaya posting (QRIS)

1. Login sebagai admin → **Profil → Panel admin → Bayar**.
2. Upload gambar QRIS statis (dari aplikasi merchant/e-wallet/bank). Aplikasi membaca isinya otomatis.
3. Atur biaya per posting (default Rp2.000; isi 0 untuk gratis) → **Simpan pengaturan**.
4. Penjual akan melihat QRIS dengan nominal yang sudah terisi, lalu upload bukti bayar. Setujui atau tolak di tab **Bayar**.

## Wajib dilakukan di dashboard Supabase (tidak bisa lewat kode)

1. **Authentication → URL Configuration**: *Site URL* = `https://reuse-id.vercel.app`, lalu tambahkan `https://reuse-id.vercel.app/**` di *Redirect URLs*. Tanpa ini, link verifikasi & lupa password mengarah ke `localhost:3000`.
2. **Authentication → Emails → SMTP Settings**: pasang SMTP sendiri (mis. Resend/Brevo/Gmail). Server email bawaan Supabase **hanya mengirim ke anggota tim proyek** dan dibatasi beberapa email per jam, jadi pengguna biasa tidak akan menerima link verifikasi/lupa password.
3. Setelah SMTP jalan dan sudah dites: **Panel admin → Ringkasan → Wajib verifikasi email** dinyalakan.
4. **Authentication → Providers → Email**: nyalakan *Confirm email* dan (paket Pro) *Leaked password protection*.

## Catatan teknis

- **Keamanan** diatur oleh RLS + trigger di `supabase/migrations/` dan diuji oleh `supabase/tests/rls_test.sql` (217 skenario). Ringkas: hanya email `.ac.id`, kampus wajib sesuai domain email, verifikasi email dibuktikan lewat link (JWT `amr`), akun tangguhan tidak bisa menulis apa pun dan barangnya disembunyikan, blokir berlaku dua arah di server, foto chat & bukti komplain privat (link bertanda tangan), isi chat untuk bukti disalin oleh server, bayar otomatis hanya untuk QRIS demo.
- **Notifikasi push**: trigger database → `pg_net` → Edge Function `push` (header rahasia) → Web Push. Kunci VAPID dibuat otomatis dan disimpan di skema `private` yang tidak bisa dibaca aplikasi.
- **Foto** dikecilkan di browser (barang 800 px, chat/bukti 1280 px) sebelum diunggah.
- **Kampus, titik COD, dan area kos** hanya dari tabel `campuses` (diatur di Panel admin → Kampus).
