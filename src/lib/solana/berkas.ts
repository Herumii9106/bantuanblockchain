// Berkas dummy: hash tetap dihitung di peramban; salinan berkas (opsional) dikirim ke server lokal
// yang menyimpannya privat di Supabase. Hak akses dibuktikan dengan tanda tangan pesan lewat Phantom.
import { getPhantom } from "./phantom";

export type BerkasTercatat = { kode: string; hash: string; nama: string; ukuran: number; tipe: string; dibuat: number };
export type HasilUnggah = { ok: true } | { ok: false; pesan: string };

const AKSI_UNGGAH = "unggah";
const AKSI_UNDUH = "unduh";

async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function keBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

async function tandatangani(aksi: string, kode: string, hash: string, ts: number): Promise<string> {
  const phantom = getPhantom();
  if (!phantom?.signMessage) throw new Error("Phantom tidak mendukung tanda tangan pesan.");
  const pesan = `BantuanTrace|${aksi}|${kode}|${hash}|${ts}`;
  const hasil = await phantom.signMessage(new TextEncoder().encode(pesan), "utf8");
  return keBase64(hasil.signature as Uint8Array);
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

function pesanGalat(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (/reject|denied|cancel/i.test(m)) return "Tanda tangan dibatalkan di Phantom, jadi salinan berkas tidak dikirim.";
  if (!m || m === "Failed to fetch") return "Server AI/berkas belum jalan (npm run server).";
  return m;
}

export async function unggahBerkas(address: string, kode: string, file: File): Promise<HasilUnggah> {
  try {
    const data = await file.arrayBuffer();
    const hash = await sha256Hex(data);
    // Catatan baru saja dikonfirmasi; beri RPC waktu bila server belum melihatnya.
    for (let percobaan = 0; percobaan < 4; percobaan += 1) {
      const ts = Date.now();
      const tanda = await tandatangani(AKSI_UNGGAH, kode, hash, ts);
      const res = await fetch(`/api/berkas/${kode}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/octet-stream",
          "x-wallet": address,
          "x-ts": String(ts),
          "x-signature": tanda,
          "x-nama": encodeURIComponent(file.name),
          "x-tipe": file.type || "application/octet-stream",
        },
        body: data,
      });
      if (res.ok) return { ok: true };
      const body = await res.json().catch(() => ({}));
      if (res.status === 404 && percobaan < 3) {
        await tunggu(2500);
        continue;
      }
      return { ok: false, pesan: body?.error ?? `Server menolak (${res.status}).` };
    }
    return { ok: false, pesan: "Catatan belum terbaca server." };
  } catch (e) {
    return { ok: false, pesan: pesanGalat(e) };
  }
}

export async function daftarBerkas(kode: string): Promise<BerkasTercatat[]> {
  try {
    const res = await fetch(`/api/berkas/${kode}`);
    return res.ok ? ((await res.json()) as BerkasTercatat[]) : [];
  } catch {
    return [];
  }
}

export async function bukaBerkas(address: string, kode: string, hash: string): Promise<HasilUnggah> {
  try {
    const ts = Date.now();
    const tanda = await tandatangani(AKSI_UNDUH, kode, hash, ts);
    const res = await fetch(`/api/berkas/${kode}/tautan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hash, wallet: address, ts, tanda }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, pesan: body?.error ?? `Server menolak (${res.status}).` };
    window.open(body.url as string, "_blank", "noopener");
    return { ok: true };
  } catch (e) {
    return { ok: false, pesan: pesanGalat(e) };
  }
}
