import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FileSearch, Fingerprint } from "lucide-react";

import { StatusBadge, StatusTimeline } from "@/components/bantuan-trace/StatusTimeline";
import { VerificationSearch } from "@/components/bantuan-trace/VerificationSearch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  abbreviateAddress,
  formatDateTime,
  hashDocument,
  makeDataHash,
  normalizeRecordCode,
} from "@/lib/bantuantrace";
import { fetchRecordByCode, fetchTimeline, friendlyError, type ChainEvent, type ChainRecord } from "@/lib/solana/client";
import { explorerAddress, explorerTx } from "@/lib/solana/config";

export const Route = createFileRoute("/verifikasi/$code")({
  head: () => ({
    meta: [
      { title: "Verifikasi catatan — BantuanTrace" },
      { name: "description", content: "Periksa status dan integritas hash catatan bantuan di Solana Devnet." },
      { property: "og:title", content: "Verifikasi catatan — BantuanTrace" },
      { property: "og:description", content: "Periksa status dan integritas hash catatan bantuan di Solana Devnet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerificationPage,
});

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "missing" }
  | { kind: "ready"; record: ChainRecord; events: ChainEvent[] };

function VerificationPage() {
  const { code: rawCode } = Route.useParams();
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = useState("");
  const [searchError, setSearchError] = useState("");
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const recordCode = normalizeRecordCode(rawCode);

  useEffect(() => {
    let cancelled = false;
    if (!recordCode) {
      setState({ kind: "missing" });
      return;
    }
    setState({ kind: "loading" });
    (async () => {
      try {
        const record = await fetchRecordByCode(recordCode);
        if (cancelled) return;
        if (!record) {
          setState({ kind: "missing" });
          return;
        }
        setState({ kind: "ready", record, events: [] });
        const events = await fetchTimeline(recordCode).catch(() => [] as ChainEvent[]);
        if (!cancelled) setState({ kind: "ready", record, events });
      } catch (error) {
        if (!cancelled) setState({ kind: "error", message: friendlyError(error) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [recordCode]);

  function searchRecord() {
    const code = normalizeRecordCode(searchValue);
    if (!code) {
      setSearchError("Gunakan format kode seperti BT-001.");
      return;
    }
    setSearchError("");
    void navigate({ to: "/verifikasi/$code", params: { code } });
  }

  const record = state.kind === "ready" ? state.record : null;

  return (
    <div className="app-shell">
      <header className="site-header">
        <nav className="page-container flex min-h-16 items-center justify-between gap-3 py-3" aria-label="Navigasi verifikasi">
          <Link to="/" className="flex items-center gap-3 text-foreground no-underline">
            <span className="brand-mark"><Fingerprint aria-hidden="true" className="size-5" /></span>
            <span className="text-sm font-semibold">BantuanTrace</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft aria-hidden="true" className="size-4" /> Kembali
          </Link>
        </nav>
      </header>

      <main className="page-container grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <p className="eyebrow">BantuanTrace · verifikasi on-chain</p>
          <h1 className="mt-3 text-3xl font-semibold">Periksa catatan bantuan</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Data dibaca langsung dari program di Solana Devnet. Halaman ini tidak menampilkan nama atau data pribadi.
          </p>

          {state.kind === "loading" ? (
            <div className="empty-state mt-8" role="status">Membaca catatan dari Devnet…</div>
          ) : state.kind === "error" ? (
            <p className="error-message mt-8" role="alert">{state.message}</p>
          ) : state.kind === "missing" ? (
            <div className="empty-state mt-8">
              <p className="font-semibold text-foreground">Catatan tidak ditemukan</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Tidak ada catatan on-chain dengan kode {recordCode ?? rawCode}. Periksa kembali kodenya.
              </p>
              <Link to="/" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">Kembali ke BantuanTrace</Link>
            </div>
          ) : (
            <VerifiedRecord code={recordCode!} record={state.record} events={state.events} />
          )}
        </div>

        <aside className="grid content-start gap-5">
          <section className="tool-panel" aria-labelledby="search-title">
            <div className="panel-kicker"><span className="signal-dot" /> Pencarian kode</div>
            <h2 id="search-title" className="mt-4 text-lg font-semibold">Cari catatan lain</h2>
            <div className="mt-4">
              <VerificationSearch value={searchValue} onChange={setSearchValue} onSearch={searchRecord} error={searchError} compact />
            </div>
          </section>
          {record && recordCode ? <IntegrityCheck code={recordCode} record={record} /> : null}
          <p className="field-help">Prototipe akademik di Solana Devnet, data dummy, bukan sistem resmi.</p>
        </aside>
      </main>
    </div>
  );
}

function VerifiedRecord({ code, record, events }: { code: string; record: ChainRecord; events: ChainEvent[] }) {
  return (
    <section className="surface-panel mt-8 grid gap-6 p-5 sm:p-6" aria-labelledby="record-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-muted-foreground">{code}</p>
          <h2 id="record-title" className="mt-2 text-xl font-semibold">Status catatan</h2>
        </div>
        <StatusBadge status={record.status} />
      </div>

      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Wallet penerima</dt>
          <dd className="mt-1 break-all font-mono text-sm">{abbreviateAddress(record.penerima)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Wallet penyalur</dt>
          <dd className="mt-1 break-all font-mono text-sm">{abbreviateAddress(record.penyalur)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Dibuat</dt>
          <dd className="mt-1 text-sm">{formatDateTime(record.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Diperbarui</dt>
          <dd className="mt-1 text-sm">{formatDateTime(record.updatedAt)}</dd>
        </div>
      </dl>

      <div className="grid gap-2 border-t border-border pt-4">
        <span className="text-xs text-muted-foreground">Hash data (tercatat di blockchain)</span>
        <code className="hash-value">{record.dataHash}</code>
        <a className="text-xs text-primary hover:underline" href={explorerAddress(record.pda)} target="_blank" rel="noreferrer">
          Lihat akun catatan di Solana Explorer
        </a>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold">Riwayat status</h3>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Riwayat dari transaksi sedang dimuat atau belum tersedia.</p>
        ) : (
          <>
            <StatusTimeline events={events} />
            <ul className="mt-4 grid gap-1 text-xs">
              {events.map((event) => (
                <li key={`${event.signature}-${event.status}`}>
                  <a className="text-primary hover:underline" href={explorerTx(event.signature)} target="_blank" rel="noreferrer">
                    Transaksi {event.signature.slice(0, 8)}…
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function IntegrityCheck({ code, record }: { code: string; record: ChainRecord }) {
  const [document, setDocument] = useState<File | null>(null);
  const [salt, setSalt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<"match" | "mismatch" | null>(null);

  async function verifyIntegrity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!document || !salt.trim()) {
      setError("Pilih berkas uji dan masukkan salt.");
      return;
    }

    setBusy(true);
    try {
      const documentHash = await hashDocument(document);
      const calculatedHash = await makeDataHash(
        { code, receiver: record.penerima, funder: record.penyalur },
        documentHash,
        salt.trim(),
      );
      setResult(calculatedHash === record.dataHash ? "match" : "mismatch");
    } catch {
      setError("Hash tidak dapat dihitung. Coba berkas lain.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="tool-panel" aria-labelledby="integrity-title">
      <div className="panel-kicker"><FileSearch aria-hidden="true" className="size-4" /> Uji berkas</div>
      <h2 id="integrity-title" className="mt-4 text-lg font-semibold">Cek integritas dokumen</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Unggah ulang berkas dan masukkan salt. Hash dihitung di peramban lalu dibandingkan dengan yang tercatat di blockchain.
      </p>
      <form className="mt-5 grid gap-4" onSubmit={verifyIntegrity}>
        <div className="form-field">
          <label className="field-label" htmlFor="verify-document">Berkas uji</label>
          <Input id="verify-document" type="file" onChange={(event) => setDocument(event.currentTarget.files?.[0] ?? null)} className="file-input" />
        </div>
        <div className="form-field">
          <label className="field-label" htmlFor="verify-salt">Salt</label>
          <Input id="verify-salt" value={salt} onChange={(event) => setSalt(event.target.value)} autoComplete="off" className="font-mono text-xs" />
        </div>
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        <Button type="submit" variant="secondary" disabled={busy}>
          <Fingerprint aria-hidden="true" /> {busy ? "Memeriksa…" : "Periksa integritas"}
        </Button>
      </form>
      {result === "match" ? <p className="success-message mt-4" role="status">SESUAI · hash berkas dan data cocok dengan blockchain.</p> : null}
      {result === "mismatch" ? <p className="error-message mt-4" role="status">TIDAK SESUAI · hash tidak cocok dengan catatan.</p> : null}
    </section>
  );
}
