// Jalankan: npm run server  (membaca GROQ_API_KEY dari server/.env)
import Groq from "groq-sdk";
import { fileURLToPath } from "node:url";
import { buatApp } from "./app.mjs";
import { bukaDb } from "./db.mjs";
import { buatStorage } from "./storage.mjs";

const groq = new Groq(); // membaca process.env.GROQ_API_KEY; gagal jelas kalau kosong
const db = bukaDb(fileURLToPath(new URL("./data/bantuantrace.db", import.meta.url)));
const storage = buatStorage({
  url: process.env.SUPABASE_URL,
  key: process.env.SUPABASE_SERVICE_KEY,
  bucket: process.env.SUPABASE_BUCKET || "berkas-bantuan",
});
console.log(storage ? `Penyimpanan berkas: Supabase aktif (bucket ${storage.bucket})` : "Penyimpanan berkas: belum diatur (isi SUPABASE_URL dan SUPABASE_SERVICE_KEY di server/.env)");
const app = buatApp({ groq, db, storage });

const server = app.listen(3001, "127.0.0.1", () => {
  console.log("Server AI jalan di http://127.0.0.1:3001");
});
server.on("error", (error) => {
  console.error(`Server gagal jalan: ${error.message}`);
  process.exit(1);
});
