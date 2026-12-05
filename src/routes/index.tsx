import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, BadgeCheck, FileCheck2, Fingerprint, Wallet } from "lucide-react";

import { LocalRecordCard } from "@/components/bantuan-trace/LocalRecordCard";
import { VerificationSearch } from "@/components/bantuan-trace/VerificationSearch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemoRecords } from "@/hooks/use-demo-records";
import {
  AID_STATUS,
  canChangeStatus,
  generateLocalSalt,
  hashAnonymousCode,
  hashDocument,
  isSolanaAddress,
  makeDataHash,
  nextRecordCode,
  normalizeRecordCode,
  type AidStatus,
  type DemoRecord,
} from "@/lib/bantuantrace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BantuanTrace — Bukti penyaluran bantuan pendidikan" },
      { name: "description", content: "Periksa catatan bantuan pendidikan di prototipe akademik BantuanTrace." },
      { property: "og:title", content: "BantuanTrace — Bukti penyaluran bantuan pendidikan" },
      { property: "og:description", content: "Periksa catatan bantuan pendidikan di prototipe akademik BantuanTrace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement | null>(null);
  const { records, setRecords, hydrated } = useDemoRecords();
  const [origin, setOrigin] = useState("");
  const [alias, setAlias] = useState("");
  const [receiver, setReceiver] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchValue, setSearchValue] = useState("");
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function searchRecord() {
    const code = normalizeRecordCode(searchValue);
    if (!code) {
      setSearchError("Gunakan format kode seperti BT-001.");
      return;
    }
    setSearchError("");
    void navigate({ to: "/verifikasi/$code", params: { code } });
  }

  async function createLocalRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setNotice("");
    const safeAlias = alias.trim();
    const safeReceiver = receiver.trim();

    if (!safeAlias) {
      setFormError("Masukkan alias dummy penerima.");
      return;
    }
    if (!isSolanaAddress(safeReceiver)) {
      setFormError("Masukkan alamat wallet Solana yang valid untuk data demo.");
      return;
    }
    if (!document) {
      setFormError("Pilih berkas dummy untuk membuat hash.");
      return;
    }

    setBusy(true);
    try {
      const code = nextRecordCode(records);
      const now = new Date().toISOString();
      const funder = "Demo lokal";
      const salt = generateLocalSalt();
      const documentHash = await hashDocument(document);
      const data = { code, receiver: safeReceiver, funder };
      const dataHash = await makeDataHash(data, documentHash, salt);
      const record: DemoRecord = {
        ...data,
        alias: safeAlias,
        codeHash: await hashAnonymousCode(code),
        documentHash,
        salt,
        dataHash,
        status: AID_STATUS.DIAJUKAN,
        createdAt: now,
        updatedAt: now,
        events: [{ status: AID_STATUS.DIAJUKAN, actor: "Demo lokal", at: now }],
      };

      setRecords((current) => [record, ...current]);
      setAlias("");
      setReceiver("");
      setDocument(null);
      formRef.current?.reset();
      setNotice(`${code} dibuat di penyimpanan lokal peramban. Tidak ada transaksi yang dikirim.`);
    } catch {
      setFormError("Hash tidak dapat dibuat di peramban ini. Coba berkas lain.");
    } finally {
      setBusy(false);
    }
  }

  function changeLocalStatus(code: string, nextStatus: AidStatus) {
    const at = new Date().toISOString();
    setRecords((current) => current.map((record) => {
      if (record.code !== code || !canChangeStatus(record.status, nextStatus)) return record;
      return {
        ...record,
        status: nextStatus,
        updatedAt: at,
        events: [...record.events, { status: nextStatus, actor: "Demo lokal", at }],
      };
    }));
    setNotice("Perubahan status hanya disimpan secara lokal; tidak dikirim ke Devnet.");
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <nav className="page-container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3" aria-label="Navigasi utama">
          <Link to="/" className="flex items-center gap-3 text-foreground no-underline">
            <span className="brand-mark"><Fingerprint aria-hidden="true" className="size-5" /></span>
            <span>
              <span className="block text-sm font-semibold">BantuanTrace</span>
              <span className="block text-xs text-muted-foreground">Transparansi bantuan pendidikan</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border px-2.5 py-1.5 font-mono text-xs text-muted-foreground">DEVNET · MODE LOKAL</span>
            <Button type="button" variant="outline" size="sm" disabled title="Transaksi Phantom menunggu IDL Anchor yang cocok.">
              <Wallet aria-hidden="true" /> Hubungkan Phantom
            </Button>
          </div>
        </nav>
      </header>

      <main>
        <section className="page-container hero-grid" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">Prototipe akademik · Solana Devnet</p>
            <h1 id="page-title" className="hero-title mt-4">
              Bukti penyaluran bantuan yang <span className="hero-title-accent">bisa kamu periksa sendiri</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
              Catat alur bantuan pendidikan dengan kode anonim dan hash dokumen. Nama dan berkas tetap di peramban; transaksi Devnet belum aktif.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild>
                <a href="#workspace">Buat catatan lokal <ArrowDown aria-hidden="true" /></a>
              </Button>
              <a href="#cara-kerja" className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                Lihat alur <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <section className="tool-panel" aria-labelledby="search-title">
            <div className="panel-kicker"><span className="signal-dot" /> Pencarian catatan lokal</div>
            <h2 id="search-title" className="mt-4 text-xl font-semibold">Periksa kode catatan</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Masukkan kode yang tersimpan di peramban ini, misalnya BT-001.</p>
            <div className="mt-6">
              <VerificationSearch
                value={searchValue}
                onChange={setSearchValue}
                onSearch={searchRecord}
                error={searchError}
              />
            </div>
            <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
              Catatan demo hanya bisa dibaca dari peramban tempat catatan dibuat. Verifikasi blockchain menunggu IDL Anchor yang sesuai.
            </p>
          </section>
        </section>

        <section className="demo-notice page-container grid gap-2 px-4 py-4 sm:grid-cols-[auto_1fr] sm:items-start" aria-label="Status transaksi">
          <span className="font-mono text-xs font-semibold text-status-progress">BELUM ON-CHAIN</span>
          <p className="text-sm leading-6 text-muted-foreground">
            Program ID Devnet sudah tersedia, tetapi lampiran yang ada adalah kode Rust, bukan IDL. Semua perubahan di halaman ini bersifat lokal.
          </p>
        </section>

        <section className="page-container grid gap-4 py-12 md:grid-cols-3" aria-label="Prinsip BantuanTrace">
          <article className="trust-card">
            <span className="trust-icon"><BadgeCheck aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Riwayat perubahan terlihat</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Setiap langkah simulasi muncul di timeline; pencatatan Devnet menunggu IDL yang cocok.</p>
          </article>
          <article className="trust-card">
            <span className="trust-icon"><Fingerprint aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Data pribadi tetap privat</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Nama alias dan berkas dummy tidak dikirim ke blockchain maupun disimpan sebagai berkas.</p>
          </article>
          <article className="trust-card">
            <span className="trust-icon"><FileCheck2 aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Bukti terima untuk penerima</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Kartu bukti dan QR demo tersedia setelah status disimulasikan menjadi diterima.</p>
          </article>
        </section>

        <section id="cara-kerja" className="trust-band">
          <div className="page-container py-12">
            <div className="max-w-2xl">
              <p className="eyebrow">Alur pencatatan</p>
              <h2 className="mt-3 text-2xl font-semibold">Dari berkas dummy ke bukti yang bisa diuji</h2>
            </div>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["01", "Catat", "Buat pengajuan dengan kode anonim."],
                ["02", "Hash", "Berkas diproses di peramban."],
                ["03", "Devnet", "Menunggu IDL Anchor yang cocok."],
                ["04", "Terima", "Simulasikan konfirmasi penerima."],
                ["05", "Periksa", "Uji hash dan buka bukti lokal."],
              ].map(([number, title, detail]) => (
                <li className="flex gap-3" key={number}>
                  <span className="step-number">{number}</span>
                  <span>
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">{detail}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="workspace" className="workspace-band">
          <div className="page-container grid gap-10 py-12 lg:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.18fr)]">
            <div>
              <p className="eyebrow">Ruang kerja lokal</p>
              <h2 className="mt-3 text-2xl font-semibold">Buat pengajuan demo</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Masukkan alias dummy, wallet penerima, dan berkas uji. Berkas tidak disimpan; hanya hash dan salt lokal yang disimpan di peramban.
              </p>

              <form ref={formRef} className="mt-6 grid gap-4" onSubmit={createLocalRecord}>
                <div className="form-field">
                  <label className="field-label" htmlFor="receiver-alias">Alias penerima dummy</label>
                  <Input id="receiver-alias" value={alias} onChange={(event) => setAlias(event.target.value)} placeholder="Contoh: Penerima A" autoComplete="off" />
                </div>
                <div className="form-field">
                  <label className="field-label" htmlFor="receiver-wallet">Wallet penerima</label>
                  <Input id="receiver-wallet" value={receiver} onChange={(event) => setReceiver(event.target.value)} placeholder="Alamat wallet Solana" autoComplete="off" className="font-mono text-sm" />
                </div>
                <div className="form-field">
                  <label className="field-label" htmlFor="dummy-document">Berkas dummy</label>
                  <Input id="dummy-document" type="file" onChange={(event) => setDocument(event.currentTarget.files?.[0] ?? null)} className="file-input" />
                  <p className="field-help">Pilih berkas uji saja. Isi berkas tidak diunggah atau disimpan.</p>
                </div>
                {formError ? <p className="error-message" role="alert">{formError}</p> : null}
                <Button type="submit" size="lg" disabled={busy || !hydrated}>
                  {busy ? "Membuat hash…" : "Buat catatan lokal"}
                </Button>
              </form>
              {notice ? <p className="success-message mt-4" role="status">{notice}</p> : null}
              <p className="field-help mt-4">Tidak ada kunci privat yang diminta. Phantom belum terhubung.</p>
            </div>

            <div>
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="eyebrow">Penyimpanan peramban</p>
                  <h2 className="mt-2 text-2xl font-semibold">Catatan demo</h2>
                </div>
                <span className="font-mono text-xs text-muted-foreground">{records.length} CATATAN</span>
              </div>
              {!hydrated ? (
                <div className="empty-state mt-5" role="status">Memuat catatan lokal…</div>
              ) : records.length === 0 ? (
                <div className="empty-state mt-5">
                  <p className="font-medium text-foreground">Belum ada catatan demo</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">Buat pengajuan lokal untuk melihat status, timeline, hash, dan QR verifikasi.</p>
                </div>
              ) : (
                <div className="mt-5 grid gap-4">
                  {records.map((record) => (
                    <LocalRecordCard
                      key={record.code}
                      record={record}
                      origin={origin}
                      onStatusChange={(nextStatus) => changeLocalStatus(record.code, nextStatus)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="page-footer">
        <div className="page-container flex flex-wrap justify-between gap-3 py-6 text-xs">
          <p>Prototipe akademik di Solana Devnet, data dummy, bukan sistem resmi.</p>
          <p>Mode saat ini: data lokal peramban</p>
        </div>
      </footer>
    </div>
  );
}