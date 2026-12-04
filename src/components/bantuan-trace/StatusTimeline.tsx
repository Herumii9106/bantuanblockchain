import { Check, Circle, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AID_STATUS, STATUS_LABELS, formatDateTime, type AidStatus, type StatusEvent } from "@/lib/bantuantrace";

type StatusTimelineProps = {
  events: StatusEvent[];
  compact?: boolean;
};

export function StatusBadge({ status }: { status: AidStatus }) {
  const classByStatus: Record<AidStatus, string> = {
    1: "status-badge--submitted",
    2: "status-badge--approved",
    3: "status-badge--paid",
    4: "status-badge--received",
    5: "status-badge--cancelled",
  };

  return (
    <Badge variant="outline" className={`status-badge ${classByStatus[status]}`}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

export function StatusTimeline({ events, compact = false }: StatusTimelineProps) {
  const ordered = [...events].sort((first, second) => first.at.localeCompare(second.at));
  return (
    <ol className="status-timeline" aria-label="Riwayat status">
      {ordered.map((event, index) => {
        const isLatest = index === ordered.length - 1;
        const isCancelled = event.status === AID_STATUS.DIBATALKAN;
        return (
          <li className="timeline-event" key={`${event.status}-${event.at}`}>
            <span className={`timeline-mark ${isLatest ? "timeline-mark--done" : ""}`} aria-hidden="true">
              {isCancelled ? <X className="size-3" /> : isLatest ? <Check className="size-3" /> : <Circle className="size-2" />}
            </span>
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-foreground">{STATUS_LABELS[event.status]}</span>
                {isLatest ? <StatusBadge status={event.status} /> : null}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {formatDateTime(event.at)}{compact ? "" : ` · ${event.actor}`}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="trust-card flex flex-col justify-between gap-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div>
        <p className="text-2xl font-semibold text-foreground">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}