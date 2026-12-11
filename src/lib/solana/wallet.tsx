import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Wallet } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getPhantom } from "./phantom";

type WalletState = {
  address: string | null;
  available: boolean;
  connecting: boolean;
  error: string;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
};

const WalletContext = createContext<WalletState>({
  address: null,
  available: false,
  connecting: false,
  error: "",
  connect: async () => {},
  disconnect: async () => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [available, setAvailable] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    function attach() {
      const phantom = getPhantom();
      if (!phantom || cancelled) return false;
      setAvailable(true);
      phantom.connect({ onlyIfTrusted: true }).then(
        (result: { publicKey: { toString(): string } }) => setAddress(result.publicKey.toString()),
        () => undefined,
      );
      const onConnect = (key: { toString(): string }) => setAddress(key.toString());
      const onDisconnect = () => setAddress(null);
      const onAccountChanged = (key: { toString(): string } | null) => setAddress(key ? key.toString() : null);
      phantom.on("connect", onConnect);
      phantom.on("disconnect", onDisconnect);
      phantom.on("accountChanged", onAccountChanged);
      cleanup = () => {
        phantom.off?.("connect", onConnect);
        phantom.off?.("disconnect", onDisconnect);
        phantom.off?.("accountChanged", onAccountChanged);
      };
      return true;
    }

    // Phantom kadang disuntikkan sedikit setelah halaman dimuat.
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!attach()) timer = setTimeout(attach, 800);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      cleanup?.();
    };
  }, []);

  const connect = useCallback(async () => {
    setError("");
    const phantom = getPhantom();
    if (!phantom) {
      setError("Phantom belum terpasang di peramban ini.");
      window.open("https://phantom.com/download", "_blank", "noopener,noreferrer");
      return;
    }
    setConnecting(true);
    try {
      const result = await phantom.connect();
      setAddress(result.publicKey.toString());
    } catch {
      setError("Koneksi Phantom dibatalkan.");
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      await getPhantom()?.disconnect();
    } finally {
      setAddress(null);
    }
  }, []);

  const value = useMemo(
    () => ({ address, available, connecting, error, connect, disconnect }),
    [address, available, connecting, error, connect, disconnect],
  );
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  return useContext(WalletContext);
}

export function ConnectButton() {
  const { address, connecting, connect, disconnect } = useWallet();
  if (address) {
    return (
      <div className="flex items-center gap-2">
        <span className="rounded-md border border-border px-2.5 py-1.5 font-mono text-xs text-muted-foreground" title={address}>
          {address.slice(0, 4)}…{address.slice(-4)}
        </span>
        <Button type="button" variant="outline" size="sm" onClick={() => void disconnect()}>
          Putuskan
        </Button>
      </div>
    );
  }
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void connect()} disabled={connecting}>
      <Wallet aria-hidden="true" /> {connecting ? "Menghubungkan…" : "Hubungkan Phantom"}
    </Button>
  );
}
