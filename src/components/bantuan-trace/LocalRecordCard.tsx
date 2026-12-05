import { useState } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { QRCodeProofCard } from "@/components/bantuan-trace/QRCodeProofCard";
import { StatusBadge, StatusTimeline } from "@/components/bantuan-trace/StatusTimeline";
import {
  AID_STATUS,
  abbreviateAddress,
  canChangeStatus,
  type AidStatus,
  type DemoRecord,
} from "@/lib/bantuantrace";

type LocalRecordCardProps = {
  record: DemoRecord;
  origin: string;
  onStatusChange: (status: AidStatus) => void;
};

const ACTIONS: Partial<Record<AidStatus, { label: string; next: AidStatus }[]>> = {
  [AID_STATUS.DIAJUKAN]: [
    { label: "Simulasikan setujui", next: AID_STATUS.DISETUJUI },
    { label: "Simulasikan batal", next: AID_STATUS.DIBATALKAN },
  ],
  [AID_STATUS.DISETUJUI]: [
    { label: "Simulasikan cairkan", next: AID_STATUS.DICAIRKAN },
    { label: "Simulasikan batal", next: AID_STATUS.DIBATALKAN },
  ],
  [AID_STATUS.DICAIRKAN]: [
    { label: "Simulasikan diterima", next: AID_STATUS.DITERIMA },
    { label: "Simulasikan batal", next: AID_STATUS.DIBATALKAN },
  ],
};

export function LocalRecordCard({ record, origin, onStatusChange }: LocalRecordCardProps) {
  const [notice, setNotice] = useState("");
  const actions = ACTIONS[record.status] ?? [];

  async function copySalt() {
    try {
      await navigator.clipboard.writeText(record.salt);
      setNotice("Salt lokal berhasil disalin.");
    } catch {
      setNotice("Salin salt dari teks yang ditampilkan.");
    }
  }

  return (
    <article className="record-row grid gap-5" aria-labelledby={`record-${record.code}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-sm text-muted-foreground">{record.code}</p>
          <h3 id={`record-${record.code}`} className="mt-1 break-words text-lg font-semibold">
            {record.alias}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Penerima {abbreviateAddress(record.receiver)} · Penyalur Demo lokal
          </p>
        </div>
        <StatusBadge status={record.status} />
      </div>

      <div className="grid gap-2">
        <span className="text-xs font-medium text-muted-foreground">Hash catatan lokal</span>
        <p className="hash-value">{record.dataHash}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <StatusTimeline events={record.events} compact />
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {actions.map((action) => (
            <Button
              key={action.next}
              type="button"
              variant={action.next === AID_STATUS.DIBATALKAN ? "outline" : "secondary"}
              size="sm"
              disabled={!canChangeStatus(record.status, action.next)}
              onClick={() => onStatusChange(action.next)}
            >
              {action.label}
            </Button>
          ))}
          <Link
            to="/verifikasi/$code"
            params={{ code: record.code }}
            className="inline-flex h-8 items-center gap-2 px-2 text-xs font-medium text-primary hover:underline"
          >
            <ExternalLink aria-hidden="true" className="size-3.5" /> Verifikasi lokal
          </Link>
        </div>
      </div>

      <details className="border-t border-border pt-3">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          Data untuk uji integritas lokal
        </summary>
        <div className="mt-3 grid gap-2">
          <span className="text-xs text-muted-foreground">Salt untuk pengujian dokumen</span>
          <code className="hash-value">{record.salt}</code>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={copySalt}>
              <Copy aria-hidden="true" /> Salin salt
            </Button>
            {notice ? <span className="text-xs text-muted-foreground" role="status">{notice}</span> : null}
          </div>
        </div>
      </details>

      {record.status === AID_STATUS.DITERIMA ? <QRCodeProofCard record={record} origin={origin} /> : null}
    </article>
  );
}