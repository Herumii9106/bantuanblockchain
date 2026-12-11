// Pembacaan blockchain SAJA (tanpa wallet, tanpa private key). Dipakai tool agent.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const anchor = require("@coral-xyz/anchor");
const web3 = require("@solana/web3.js");

const here = dirname(fileURLToPath(import.meta.url));
export const POLA_KODE = /^BT-\d{3,}$/;
export const LABEL_STATUS = { 1: "Diajukan", 2: "Disetujui", 3: "Dicairkan", 4: "Diterima", 5: "Dibatalkan" };

const idl = JSON.parse(readFileSync(join(here, "idl", "bantuan_trace.json"), "utf8"));
const programId = new web3.PublicKey(idl.address);

export function pdaBantuan(kode) {
  const kodeBytes = createHash("sha256").update(kode).digest();
  return web3.PublicKey.findProgramAddressSync([Buffer.from("bantuan"), kodeBytes], programId)[0];
}

export function pdaPenyalur(alamat) {
  return web3.PublicKey.findProgramAddressSync([Buffer.from("penyalur"), alamat.toBuffer()], programId)[0];
}

const singkat = (alamat) => `${alamat.slice(0, 5)}…${alamat.slice(-5)}`;
const waktuWib = (detik) =>
  new Date(detik * 1000).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) + " WIB";

export async function bacaCatatanOnchain(kode, { rpcUrl = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com" } = {}) {
  if (!POLA_KODE.test(kode)) return { error: "kode harus berformat BT-001." };

  const connection = new web3.Connection(rpcUrl, "confirmed");
  const tolak = () => Promise.reject(new Error("Backend hanya membaca."));
  const wallet = { publicKey: web3.PublicKey.default, signTransaction: tolak, signAllTransactions: tolak };
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(idl, provider);

  const pda = pdaBantuan(kode);
  const akun = await program.account.bantuan.fetchNullable(pda);
  if (!akun) return { tercatat: false };

  const penyalur = akun.penyalur;
  const terdaftar = (await connection.getAccountInfo(pdaPenyalur(penyalur))) !== null;
  return {
    tercatat: true,
    status: LABEL_STATUS[akun.status] ?? "Tidak dikenal",
    penyalur: singkat(penyalur.toBase58()),
    penyalur_resmi: terdaftar, // dari akun terdaftar di program, bukan dari tebakan AI
    penerima: singkat(akun.penerima.toBase58()),
    dibuat: waktuWib(akun.dibuat.toNumber()),
    diperbarui: waktuWib(akun.diperbarui.toNumber()),
    explorer: `https://explorer.solana.com/address/${pda.toBase58()}?cluster=devnet`,
  };
}

// Ringkasan angka seluruh catatan (tanpa alamat wallet, hanya hitungan).
export async function ringkasanOnchain({ rpcUrl = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com" } = {}) {
  const connection = new web3.Connection(rpcUrl, "confirmed");
  const tolak = () => Promise.reject(new Error("Backend hanya membaca."));
  const wallet = { publicKey: web3.PublicKey.default, signTransaction: tolak, signAllTransactions: tolak };
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(idl, provider);

  const semua = await program.account.bantuan.all();
  const per_status = {};
  for (const label of Object.values(LABEL_STATUS)) per_status[label] = 0;
  for (const { account } of semua) {
    const label = LABEL_STATUS[account.status] ?? "Tidak dikenal";
    per_status[label] = (per_status[label] ?? 0) + 1;
  }
  // Peta PDA ke kode BT-001..BT-300 (kode asli di-hash, jadi dicocokkan dengan menghitung ulang).
  const peta = new Map();
  for (let i = 1; i <= 300; i += 1) peta.set(pdaBantuan(`BT-${String(i).padStart(3, "0")}`).toBase58(), `BT-${String(i).padStart(3, "0")}`);
  const daftar = semua
    .map(({ publicKey, account }) => ({
      kode: peta.get(publicKey.toBase58()) ?? "(kode di luar BT-001..BT-300)",
      status: LABEL_STATUS[account.status] ?? "Tidak dikenal",
      diperbarui: waktuWib(account.diperbarui.toNumber()),
    }))
    .sort((a, b) => a.kode.localeCompare(b.kode))
    .slice(0, 50);
  return {
    total_catatan: semua.length,
    daftar,
    per_status,
    sudah_dicairkan_atau_diterima: (per_status.Dicairkan ?? 0) + (per_status.Diterima ?? 0),
    catatan: "Hitungan dari seluruh catatan di program Devnet saat ini (data dummy).",
  };
}

// Alamat penyalur (lengkap) untuk satu kode, atau null bila catatan belum ada. Dipakai untuk memeriksa hak unggah berkas.
export async function penyalurCatatan(kode, { rpcUrl = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com" } = {}) {
  if (!POLA_KODE.test(kode)) return null;
  const connection = new web3.Connection(rpcUrl, "confirmed");
  const tolak = () => Promise.reject(new Error("Backend hanya membaca."));
  const wallet = { publicKey: web3.PublicKey.default, signTransaction: tolak, signAllTransactions: tolak };
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(idl, provider);
  const akun = await program.account.bantuan.fetchNullable(pdaBantuan(kode));
  return akun ? akun.penyalur.toBase58() : null;
}
