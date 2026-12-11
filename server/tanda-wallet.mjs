// Verifikasi tanda tangan pesan dari wallet Solana (ed25519), tanpa pustaka tambahan.
import { createPublicKey, verify } from "node:crypto";
import { createRequire } from "node:module";

const { PublicKey } = createRequire(import.meta.url)("@solana/web3.js");
const SPKI_ED25519 = Buffer.from("302a300506032b6570032100", "hex");
export const BATAS_WAKTU_MS = 5 * 60 * 1000;

export function verifikasiTanda({ pesan, wallet, tanda }) {
  try {
    const kunci = createPublicKey({
      key: Buffer.concat([SPKI_ED25519, Buffer.from(new PublicKey(wallet).toBytes())]),
      format: "der",
      type: "spki",
    });
    return verify(null, Buffer.from(pesan, "utf8"), kunci, Buffer.from(String(tanda), "base64"));
  } catch {
    return false;
  }
}

export const susunPesan = (aksi, kode, hash, ts) => `BantuanTrace|${aksi}|${kode}|${hash}|${ts}`;
export const waktuSah = (ts, sekarang = Date.now()) => Number.isFinite(ts) && Math.abs(sekarang - ts) <= BATAS_WAKTU_MS;
