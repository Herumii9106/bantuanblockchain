# BantuanTrace

Transparansi penyaluran bantuan pendidikan berbasis blockchain Solana (Devnet). Proyek praktikum **Keamanan Data dan Blockchain**. Prototipe akademik dengan data dummy, bukan sistem resmi.

## Masalah

Catatan penyaluran bantuan pendidikan biasanya disimpan oleh penyalur sendiri, sehingga bisa diubah diam-diam, dokumen pendukung mudah diganti, dan penerima tidak punya bukti penerimaan yang bisa diperiksa publik.

## Solusi

BantuanTrace mencatat alur penyaluran di blockchain sehingga siapa pun dapat memeriksanya tanpa dompet.

- **Di blockchain (program Anchor):** kode anonim (hash), hash data, wallet penerima dan penyalur, status, dan waktu. Setiap perubahan status ditandatangani wallet pelakunya.
- **Di luar blockchain:** dokumen pendukung (salinan privat di Supabase Storage), riwayat chat AI dan metadata berkas (SQLite lokal), salt (browser penyalur).
- **Tidak pernah masuk blockchain:** dokumen, salt, nama atau data pribadi.

Status: `Diajukan → Disetujui → Dicairkan → Diterima` (atau `Dibatalkan`).

## Peran

| Peran | Butuh dompet | Tugas |
|---|---|---|
| Admin | Ya | Inisialisasi program, tambah dan hapus penyalur |
| Penyalur | Ya | Buat pengajuan + dokumen pendukung, setujui, cairkan, batalkan |
| Penerima | Ya | Konfirmasi terima, mendapat bukti QR |
| Publik | Tidak | Periksa kode catatan dan cek integritas dokumen |

## Teknologi

- Blockchain: Solana Devnet, program Anchor `bantuan_trace` (Program ID `HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk`)
- Web: React 19, TanStack Start, Vite, Phantom Wallet
- Server lokal: Node.js + Express (port 3001)
- AI: Groq (`openai/gpt-oss-20b`), agent dengan tiga alat (cek catatan on-chain, ringkasan penyaluran, pencarian catatan pengetahuan lokal), RAG pencarian kata kunci tanpa database vektor
- Database: SQLite (`node:sqlite`) untuk riwayat chat dan metadata berkas
- Penyimpanan berkas: Supabase Storage (bucket privat, tautan unduh sementara)

## Menjalankan secara lokal

Prasyarat: Node.js 22.13 atau lebih baru, Phantom (Testnet Mode, saldo SOL Devnet dari faucet.solana.com).

```sh
npm install
cp server/.env.example server/.env   # isi GROQ_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY
npm run server                       # terminal 1: server AI + berkas (127.0.0.1:3001)
npm run dev                          # terminal 2: aplikasi web (http://localhost:8080)
```

Tes backend (memakai Groq dan Supabase palsu, tanpa kunci):

```sh
npm run test:server
```

## Keamanan

- Kunci rahasia (Groq, Supabase) hanya di `server/.env` dan masuk `.gitignore`. Tidak ada private key atau seed phrase yang diminta aplikasi.
- Backend hanya membaca blockchain dan tidak punya wallet.
- AI dibatasi ke topik BantuanTrace, hanya memberi indikator (bukan vonis), dengan batas 500 karakter per pertanyaan dan maksimal 5 putaran alat. Kode catatan yang boleh dicek hanya yang disebut pengguna.
- Unggah dan unduh berkas hanya untuk penyalur catatan tersebut, dibuktikan dengan tanda tangan pesan Phantom (batas waktu 5 menit) dan dicocokkan dengan data on-chain.
- Pembatas laju 20 permintaan per menit, batas berkas 5 MB.

## Batasan

- Blockchain membuktikan catatan tidak berubah dan pelakunya jelas, bukan bahwa dana atau barang benar-benar sampai atau penerima layak.
- Salt hanya di browser penyalur (hilang kalau data browser dihapus).
- Belum ada login, tombol "belum menerima", atau status sengketa.
- Server AI dan berkas hanya berjalan lokal; QR berisi alamat `localhost` sampai aplikasi di-deploy.
- Devnet adalah jaringan uji dan datanya dapat direset.

## Struktur

```
anchor/            Program Anchor (lib.rs, Cargo.toml)
server/            Server Express: agent AI, RAG, SQLite, Supabase, tes
src/lib/solana/    Klien blockchain, Phantom, berkas
src/components/    Antarmuka (ruang kerja on-chain, asisten AI)
src/routes/        Halaman beranda dan verifikasi
```

Aplikasi awalnya dibangun dengan [Lovable](https://lovable.dev); integrasi on-chain, server AI, database, dan penyimpanan berkas dikembangkan dengan bantuan Claude.
