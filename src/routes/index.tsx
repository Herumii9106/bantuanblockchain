import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, BadgeCheck, FileCheck2, Fingerprint } from "lucide-react";

import { AsistenAI } from "@/components/bantuan-trace/AsistenAI";
import { OnChainWorkspace } from "@/components/bantuan-trace/OnChainWorkspace";
import { VerificationSearch } from "@/components/bantuan-trace/VerificationSearch";
import { Button } from "@/components/ui/button";
import { normalizeRecordCode } from "@/lib/bantuantrace";
import { PROGRAM_ID } from "@/lib/solana/config";
import { explorerAddress } from "@/lib/solana/config";
import { ConnectButton } from "@/lib/solana/wallet";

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
  const [searchValue, setSearchValue] = useState("");
  const [searchError, setSearchError] = useState("");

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
        <nav className="page-container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3" aria-label="Navigasi utama">
          <Link to="/" className="flex items-center gap-3 text-foreground no-underline">
            <span className="brand-mark"><Fingerprint aria-hidden="true" className="size-5" /></span>
            <span>
              <span className="block text-sm font-semibold">BantuanTrace</span>
              <span className="block text-xs text-muted-foreground">Transparansi bantuan pendidikan</span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border px-2.5 py-1.5 font-mono text-xs text-muted-foreground">DEVNET · ON-CHAIN</span>
            <ConnectButton />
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
              Catat alur bantuan pendidikan dengan kode anonim dan hash dokumen. Nama dan berkas tidak pernah masuk ke
              blockchain; hanya kode, hash, status, waktu, dan alamat wallet.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild>
                <a href="#workspace">Buka ruang kerja <ArrowDown aria-hidden="true" /></a>
              </Button>
              <a href="#cara-kerja" className="inline-flex min-h-10 items-center gap-2 px-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                Lihat alur <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </div>
          </div>

          <section className="tool-panel" aria-labelledby="search-title">
            <div className="panel-kicker"><span className="signal-dot" /> Verifikasi publik</div>
            <h2 id="search-title" className="mt-4 text-xl font-semibold">Periksa kode catatan</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Tanpa dompet, tanpa akun. Masukkan kode, misalnya BT-001.</p>
            <div className="mt-6">
              <VerificationSearch value={searchValue} onChange={setSearchValue} onSearch={searchRecord} error={searchError} />
            </div>
            <p className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
              Data dibaca langsung dari program di Solana Devnet.
            </p>
          </section>
        </section>

        <section className="demo-notice page-container grid gap-2 px-4 py-4 sm:grid-cols-[auto_1fr] sm:items-start" aria-label="Status program">
          <span className="font-mono text-xs font-semibold text-status-progress">ON-CHAIN</span>
          <p className="text-sm leading-6 text-muted-foreground">
            Terhubung ke program{" "}
            <a className="font-mono underline" href={explorerAddress(PROGRAM_ID)} target="_blank" rel="noreferrer">
              {PROGRAM_ID.slice(0, 6)}…{PROGRAM_ID.slice(-6)}
            </a>{" "}
            di Solana Devnet. Prototipe akademik dengan data dummy.
          </p>
        </section>

        <section className="page-container grid gap-4 py-12 md:grid-cols-3" aria-label="Prinsip BantuanTrace">
          <article className="trust-card">
            <span className="trust-icon"><BadgeCheck aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Tidak bisa diubah diam-diam</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Setiap perubahan status tercatat di blockchain dan bisa dilihat siapa saja.</p>
          </article>
          <article className="trust-card">
            <span className="trust-icon"><Fingerprint aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Data pribadi tetap privat</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Hanya kode anonim, hash, status, waktu, dan alamat dompet yang dicatat.</p>
          </article>
          <article className="trust-card">
            <span className="trust-icon"><FileCheck2 aria-hidden="true" className="size-4" /></span>
            <h2 className="mt-5 text-base font-semibold">Bukti terima untuk penerima</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Penerima mengonfirmasi sendiri dengan dompetnya dan mendapat bukti dengan kode QR.</p>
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
                ["01", "Catat", "Penyalur membuat pengajuan dengan kode anonim."],
                ["02", "Hash", "Berkas di-hash di peramban, bukan diunggah."],
                ["03", "On-chain", "Hash dan status dicatat di Solana Devnet."],
                ["04", "Terima", "Penerima menandatangani konfirmasi dengan dompetnya."],
                ["05", "Periksa", "Siapa pun memeriksa kode dan integritas dokumen."],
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

        <OnChainWorkspace />
        <AsistenAI />
      </main>

      <footer className="page-footer">
        <div className="page-container flex flex-wrap justify-between gap-3 py-6 text-xs">
          <p>Prototipe akademik di Solana Devnet, data dummy, bukan sistem resmi.</p>
          <p>Mode saat ini: on-chain Devnet</p>
        </div>
      </footer>
    </div>
  );
}
