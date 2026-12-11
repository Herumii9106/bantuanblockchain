import test from "node:test";
import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { createRequire } from "node:module";
import { buatApp } from "../app.mjs";
import { bukaDb } from "../db.mjs";
import { buatStorage } from "../storage.mjs";
import { susunPesan } from "../tanda-wallet.mjs";

const { PublicKey } = createRequire(import.meta.url)("@solana/web3.js");

function dompet() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const mentah = publicKey.export({ format: "der", type: "spki" }).subarray(-32);
  return { alamat: new PublicKey(mentah).toBase58(), tandai: (pesan) => sign(null, Buffer.from(pesan), privateKey).toString("base64") };
}

function supabasePalsu() {
  const simpan = new Map();
  const log = [];
  const fetchFn = async (url, opt) => {
    log.push({ url, opt });
    if (url.includes("/object/sign/")) return { ok: true, status: 200, json: async () => ({ signedURL: "/object/sign/berkas-bantuan/x?token=abc" }) };
    const sudah = simpan.has(url);
    if (sudah) return { ok: false, status: 400, text: async () => '{"statusCode":"409","error":"Duplicate"}' };
    simpan.set(url, opt.body);
    return { ok: true, status: 200, text: async () => "" };
  };
  return { fetchFn, simpan, log };
}

async function jalan(app, metode, path, { body, headers = {} } = {}) {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method: metode, headers, body });
    return { status: res.status, data: await res.json() };
  } finally { server.close(); }
}

function siap() {
  const w = dompet();
  const sp = supabasePalsu();
  const storage = buatStorage({ url: "https://abc.supabase.co/", key: "sb_secret_rahasia", fetchFn: sp.fetchFn });
  const db = bukaDb(":memory:");
  const app = buatApp({ groq: {}, db, storage, penyalurDari: async (k) => (k === "BT-001" ? w.alamat : null) });
  return { w, sp, app, db };
}

const isi = Buffer.from("berkas dummy untuk uji");
const hash = createHash("sha256").update(isi).digest("hex");
const unggah = (w, { ts = Date.now(), kode = "BT-001", pesanKode = kode, wallet = w.alamat } = {}) => ({
  body: isi,
  headers: {
    "Content-Type": "application/octet-stream",
    "x-wallet": wallet, "x-ts": String(ts), "x-nama": encodeURIComponent("surat tugas.pdf"), "x-tipe": "application/pdf",
    "x-signature": w.tandai(susunPesan("unggah", pesanKode, hash, ts)),
  },
});

test("berkas: penyalur sah bisa unggah, kunci tidak bocor ke URL, metadata tercatat", async () => {
  const { w, sp, app } = siap();
  const r = await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w));
  assert.equal(r.status, 200);
  assert.equal(r.data.hash, hash);
  const panggilan = sp.log[0];
  assert.match(panggilan.url, /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/berkas-bantuan\/BT-001\//);
  assert.equal(panggilan.opt.headers.apikey, "sb_secret_rahasia");
  assert.equal(panggilan.opt.headers.Authorization, undefined);
  const daftar = await jalan(app, "GET", "/api/berkas/BT-001");
  assert.equal(daftar.data[0].nama, "surat tugas.pdf");
  assert.equal(JSON.stringify(daftar.data).includes("sb_secret"), false);
});

test("berkas: unggah ditolak bila tanda tangan salah, kedaluwarsa, bukan penyalur, atau catatan belum ada", async () => {
  const { w, app } = siap();
  const lain = dompet();
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w, { pesanKode: "BT-002" }))).status, 401);
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w, { ts: Date.now() - 10 * 60 * 1000 }))).status, 400);
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-001", unggah(lain))).status, 403);
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-009", unggah(w, { kode: "BT-009" }))).status, 404);
  assert.equal((await jalan(app, "PUT", "/api/berkas/xx", unggah(w))).status, 400);
});

test("berkas: unggah ganda tidak error; tautan unduh hanya untuk penyalur", async () => {
  const { w, app } = siap();
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w))).status, 200);
  assert.equal((await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w))).status, 200);
  const ts = Date.now();
  const minta = (dompetPeminta) => jalan(app, "POST", "/api/berkas/BT-001/tautan", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hash, wallet: dompetPeminta.alamat, ts, tanda: dompetPeminta.tandai(susunPesan("unduh", "BT-001", hash, ts)) }),
  });
  const ok = await minta(w);
  assert.equal(ok.status, 200);
  assert.match(ok.data.url, /^https:\/\/abc\.supabase\.co\/storage\/v1\/object\/sign\//);
  assert.equal((await minta(dompet())).status, 403);
});

test("berkas: tanpa konfigurasi Supabase dijawab 503 yang jelas", async () => {
  const w = dompet();
  const app = buatApp({ groq: {}, storage: null, penyalurDari: async () => w.alamat });
  const r = await jalan(app, "PUT", "/api/berkas/BT-001", unggah(w));
  assert.equal(r.status, 503);
  assert.match(r.data.error, /SUPABASE_URL/);
});

test("berkas berukuran >5 MB ditolak", async () => {
  const { w, app } = siap();
  const besar = Buffer.alloc(5 * 1024 * 1024 + 10, 1);
  const r = await jalan(app, "PUT", "/api/berkas/BT-001", { body: besar, headers: { "Content-Type": "application/octet-stream", "x-wallet": w.alamat } });
  assert.equal(r.status, 413);
});

test("storage: kunci lama (JWT) juga dikirim sebagai Bearer", async () => {
  const sp = supabasePalsu();
  const st = buatStorage({ url: "https://a.supabase.co", key: "eyJabc", fetchFn: sp.fetchFn });
  await st.simpan("BT-001/x", Buffer.from("a"));
  assert.equal(sp.log[0].opt.headers.Authorization, "Bearer eyJabc");
  assert.equal(buatStorage({ url: "", key: "" }), null);
});
