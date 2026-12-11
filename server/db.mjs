// Database SQLite lokal (satu file) untuk riwayat percakapan AI. Butuh Node 22.13+ (node:sqlite bawaan).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";

export const POLA_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function bukaDb(path = ":memory:") {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS percakapan (
      id TEXT PRIMARY KEY,
      judul TEXT NOT NULL,
      dibuat INTEGER NOT NULL,
      diperbarui INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pesan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      percakapan_id TEXT NOT NULL REFERENCES percakapan(id) ON DELETE CASCADE,
      peran TEXT NOT NULL CHECK (peran IN ('user', 'ai')),
      teks TEXT NOT NULL,
      jejak TEXT,
      galat INTEGER NOT NULL DEFAULT 0,
      dibuat INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_pesan_percakapan ON pesan (percakapan_id, id);
    CREATE TABLE IF NOT EXISTS berkas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kode TEXT NOT NULL,
      hash TEXT NOT NULL,
      nama TEXT NOT NULL,
      ukuran INTEGER NOT NULL,
      tipe TEXT NOT NULL,
      penyalur TEXT NOT NULL,
      dibuat INTEGER NOT NULL,
      UNIQUE (kode, hash)
    );
  `);

  const q = {
    buat: db.prepare("INSERT INTO percakapan (id, judul, dibuat, diperbarui) VALUES (?, ?, ?, ?)"),
    daftar: db.prepare("SELECT id, judul, diperbarui FROM percakapan ORDER BY diperbarui DESC, rowid DESC LIMIT 100"),
    satu: db.prepare("SELECT id, judul, dibuat, diperbarui FROM percakapan WHERE id = ?"),
    pesan: db.prepare("SELECT id, peran, teks, jejak, galat, dibuat FROM pesan WHERE percakapan_id = ? ORDER BY id ASC"),
    tambah: db.prepare("INSERT INTO pesan (percakapan_id, peran, teks, jejak, galat, dibuat) VALUES (?, ?, ?, ?, ?, ?)"),
    sentuh: db.prepare("UPDATE percakapan SET diperbarui = ? WHERE id = ?"),
    terakhir: db.prepare("SELECT peran, teks FROM (SELECT id, peran, teks FROM pesan WHERE percakapan_id = ? AND galat = 0 ORDER BY id DESC LIMIT ?) ORDER BY id ASC"),
    hapus: db.prepare("DELETE FROM percakapan WHERE id = ?"),
    berkasTambah: db.prepare("INSERT OR IGNORE INTO berkas (kode, hash, nama, ukuran, tipe, penyalur, dibuat) VALUES (?, ?, ?, ?, ?, ?, ?)"),
    berkasDaftar: db.prepare("SELECT kode, hash, nama, ukuran, tipe, dibuat FROM berkas WHERE kode = ? ORDER BY id ASC"),
    berkasAda: db.prepare("SELECT 1 AS ada FROM berkas WHERE kode = ? AND hash = ?"),
  };
  const kini = () => Date.now();

  return {
    buat(judul = "Percakapan baru") {
      const id = randomUUID();
      const t = kini();
      q.buat.run(id, String(judul).slice(0, 60) || "Percakapan baru", t, t);
      return { id, judul: String(judul).slice(0, 60) || "Percakapan baru", diperbarui: t };
    },
    daftar: () => q.daftar.all().map((r) => ({ ...r })),
    ada: (id) => q.satu.get(id) !== undefined,
    ambil(id) {
      const p = q.satu.get(id);
      if (!p) return null;
      const pesan = q.pesan.all(id).map((m) => ({
        id: Number(m.id),
        dari: m.peran,
        teks: m.teks,
        jejak: m.jejak ? JSON.parse(m.jejak) : undefined,
        galat: m.galat === 1,
      }));
      return { percakapan: { ...p }, pesan };
    },
    tambahPesan(id, peran, teks, { jejak, galat = false } = {}) {
      const t = kini();
      q.tambah.run(id, peran, teks, jejak && jejak.length ? JSON.stringify(jejak) : null, galat ? 1 : 0, t);
      q.sentuh.run(t, id);
    },
    riwayatTerakhir: (id, n = 6) => q.terakhir.all(id, n).map((r) => ({ ...r })),
    hapus: (id) => q.hapus.run(id).changes > 0,
    simpanBerkas: (b) => q.berkasTambah.run(b.kode, b.hash, b.nama, b.ukuran, b.tipe, b.penyalur, kini()),
    daftarBerkas: (kode) => q.berkasDaftar.all(kode).map((r) => ({ ...r })),
    adaBerkas: (kode, hash) => q.berkasAda.get(kode, hash) !== undefined,
    tutup: () => db.close(),
  };
}
