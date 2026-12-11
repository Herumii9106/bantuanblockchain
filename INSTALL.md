# Modul 5 — Asisten AI (Groq) untuk BantuanTrace

Jalankan semua di Ubuntu (WSL), di folder ~/bantuanblockchain.

## 1. Salin file
Ekstrak zip ini di dalam ~/bantuanblockchain (timpa: src/routes/index.tsx, vite.config.ts).
Isi: server/, src/components/bantuan-trace/AsistenAI.tsx, src/routes/index.tsx, vite.config.ts.

## 2. Pasang paket
    npm install express groq-sdk

## 3. Tambah script di package.json (bagian "scripts")
    "server": "node --env-file=server/.env server/index.mjs",
    "test:server": "node --test \"server/test/*.test.mjs\""

## 4. API key Groq
1. Buka console.groq.com, buat API key.
2. Salin server/.env.example menjadi server/.env, isi GROQ_API_KEY=...
3. JANGAN tempel key ke chat atau GitHub. Tambahkan ke .gitignore:
       server/.env
   Cek: `git status` tidak boleh menampilkan server/.env.

## 5. Jalankan (dua terminal)
    npm run server      # terminal 1, harus muncul: Server AI jalan di http://127.0.0.1:3001
    npm run dev         # terminal 2, buka http://localhost:8080

Tes tanpa key: `npm run test:server` (10 tes lulus memakai Groq palsu).

## Catatan
- Model: openai/gpt-oss-20b. Backend hanya membaca blockchain (tanpa wallet/private key).
- Yang dikirim ke Groq: teks pertanyaan, potongan catatan pengetahuan, dan hasil baca catatan (kode, status, alamat disingkat).
- Backend ini hanya lokal; Lovable/hosting statis tidak menjalankannya.
