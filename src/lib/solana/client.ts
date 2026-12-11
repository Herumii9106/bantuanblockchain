/* eslint-disable @typescript-eslint/no-explicit-any */
// Klien program BantuanTrace. Semua pustaka Solana dimuat dinamis dan hanya di peramban,
// supaya build server (SSR) tidak ikut memuat @solana/web3.js dan Anchor.
import type { Idl } from "@coral-xyz/anchor";

import {
  AID_STATUS,
  generateLocalSalt,
  hashAnonymousCode,
  hashDocument,
  makeDataHash,
  type AidStatus,
  type StatusEvent,
} from "@/lib/bantuantrace";
import { PROGRAM_ID, RPC_URL } from "./config";
import { IDL } from "./idl";
import { getPhantom } from "./phantom";

export type ChainRecord = {
  pda: string;
  code: string | null; // kode manusiawi (BT-001) bila dikenali dari indeks kode
  penerima: string;
  penyalur: string;
  dataHash: string;
  status: AidStatus;
  createdAt: string;
  updatedAt: string;
};

export type ChainSnapshot = {
  configReady: boolean;
  isAdmin: boolean;
  isPenyalur: boolean;
  records: ChainRecord[];
};

export type ChainEvent = StatusEvent & { signature: string; actorAddress: string };

const SALT_STORAGE_KEY = "bantuantrace.chain.salts.v1";
const MAX_CODE_INDEX = 300;

type Loaded = Awaited<ReturnType<typeof loadSolana>>;
let loading: Promise<{ anchor: typeof import("@coral-xyz/anchor"); web3: typeof import("@solana/web3.js") }> | null = null;

export function loadSolana() {
  if (!loading) {
    loading = (async () => {
      if (!import.meta.env.SSR) {
        const { Buffer } = await import("buffer");
        const g = globalThis as any;
        if (!g.Buffer) g.Buffer = Buffer;
        const [anchor, web3] = await Promise.all([import("@coral-xyz/anchor"), import("@solana/web3.js")]);
        return { anchor, web3 };
      }
      throw new Error("Pustaka Solana hanya berjalan di peramban.");
    })().catch((error) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}

function hexToBytes(hex: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < hex.length; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16));
  return out;
}

function bytesToHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function codeBytes(code: string): Promise<number[]> {
  return hexToBytes(await hashAnonymousCode(code));
}

function makeWallet(web3: Loaded["web3"], address: string) {
  const phantom = () => {
    const provider = getPhantom();
    if (!provider) throw new Error("Phantom belum terpasang.");
    return provider;
  };
  return {
    publicKey: new web3.PublicKey(address),
    signTransaction: (tx: unknown) => phantom().signTransaction(tx),
    signAllTransactions: (txs: unknown[]) => phantom().signAllTransactions(txs),
  };
}

function readOnlyWallet(web3: Loaded["web3"]) {
  const refuse = () => Promise.reject(new Error("Mode baca saja."));
  return { publicKey: web3.PublicKey.default, signTransaction: refuse, signAllTransactions: refuse };
}

export async function getProgram(address?: string) {
  const { anchor, web3 } = await loadSolana();
  const connection = new web3.Connection(RPC_URL, "confirmed");
  const wallet = address ? makeWallet(web3, address) : readOnlyWallet(web3);
  const provider = new anchor.AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
  const program = new anchor.Program(IDL as unknown as Idl, provider);
  const programId = new web3.PublicKey(PROGRAM_ID);
  const enc = new TextEncoder();
  const find = (seeds: Uint8Array[]) => web3.PublicKey.findProgramAddressSync(seeds, programId)[0];
  return {
    anchor,
    web3,
    connection,
    program,
    programId,
    configPda: () => find([enc.encode("config")]),
    penyalurPda: (key: { toBytes(): Uint8Array }) => find([enc.encode("penyalur"), key.toBytes()]),
    bantuanPda: (kode: ArrayLike<number>) => find([enc.encode("bantuan"), Uint8Array.from(kode)]),
  };
}

type Ctx = Awaited<ReturnType<typeof getProgram>>;

async function buildCodeIndex(ctx: Ctx): Promise<Map<string, string>> {
  const index = new Map<string, string>();
  for (let i = 1; i <= MAX_CODE_INDEX; i += 1) {
    const code = `BT-${String(i).padStart(3, "0")}`;
    index.set(ctx.bantuanPda(await codeBytes(code)).toBase58(), code);
  }
  return index;
}

function parseRecord(pda: string, account: any, index: Map<string, string>): ChainRecord {
  return {
    pda,
    code: index.get(pda) ?? null,
    penerima: account.penerima.toBase58(),
    penyalur: account.penyalur.toBase58(),
    dataHash: bytesToHex(account.dataHash),
    status: account.status as AidStatus,
    createdAt: new Date(account.dibuat.toNumber() * 1000).toISOString(),
    updatedAt: new Date(account.diperbarui.toNumber() * 1000).toISOString(),
  };
}

export async function fetchSnapshot(address: string | null): Promise<ChainSnapshot> {
  const ctx = await getProgram();
  const accounts = ctx.program.account as any;
  const [config, all, index] = await Promise.all([
    accounts.config.fetchNullable(ctx.configPda()),
    accounts.bantuan.all(),
    buildCodeIndex(ctx),
  ]);
  const records = (all as any[])
    .map((item) => parseRecord(item.publicKey.toBase58(), item.account, index))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  let isPenyalur = false;
  if (address) {
    const info = await ctx.connection.getAccountInfo(ctx.penyalurPda(new ctx.web3.PublicKey(address)));
    isPenyalur = info !== null;
  }
  return {
    configReady: config !== null,
    isAdmin: Boolean(address && config && config.admin.toBase58() === address),
    isPenyalur,
    records,
  };
}

export async function fetchRecordByCode(code: string): Promise<ChainRecord | null> {
  const ctx = await getProgram();
  const pda = ctx.bantuanPda(await codeBytes(code));
  const account = await (ctx.program.account as any).bantuan.fetchNullable(pda);
  if (!account) return null;
  return parseRecord(pda.toBase58(), account, new Map([[pda.toBase58(), code]]));
}

// Riwayat status dibaca dari event StatusBerubah pada transaksi yang menyentuh akun catatan.
export async function fetchTimeline(code: string): Promise<ChainEvent[]> {
  const ctx = await getProgram();
  const pda = ctx.bantuanPda(await codeBytes(code));
  const signatures = await ctx.connection.getSignaturesForAddress(pda, { limit: 25 }, "confirmed");
  const parser = new ctx.anchor.EventParser(ctx.programId, ctx.program.coder);
  const events: ChainEvent[] = [];

  for (const entry of signatures) {
    if (entry.err) continue;
    const tx = await ctx.connection.getTransaction(entry.signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    const logs = tx?.meta?.logMessages ?? [];
    for (const event of parser.parseLogs(logs)) {
      if (event.name.toLowerCase() !== "statusberubah") continue;
      const data = event.data as any;
      const actorAddress = data.pelaku.toBase58();
      events.push({
        status: Number(data.status) as AidStatus,
        actor: `${actorAddress.slice(0, 5)}…${actorAddress.slice(-5)}`,
        actorAddress,
        at: new Date(Number(data.waktu.toString()) * 1000).toISOString(),
        signature: entry.signature,
      });
    }
  }
  return events.sort((a, b) => a.at.localeCompare(b.at));
}

// ---------- Transaksi (ditandatangani Phantom) ----------

export async function txInitConfig(address: string): Promise<string> {
  const ctx = await getProgram(address);
  return ctx.program.methods
    .initConfig()
    .accountsPartial({
      config: ctx.configPda(),
      admin: new ctx.web3.PublicKey(address),
      systemProgram: ctx.web3.SystemProgram.programId,
    })
    .rpc({ commitment: "confirmed" });
}

export async function txTambahPenyalur(address: string, penyalur: string): Promise<string> {
  const ctx = await getProgram(address);
  const target = new ctx.web3.PublicKey(penyalur);
  return ctx.program.methods
    .tambahPenyalur(target)
    .accountsPartial({
      config: ctx.configPda(),
      penyalurAkun: ctx.penyalurPda(target),
      admin: new ctx.web3.PublicKey(address),
      systemProgram: ctx.web3.SystemProgram.programId,
    })
    .rpc({ commitment: "confirmed" });
}

export async function txHapusPenyalur(address: string, penyalur: string): Promise<string> {
  const ctx = await getProgram(address);
  const target = new ctx.web3.PublicKey(penyalur);
  return ctx.program.methods
    .hapusPenyalur(target)
    .accountsPartial({
      config: ctx.configPda(),
      penyalurAkun: ctx.penyalurPda(target),
      admin: new ctx.web3.PublicKey(address),
    })
    .rpc({ commitment: "confirmed" });
}

export type CreatedRecord = { code: string; salt: string; signature: string };

export async function txAjukan(
  address: string,
  receiver: string,
  document: File,
  existing: ChainRecord[],
): Promise<CreatedRecord> {
  const ctx = await getProgram(address);
  const largest = existing.reduce((max, record) => {
    const n = Number((record.code ?? "").replace(/^BT-/, ""));
    return Number.isFinite(n) ? Math.max(max, n) : max;
  }, 0);
  const code = `BT-${String(largest + 1).padStart(3, "0")}`;
  const salt = generateLocalSalt();
  const documentHash = await hashDocument(document);
  const dataHash = await makeDataHash({ code, receiver, funder: address }, documentHash, salt);
  const kode = await codeBytes(code);
  const signer = new ctx.web3.PublicKey(address);

  const signature = await ctx.program.methods
    .ajukan(kode, hexToBytes(dataHash), new ctx.web3.PublicKey(receiver))
    .accountsPartial({
      bantuan: ctx.bantuanPda(kode),
      penyalurAkun: ctx.penyalurPda(signer),
      penyalur: signer,
      systemProgram: ctx.web3.SystemProgram.programId,
    })
    .rpc({ commitment: "confirmed" });

  saveSalt(code, salt);
  return { code, salt, signature };
}

export type StatusAction = "setujui" | "cairkan" | "batalkan";

export async function txUbahStatus(address: string, code: string, action: StatusAction): Promise<string> {
  const ctx = await getProgram(address);
  const kode = await codeBytes(code);
  const signer = new ctx.web3.PublicKey(address);
  return (ctx.program.methods as any)
    [action](kode)
    .accountsPartial({
      bantuan: ctx.bantuanPda(kode),
      penyalurAkun: ctx.penyalurPda(signer),
      penyalur: signer,
    })
    .rpc({ commitment: "confirmed" });
}

export async function txKonfirmasiTerima(address: string, code: string): Promise<string> {
  const ctx = await getProgram(address);
  const kode = await codeBytes(code);
  return ctx.program.methods
    .konfirmasiTerima(kode)
    .accountsPartial({
      bantuan: ctx.bantuanPda(kode),
      penerima: new ctx.web3.PublicKey(address),
    })
    .rpc({ commitment: "confirmed" });
}

// ---------- Salt lokal (tidak pernah dikirim ke blockchain) ----------

export function saveSalt(code: string, salt: string): void {
  try {
    const current = JSON.parse(window.localStorage.getItem(SALT_STORAGE_KEY) ?? "{}") as Record<string, string>;
    current[code] = salt;
    window.localStorage.setItem(SALT_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Salt tetap ditampilkan di layar; pengguna diminta menyimpannya sendiri.
  }
}

export function readSalt(code: string): string {
  try {
    const current = JSON.parse(window.localStorage.getItem(SALT_STORAGE_KEY) ?? "{}") as Record<string, string>;
    return current[code] ?? "";
  } catch {
    return "";
  }
}

// ---------- Pesan kesalahan yang mudah dipahami ----------

export function friendlyError(error: unknown): string {
  const anyError = error as any;
  const text = String(anyError?.message ?? error ?? "");
  const code = anyError?.error?.errorCode?.code ?? "";
  if (anyError?.code === 4001 || /user rejected|rejected the request|declined/i.test(text)) {
    return "Transaksi ditolak di Phantom.";
  }
  if (code === "StatusTidakSesuai") return "Status catatan tidak sesuai untuk langkah ini.";
  if (code === "BukanPenerima") return "Wallet ini bukan penerima pada catatan tersebut.";
  if (code === "BukanPenyalurCatatan") return "Wallet ini bukan penyalur yang membuat catatan tersebut.";
  if (/AccountNotInitialized|3012/i.test(text) || code === "AccountNotInitialized") {
    return "Akun belum ada. Pastikan wallet sudah terdaftar sebagai penyalur dan konfigurasi sudah diinisialisasi.";
  }
  if (/ConstraintHasOne|has one/i.test(text) || code === "ConstraintHasOne") return "Hanya Admin yang boleh melakukan ini.";
  if (/already in use|0x0$/i.test(text)) return "Akun ini sudah dibuat sebelumnya.";
  if (/insufficient|no record of a prior credit|0x1$/i.test(text)) {
    return "Saldo SOL Devnet tidak cukup. Minta SOL di faucet.solana.com.";
  }
  if (/Phantom belum terpasang/.test(text)) return "Phantom belum terpasang di peramban ini.";
  return text.length > 220 ? `${text.slice(0, 220)}…` : text || "Terjadi kesalahan tak terduga.";
}

export { AID_STATUS };
