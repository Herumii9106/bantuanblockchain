export const AID_STATUS = {
  DIAJUKAN: 1,
  DISETUJUI: 2,
  DICAIRKAN: 3,
  DITERIMA: 4,
  DIBATALKAN: 5,
} as const;

export type AidStatus = (typeof AID_STATUS)[keyof typeof AID_STATUS];

export const STATUS_LABELS: Record<AidStatus, string> = {
  1: "Diajukan",
  2: "Disetujui",
  3: "Dicairkan",
  4: "Diterima",
  5: "Dibatalkan",
};

export type PublicRecordData = {
  code: string;
  receiver: string;
  funder: string;
};

export type StatusEvent = {
  status: AidStatus;
  actor: string;
  at: string;
};

export type DemoRecord = PublicRecordData & {
  alias: string;
  codeHash: string;
  documentHash: string;
  salt: string;
  dataHash: string;
  status: AidStatus;
  createdAt: string;
  updatedAt: string;
  events: StatusEvent[];
};

export const DEMO_RECORDS_STORAGE_KEY = "bantuantrace.demo.records.v1";

const VALID_STATUSES = new Set<number>(Object.values(AID_STATUS));
const BASE58_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isSolanaAddress(value: string): boolean {
  return BASE58_PATTERN.test(value.trim());
}

export function normalizeRecordCode(value: string): string | null {
  const normalized = value.trim().toUpperCase();
  return /^BT-\d{3,}$/.test(normalized) ? normalized : null;
}

export function nextRecordCode(records: DemoRecord[]): string {
  const largest = records.reduce((current, record) => {
    const digits = Number(record.code.replace(/^BT-/, ""));
    return Number.isFinite(digits) ? Math.max(current, digits) : current;
  }, 0);
  return `BT-${String(largest + 1).padStart(3, "0")}`;
}

export async function sha256Text(value: string, subtle: SubtleCrypto = globalThis.crypto.subtle) {
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export async function sha256Bytes(value: ArrayBuffer, subtle: SubtleCrypto = globalThis.crypto.subtle) {
  const digest = await subtle.digest("SHA-256", value);
  return bytesToHex(new Uint8Array(digest));
}

export async function hashAnonymousCode(code: string, subtle: SubtleCrypto = globalThis.crypto.subtle) {
  return sha256Text(code, subtle);
}

export async function hashDocument(file: File, subtle: SubtleCrypto = globalThis.crypto.subtle) {
  return sha256Bytes(await file.arrayBuffer(), subtle);
}

export function generateLocalSalt(cryptoSource: Crypto = globalThis.crypto): string {
  const randomBytes = cryptoSource.getRandomValues(new Uint8Array(24));
  return bytesToHex(randomBytes);
}

export async function makeDataHash(
  data: PublicRecordData,
  documentHash: string,
  salt: string,
  subtle: SubtleCrypto = globalThis.crypto.subtle,
) {
  const publicData = JSON.stringify({
    kode: data.code,
    penerima: data.receiver,
    penyalur: data.funder,
  });
  return sha256Text(`${publicData}\n${documentHash}\n${salt}`, subtle);
}

export function readDemoRecords(): DemoRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(DEMO_RECORDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isDemoRecord) : [];
  } catch {
    return [];
  }
}

export function writeDemoRecords(records: DemoRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // The interface remains usable for the current visit if local storage is unavailable.
  }
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function abbreviateAddress(value: string): string {
  if (!isSolanaAddress(value)) return "Demo lokal";
  return `${value.slice(0, 5)}…${value.slice(-5)}`;
}

export function canChangeStatus(current: AidStatus, next: AidStatus): boolean {
  if (current === AID_STATUS.DIAJUKAN) {
    return next === AID_STATUS.DISETUJUI || next === AID_STATUS.DIBATALKAN;
  }
  if (current === AID_STATUS.DISETUJUI) {
    return next === AID_STATUS.DICAIRKAN || next === AID_STATUS.DIBATALKAN;
  }
  if (current === AID_STATUS.DICAIRKAN) {
    return next === AID_STATUS.DITERIMA || next === AID_STATUS.DIBATALKAN;
  }
  return false;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function isDemoRecord(value: unknown): value is DemoRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const events = record["events"];
  return (
    typeof record["code"] === "string" &&
    typeof record["receiver"] === "string" &&
    typeof record["funder"] === "string" &&
    typeof record["alias"] === "string" &&
    typeof record["codeHash"] === "string" &&
    typeof record["documentHash"] === "string" &&
    typeof record["salt"] === "string" &&
    typeof record["dataHash"] === "string" &&
    typeof record["createdAt"] === "string" &&
    typeof record["updatedAt"] === "string" &&
    typeof record["status"] === "number" &&
    VALID_STATUSES.has(record["status"]) &&
    Array.isArray(events) &&
    events.every(isStatusEvent)
  );
}

function isStatusEvent(value: unknown): value is StatusEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as Record<string, unknown>;
  return (
    typeof event["status"] === "number" &&
    VALID_STATUSES.has(event["status"]) &&
    typeof event["actor"] === "string" &&
    typeof event["at"] === "string"
  );
}