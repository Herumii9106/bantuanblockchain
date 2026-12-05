import { describe, expect, it } from "vitest";

import { AID_STATUS, canChangeStatus } from "@/lib/bantuantrace";
import {
  isSolanaProgramConfigured,
  SOLANA_CLUSTER,
  SOLANA_IDL,
  SOLANA_PROGRAM_ID,
} from "@/lib/solana-config";

describe("BantuanTrace status transitions", () => {
  it("allows submitted records to be approved or cancelled only", () => {
    expect(canChangeStatus(AID_STATUS.DIAJUKAN, AID_STATUS.DISETUJUI)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DIAJUKAN, AID_STATUS.DIBATALKAN)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DIAJUKAN, AID_STATUS.DICAIRKAN)).toBe(false);
    expect(canChangeStatus(AID_STATUS.DIAJUKAN, AID_STATUS.DITERIMA)).toBe(false);
  });

  it("allows approved records to be paid or cancelled only", () => {
    expect(canChangeStatus(AID_STATUS.DISETUJUI, AID_STATUS.DICAIRKAN)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DISETUJUI, AID_STATUS.DIBATALKAN)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DISETUJUI, AID_STATUS.DIAJUKAN)).toBe(false);
    expect(canChangeStatus(AID_STATUS.DISETUJUI, AID_STATUS.DITERIMA)).toBe(false);
  });

  it("allows paid records to be received or cancelled only", () => {
    expect(canChangeStatus(AID_STATUS.DICAIRKAN, AID_STATUS.DITERIMA)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DICAIRKAN, AID_STATUS.DIBATALKAN)).toBe(true);
    expect(canChangeStatus(AID_STATUS.DICAIRKAN, AID_STATUS.DIAJUKAN)).toBe(false);
    expect(canChangeStatus(AID_STATUS.DICAIRKAN, AID_STATUS.DISETUJUI)).toBe(false);
  });

  it("keeps received records terminal", () => {
    expect(canChangeStatus(AID_STATUS.DITERIMA, AID_STATUS.DIBATALKAN)).toBe(false);
    expect(canChangeStatus(AID_STATUS.DITERIMA, AID_STATUS.DIAJUKAN)).toBe(false);
  });

  it("keeps cancelled records terminal", () => {
    expect(canChangeStatus(AID_STATUS.DIBATALKAN, AID_STATUS.DIAJUKAN)).toBe(false);
    expect(canChangeStatus(AID_STATUS.DIBATALKAN, AID_STATUS.DITERIMA)).toBe(false);
  });
});

describe("Solana transaction readiness", () => {
  it("keeps transaction support disabled until the matching Anchor IDL is available", () => {
    expect(SOLANA_CLUSTER).toBe("devnet");
    expect(SOLANA_PROGRAM_ID).toBe("HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk");
    expect(SOLANA_IDL).toBeNull();
    expect(isSolanaProgramConfigured).toBe(false);
  });
});