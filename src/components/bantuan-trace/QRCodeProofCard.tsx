import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/bantuan-trace/StatusTimeline";
import { formatDateTime, type DemoRecord } from "@/lib/bantuantrace";

type QRCodeProofCardProps = {
  record: DemoRecord;
  origin: string;
};

export function QRCodeProofCard({ record, origin }: QRCodeProofCardProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [notice, setNotice] = useState("");
  const verifyUrl = `${origin}/verifikasi/${encodeURIComponent(record.code)}`;

  async function copyVerificationLink() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setNotice("Tautan verifikasi berhasil disalin.");
    } catch {
      setNotice("Salin tautan ini dari bilah alamat setelah halaman verifikasi dibuka.");
    }
  }

  async function downloadProof() {
    const svg = svgRef.current;
    if (!svg || !verifyUrl) return;

    const style = getComputedStyle(document.documentElement);
    const ink = style.getPropertyValue("--qr-ink").trim();
    const paper = style.getPropertyValue("--qr-paper").trim();
    const foreground = style.getPropertyValue("--foreground").trim();
    const muted = style.getPropertyValue("--muted-foreground").trim();
    const primary = style.getPropertyValue("--primary").trim();
    const card = style.getPropertyValue("--card").trim();
    const svgCopy = svg.cloneNode(true) as SVGSVGElement;
    svgCopy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const serialized = new XMLSerializer()
      .serializeToString(svgCopy)
      .replaceAll("var(--qr-ink)", ink)
      .replaceAll("var(--qr-paper)", paper);
    const svgUrl = URL.createObjectURL(new Blob([serialized], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1120;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(svgUrl);
        setNotice("Bukti tidak dapat dibuat di peramban ini.");
        return;
      }

      context.fillStyle = card;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = primary;
      context.fillRect(0, 0, canvas.width, 12);
      context.fillStyle = foreground;
      context.font = "600 42px system-ui, sans-serif";
      context.fillText("Bukti Terima", 72, 112);
      context.font = "600 34px ui-monospace, monospace";
      context.fillText(record.code, 72, 178);
      context.fillStyle = muted;
      context.font = "24px system-ui, sans-serif";
      context.fillText("Hash catatan", 72, 246);
      context.font = "20px ui-monospace, monospace";
      context.fillText(record.dataHash.slice(0, 38), 72, 286);
      context.fillText(record.dataHash.slice(38), 72, 316);
      context.font = "24px system-ui, sans-serif";
      context.fillText(`Diterima · ${formatDateTime(record.updatedAt)}`, 72, 382);
      context.fillStyle = paper;
      context.fillRect(250, 450, 400, 400);
      context.drawImage(image, 266, 466, 368, 368);
      context.fillStyle = muted;
      context.font = "20px system-ui, sans-serif";
      context.fillText("Buka tautan verifikasi publik", 72, 930);
      context.font = "18px ui-monospace, monospace";
      context.fillText(verifyUrl.slice(0, 72), 72, 970);
      context.fillText("Prototipe akademik · data lokal demo", 72, 1055);

      canvas.toBlob((blob) => {
        URL.revokeObjectURL(svgUrl);
        if (!blob) {
          setNotice("Bukti tidak dapat diunduh. Coba lagi.");
          return;
        }
        const downloadUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = downloadUrl;
        anchor.download = `bukti-terima-${record.code.toLowerCase()}.png`;
        anchor.click();
        URL.revokeObjectURL(downloadUrl);
        setNotice("Bukti PNG berhasil diunduh.");
      }, "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      setNotice("Kode QR gagal disiapkan. Coba unduh lagi.");
    };
    image.src = svgUrl;
  }

  return (
    <section className="surface-panel grid gap-6 p-5 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-center" aria-labelledby="proof-title">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <span className="trust-icon"><Check aria-hidden="true" className="size-4" /></span>
          <h3 id="proof-title" className="text-lg font-semibold">Bukti Terima</h3>
          <StatusBadge status={record.status} />
        </div>
        <p className="mt-4 font-mono text-lg font-semibold text-foreground">{record.code}</p>
        <p className="hash-value mt-2">{record.dataHash}</p>
        <p className="mt-3 text-xs text-muted-foreground">Diperbarui {formatDateTime(record.updatedAt)}</p>
        <p className="mt-3 field-help">Bukti dan QR ini berasal dari simulasi lokal, bukan transaksi blockchain.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copyVerificationLink} disabled={!origin}>
            <Copy aria-hidden="true" /> Salin tautan
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={downloadProof} disabled={!origin}>
            <Download aria-hidden="true" /> Unduh PNG
          </Button>
          {origin ? (
            <a className="inline-flex h-8 items-center gap-2 px-2 text-xs font-medium text-primary hover:underline" href={verifyUrl} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" className="size-3.5" /> Lihat verifikasi
            </a>
          ) : null}
        </div>
        {notice ? <p className="mt-3 text-xs text-muted-foreground" role="status">{notice}</p> : null}
      </div>
      <div className="flex flex-col items-center gap-2 sm:items-end">
        <div className="qr-frame">
          <QRCodeSVG
            ref={svgRef}
            value={verifyUrl || record.code}
            size={140}
            level="Q"
            includeMargin
            fgColor="var(--qr-ink)"
            bgColor="var(--qr-paper)"
          />
        </div>
        <span className="text-xs text-muted-foreground">Pindai untuk memeriksa</span>
      </div>
    </section>
  );
}