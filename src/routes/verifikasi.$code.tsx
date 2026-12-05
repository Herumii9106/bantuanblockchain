import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FileSearch, Fingerprint } from "lucide-react";

import { StatusBadge, StatusTimeline } from "@/components/bantuan-trace/StatusTimeline";
import { VerificationSearch } from "@/components/bantuan-trace/VerificationSearch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemoRecords } from "@/hooks/use-demo-records";
import {
  abbreviateAddress,
  formatDateTime,
  hashDocument,
  makeDataHash,
  normalizeRecordCode,
  type DemoRecord,
} from "@/lib/bantuantrace";

export const Route = createFileRoute("/verifikasi/$code")({
  head: () => ({
    meta: [
      { title: "Verifikasi catatan — BantuanTrace" },
      { name: "description", content: "Periksa status dan integritas hash catatan demo BantuanTrace." },
      { property: "og:title", content: "Verifikasi catatan — BantuanTrace" },
      { property: "og:description", content: "Periksa status dan integritas hash catatan demo BantuanTrace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: VerificationPage,
});

function VerificationPage() {
  const { code: rawCode } = Route.useParams();
  const navigate = useNavigate();
  const { records, hydrated } = useDemoRecords();
  const [searchValue, setSearchValue] = useState("");
  const [searchError, setSearchError] = useState("");
  const recordCode = normalizeRecordCode(rawCode);
  const record = recordCode ? records.find((item) => item.code === recordCode) : undefined;

  function searchRecord() {
    const code = normalizeRecordCode(searchValue);
    if (!code) {
      setSearchError("Gunakan format kode seperti BT-001.");
      return;
    }
    setSearchError("");
    void navigate({ to: "/verifikasi/$code", params: { code } });
  }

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
          <p className="eyebrow">BantuanTrace · verifikasi lokal</p>
          <h1 className="mt-3 text-3xl font-semibold">Periksa catatan bantuan</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Halaman ini membaca catatan demo dari peramban tempat catatan dibuat. Belum ada data yang dibaca dari blockchain.
          </p>

          {!hydrated ? (
            <div className="empty-state mt-8" role="status">Memuat catatan lokal…</div>
          ) : !record ? (
            <div className="empty-state mt-8">
              <p className="font-semibold text-foreground">Catatan tidak ditemukan di peramban ini</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Periksa kodenya atau buka tautan dari peramban tempat catatan demo dibuat.
              </p>
              <Link to="/" className="mt-4 inline-flex text-sm font-medium text-primary hover:underline">Kembali ke BantuanTrace</Link>
            </div>
          ) : (
            <VerifiedLocalRecord record={record} />
          )}
        </div>

        <aside className="grid content-start gap-5">
          <section className="tool-panel" aria-labelledby="search-title">
            <div className="panel-kicker"><span className="signal-dot" /> Pencarian kode</div>
            <h2 id="search-title" className="mt-4 text-lg font-semibold">Cari catatan lain</h2>
            <div className="mt-4">
              <VerificationSearch
                value={searchValue}
                onChange={setSearchValue}
                onSearch={searchRecord}
                error={searchError}
                compact
              />
            </div>
          </section>
          {record ? <IntegrityCheck record={record} /> : null}
          <p className="field-help">Prototipe akademik di Solana Devnet, data dummy, bukan sistem resmi.</p>
        </aside>
      </main>
    </div>
  );
}

function VerifiedLocalRecord({ record }: { record: DemoRecord }) {
  return (
    <section className="surface-panel mt-8 grid gap-6 p-5 sm:p-6" aria-labelledby="record-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-muted-foreground">{record.code}</p>
          <h2 id="record-title" className="mt-2 text-xl font-semibold">Status catatan</h2>
        </div>
        <StatusBadge status={record.status} />
      </div>

      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Wallet penerima</dt>
          <dd className="mt-1 break-all font-mono text-sm">{abbreviateAddress(record.receiver)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Wallet penyalur</dt>
          <dd className="mt-1 break-all font-mono text-sm">{abbreviateAddress(record.funder)}</dd>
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
        <span className="text-xs text-muted-foreground">Hash data</span>
        <code className="hash-value">{record.dataHash}</code>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold">Riwayat status lokal</h3>
        <StatusTimeline events={record.events} />
      </div>
    </section>
  );
}

function IntegrityCheck({ record }: { record: DemoRecord }) {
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
      setError("Pilih berkas dummy dan masukkan salt lokal.");
      return;
    }

    setBusy(true);
    try {
      const documentHash = await hashDocument(document);
      const calculatedHash = await makeDataHash(
        { code: record.code, receiver: record.receiver, funder: record.funder },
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
      <div className="panel-kicker"><FileSearch aria-hidden="true" className="size-4" /> Uji berkas lokal</div>
      <h2 id="integrity-title" className="mt-4 text-lg font-semibold">Cek integritas dokumen</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Bandingkan hash berkas dan salt dengan catatan demo.</p>
      <form className="mt-5 grid gap-4" onSubmit={verifyIntegrity}>
        <div className="form-field">
          <label className="field-label" htmlFor="verify-document">Berkas uji</label>
          <Input id="verify-document" type="file" onChange={(event) => setDocument(event.currentTarget.files?.[0] ?? null)} className="file-input" />
        </div>
        <div className="form-field">
          <label className="field-label" htmlFor="verify-salt">Salt lokal</label>
          <Input id="verify-salt" value={salt} onChange={(event) => setSalt(event.target.value)} autoComplete="off" className="font-mono text-xs" />
        </div>
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        <Button type="submit" variant="secondary" disabled={busy}>
          <Fingerprint aria-hidden="true" /> {busy ? "Memeriksa…" : "Periksa integritas"}
        </Button>
      </form>
      {result === "match" ? <p className="success-message mt-4" role="status">SESUAI · hash berkas dan data cocok.</p> : null}
      {result === "mismatch" ? <p className="error-message mt-4" role="status">TIDAK SESUAI · hash tidak cocok dengan catatan.</p> : null}
    </section>
  );
}