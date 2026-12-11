// RAG sederhana: pencarian kata kunci pada catatan pengetahuan lokal (tanpa database vektor).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

const KATA_UMUM = new Set([
  "yang", "dan", "dari", "ini", "itu", "apa", "apakah", "gimana", "bagaimana", "dengan", "untuk",
  "atau", "nggak", "tidak", "kalau", "ada", "adalah", "saya", "aku", "kamu", "bisa",
  "bantuan", "pendidikan",
]);

let cache = null;
export function muatCatatan(path = join(here, "data", "pengetahuan-lokal.json")) {
  if (!cache || cache.path !== path) cache = { path, data: JSON.parse(readFileSync(path, "utf8")) };
  return cache.data;
}

function pecahKata(teks) {
  return String(teks)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((k) => k.length >= 3 && !KATA_UMUM.has(k));
}

// Dua kata cocok bila sama persis, atau salah satu diawali kata lain yang panjangnya minimal 4 huruf.
function cocok(a, b) {
  if (a === b) return true;
  if (b.length >= 4 && a.startsWith(b)) return true;
  if (a.length >= 4 && b.startsWith(a)) return true;
  return false;
}

export function cariCatatan(pertanyaan, maks = 3, catatan = muatCatatan()) {
  const kataTanya = [...new Set(pecahKata(pertanyaan))];
  const hasil = catatan.map((c) => {
    const kataCatatan = pecahKata([c.judul, (c.kata_kunci || []).join(" "), c.isi].join(" "));
    const skor = kataTanya.filter((k) => kataCatatan.some((w) => cocok(k, w))).length;
    return { ...c, skor };
  });
  return hasil
    .filter((c) => c.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, maks);
}

export function susunKonteks(daftar) {
  return daftar.map((c) => `[${c.id}] ${c.judul} (${c.jenis}; sumber: ${c.sumber})\n${c.isi}`).join("\n\n");
}
