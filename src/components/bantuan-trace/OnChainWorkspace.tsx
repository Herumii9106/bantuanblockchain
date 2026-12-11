import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { QRCodeSVG } from "qrcode.react";

import { BerkasCatatan } from "@/components/bantuan-trace/BerkasCatatan";
import { StatusBadge } from "@/components/bantuan-trace/StatusTimeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AID_STATUS,
  abbreviateAddress,
  canChangeStatus,
  formatDateTime,
  isSolanaAddress,
} from "@/lib/bantuantrace";
import {
  fetchSnapshot,
  friendlyError,
  txAjukan,
  txHapusPenyalur,
  txInitConfig,
  txKonfirmasiTerima,
  txTambahPenyalur,
  txUbahStatus,
  type ChainRecord,
  type ChainSnapshot,
  type CreatedRecord,
  type StatusAction,
} from "@/lib/solana/client";
import { unggahBerkas } from "@/lib/solana/berkas";
import { explorerAddress, explorerTx } from "@/lib/solana/config";
import { useWallet } from "@/lib/solana/wallet";

export function OnChainWorkspace() {
  const { address, connect } = useWallet();
  const [snapshot, setSnapshot] = useState<ChainSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signature, setSignature] = useState("");
  const [created, setCreated] = useState<CreatedRecord | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setSnapshot(await fetchSnapshot(address));
    } catch (e) {
      setLoadError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function run(action: () => Promise<string | CreatedRecord>) {
    setBusy(true);
    setError("");
    setSignature("");
    setCreated(null);
    try {
      const result = await action();
      if (typeof result === "string") {
        setSignature(result);
      } else {
        setSignature(result.signature);
        setCreated(result);
      }
      await reload();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  const mine = (record: ChainRecord, field: "penyalur" | "penerima") => address !== null && record[field] === address;
  const asPenyalur = snapshot?.records.filter((r) => mine(r, "penyalur")) ?? [];
  const asPenerima = snapshot?.records.filter((r) => mine(r, "penerima")) ?? [];

  return (
    <section id="workspace" className="workspace-band">
      <div className="page-container grid gap-10 py-12">
        <div className="max-w-2xl">
          <p className="eyebrow">Ruang kerja on-chain · Solana Devnet</p>
          <h2 className="mt-3 text-2xl font-semibold">Catat dan konfirmasi penyaluran</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Semua perubahan status ditandatangani lewat Phantom dan tercatat di Devnet. Hanya kode anonim, hash, status,
            waktu, dan alamat wallet yang masuk ke blockchain.
          </p>
        </div>

        {!address ? (
          <div className="empty-state" role="status">
            <p className="font-medium text-foreground">Hubungkan Phantom untuk bertindak</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Pastikan Phantom memakai jaringan Solana Devnet (Settings, Developer Settings, Testnet Mode).
            </p>
            <Button type="button" className="mt-4" onClick={() => void connect()}>Hubungkan Phantom</Button>
          </div>
        ) : null}

        {loading ? <div className="empty-state" role="status">Membaca data dari Devnet…</div> : null}
        {loadError ? <p className="error-message" role="alert">{loadError}</p> : null}
        {error ? <p className="error-message" role="alert">{error}</p> : null}
        {signature ? (
          <p className="success-message" role="status">
            Transaksi berhasil.{" "}
            <a className="underline" href={explorerTx(signature)} target="_blank" rel="noreferrer">Lihat di Solana Explorer</a>
          </p>
        ) : null}
        {created ? (
          <div className="surface-panel grid gap-2 p-4 text-sm" role="status">
            <p>Catatan <span className="font-mono font-semibold">{created.code}</span> dibuat.</p>
            <p className="text-muted-foreground">
              Simpan <strong>salt</strong> berikut untuk uji integritas dokumen. Salt tidak dikirim ke blockchain.
            </p>
            <code className="hash-value">{created.salt}</code>
          </div>
        ) : null}

        {snapshot && address ? (
          <div className="grid gap-10">
            {!snapshot.configReady ? (
              <div className="tool-panel">
                <h3 className="text-lg font-semibold">Inisialisasi program</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Program belum punya Admin. Wallet yang menekan tombol ini menjadi Admin dan hanya bisa dilakukan sekali.
                </p>
                <Button type="button" className="mt-4" disabled={busy} onClick={() => void run(() => txInitConfig(address))}>
                  {busy ? "Menunggu Phantom…" : "Jadikan wallet ini Admin"}
                </Button>
              </div>
            ) : null}

            {snapshot.isAdmin ? <AdminPanel address={address} busy={busy} run={run} /> : null}

            {snapshot.isPenyalur ? (
              <PenyalurPanel address={address} busy={busy} run={run} records={asPenyalur} all={snapshot.records} />
            ) : null}

            {asPenerima.length > 0 ? (
              <PenerimaPanel address={address} busy={busy} run={run} records={asPenerima} origin={origin} />
            ) : null}

            {snapshot.configReady && !snapshot.isAdmin && !snapshot.isPenyalur && asPenerima.length === 0 ? (
              <div className="empty-state">
                <p className="font-medium text-foreground">Wallet ini belum punya peran</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Minta Admin mendaftarkan wallet ini sebagai penyalur, atau minta penyalur memakai wallet ini sebagai
                  penerima. Siapa pun tetap bisa memeriksa catatan lewat kode di bagian atas halaman.
                </p>
                <p className="mt-3 break-all font-mono text-xs text-muted-foreground">{address}</p>
              </div>
            ) : null}
          </div>
        ) : null}

        <p className="field-help">
          Tidak ada kunci privat yang diminta. Program:{" "}
          <a className="underline" href={explorerAddress("HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk")} target="_blank" rel="noreferrer">
            lihat di Explorer
          </a>
          .
        </p>
      </div>
    </section>
  );
}

type RunFn = (action: () => Promise<string | CreatedRecord>) => Promise<void>;

function AdminPanel({ address, busy, run }: { address: string; busy: boolean; run: RunFn }) {
  const [target, setTarget] = useState("");
  const [formError, setFormError] = useState("");

  function submit(kind: "tambah" | "hapus") {
    const value = target.trim();
    if (!isSolanaAddress(value)) {
      setFormError("Masukkan alamat wallet Solana yang valid.");
      return;
    }
    setFormError("");
    void run(() => (kind === "tambah" ? txTambahPenyalur(address, value) : txHapusPenyalur(address, value)));
  }

  return (
    <div className="tool-panel">
      <p className="eyebrow">Admin</p>
      <h3 className="mt-2 text-lg font-semibold">Kelola penyalur</h3>
      <div className="form-field mt-4">
        <label className="field-label" htmlFor="penyalur-wallet">Wallet penyalur</label>
        <Input id="penyalur-wallet" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Alamat wallet Solana" autoComplete="off" className="font-mono text-sm" />
      </div>
      {formError ? <p className="error-message mt-3" role="alert">{formError}</p> : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" disabled={busy} onClick={() => submit("tambah")}>Tambah penyalur</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => submit("hapus")}>Hapus penyalur</Button>
      </div>
    </div>
  );
}

function PenyalurPanel({
  address,
  busy,
  run,
  records,
  all,
}: {
  address: string;
  busy: boolean;
  run: RunFn;
  records: ChainRecord[];
  all: ChainRecord[];
}) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [receiver, setReceiver] = useState("");
  const [document, setDocument] = useState<File | null>(null);
  const [formError, setFormError] = useState("");
  const [infoBerkas, setInfoBerkas] = useState("");
  const [versi, setVersi] = useState(0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const wallet = receiver.trim();
    if (!isSolanaAddress(wallet)) {
      setFormError("Masukkan alamat wallet Solana penerima yang valid.");
      return;
    }
    if (!document) {
      setFormError("Pilih berkas dummy untuk dibuatkan hash.");
      return;
    }
    setFormError("");
    const file = document;
    setInfoBerkas("");
    void run(async () => {
      const dibuat = await txAjukan(address, wallet, file, all);
      const hasil = await unggahBerkas(address, dibuat.code, file);
      setInfoBerkas(
        hasil.ok
          ? "Salinan berkas tersimpan privat di penyimpanan server."
          : `Salinan berkas belum tersimpan: ${hasil.pesan} Catatan di blockchain tetap berhasil.`,
      );
      setVersi((n) => n + 1);
      return dibuat;
    }).then(() => {
      setReceiver("");
      setDocument(null);
      formRef.current?.reset();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.18fr)]">
      <div className="tool-panel">
        <p className="eyebrow">Penyalur</p>
        <h3 className="mt-2 text-lg font-semibold">Catat pengajuan baru</h3>
        <form ref={formRef} className="mt-4 grid gap-4" onSubmit={submit}>
          <div className="form-field">
            <label className="field-label" htmlFor="receiver-wallet">Wallet penerima</label>
            <Input id="receiver-wallet" value={receiver} onChange={(e) => setReceiver(e.target.value)} placeholder="Alamat wallet Solana" autoComplete="off" className="font-mono text-sm" />
          </div>
          <div className="form-field">
            <label className="field-label" htmlFor="dummy-document">Berkas dummy</label>
            <Input id="dummy-document" type="file" onChange={(e) => setDocument(e.currentTarget.files?.[0] ?? null)} className="file-input" />
            <p className="field-help">Hash dicatat di blockchain. Salinan berkas (opsional) disimpan privat di server, bukan di blockchain.</p>
          </div>
          {formError ? <p className="error-message" role="alert">{formError}</p> : null}
          {infoBerkas ? <p className="field-help" role="status">{infoBerkas}</p> : null}
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Menunggu Phantom…" : "Catat di blockchain"}</Button>
        </form>
      </div>

      <div>
        <div className="flex items-end justify-between border-b border-border pb-3">
          <h3 className="text-lg font-semibold">Catatan saya sebagai penyalur</h3>
          <span className="font-mono text-xs text-muted-foreground">{records.length} CATATAN</span>
        </div>
        {records.length === 0 ? (
          <div className="empty-state mt-4">Belum ada catatan. Buat pengajuan pertama di sebelah kiri.</div>
        ) : (
          <div className="mt-4 grid gap-3">
            {records.map((record) => (
              <RecordRow key={record.pda} record={record}>
                {record.code ? (
                  <>
                    <BerkasCatatan address={address} code={record.code} versi={versi} />
                    {canChangeStatus(record.status, AID_STATUS.DISETUJUI) ? (
                      <ActionButton busy={busy} label="Setujui" onClick={() => void run(() => txUbahStatus(address, record.code!, "setujui" as StatusAction))} />
                    ) : null}
                    {canChangeStatus(record.status, AID_STATUS.DICAIRKAN) ? (
                      <ActionButton busy={busy} label="Cairkan" onClick={() => void run(() => txUbahStatus(address, record.code!, "cairkan" as StatusAction))} />
                    ) : null}
                    {canChangeStatus(record.status, AID_STATUS.DIBATALKAN) ? (
                      <ActionButton busy={busy} variant="outline" label="Batalkan" onClick={() => void run(() => txUbahStatus(address, record.code!, "batalkan" as StatusAction))} />
                    ) : null}
                  </>
                ) : null}
              </RecordRow>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PenerimaPanel({
  address,
  busy,
  run,
  records,
  origin,
}: {
  address: string;
  busy: boolean;
  run: RunFn;
  records: ChainRecord[];
  origin: string;
}) {
  const [copied, setCopied] = useState("");

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(link);
    } catch {
      setCopied("");
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between border-b border-border pb-3">
        <div>
          <p className="eyebrow">Penerima</p>
          <h3 className="mt-2 text-lg font-semibold">Bantuan untuk wallet saya</h3>
        </div>
        <span className="font-mono text-xs text-muted-foreground">{records.length} CATATAN</span>
      </div>
      <div className="mt-4 grid gap-4">
        {records.map((record) => {
          const link = record.code ? `${origin}/verifikasi/${record.code}` : "";
          return (
            <div key={record.pda} className="grid gap-4">
              <RecordRow record={record}>
                {record.code && record.status === AID_STATUS.DICAIRKAN ? (
                  <ActionButton busy={busy} label="Konfirmasi Terima" onClick={() => void run(() => txKonfirmasiTerima(address, record.code!))} />
                ) : null}
              </RecordRow>
              {record.code && record.status === AID_STATUS.DITERIMA ? (
                <div className="surface-panel grid gap-4 p-5 sm:grid-cols-[auto_1fr] sm:items-center" aria-label="Bukti terima">
                  <div className="rounded-md bg-white p-3"><QRCodeSVG value={link} size={128} /></div>
                  <div className="min-w-0">
                    <p className="eyebrow">Bukti terima</p>
                    <p className="mt-2 font-mono text-lg font-semibold">{record.code}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Diterima {formatDateTime(record.updatedAt)}</p>
                    <code className="hash-value mt-3 block">{record.dataHash}</code>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => void copy(link)}>
                        {copied === link ? "Tautan disalin" : "Salin tautan verifikasi"}
                      </Button>
                      <Button asChild variant="outline" size="sm"><a href={link}>Buka halaman verifikasi</a></Button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RecordRow({ record, children }: { record: ChainRecord; children?: React.ReactNode }) {
  return (
    <article className="surface-panel grid gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-semibold">{record.code ?? "Kode tidak dikenali"}</p>
          <p className="mt-1 text-xs text-muted-foreground">Diperbarui {formatDateTime(record.updatedAt)}</p>
        </div>
        <StatusBadge status={record.status} />
      </div>
      <dl className="grid gap-2 text-xs sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Penerima</dt><dd className="font-mono">{abbreviateAddress(record.penerima)}</dd></div>
        <div><dt className="text-muted-foreground">Penyalur</dt><dd className="font-mono">{abbreviateAddress(record.penyalur)}</dd></div>
      </dl>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </article>
  );
}

function ActionButton({
  label,
  onClick,
  busy,
  variant = "default",
}: {
  label: string;
  onClick: () => void;
  busy: boolean;
  variant?: "default" | "outline";
}) {
  return (
    <Button type="button" size="sm" variant={variant} disabled={busy} onClick={onClick}>
      {busy ? "Menunggu Phantom…" : label}
    </Button>
  );
}
