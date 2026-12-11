// Penyedia Phantom yang disuntikkan ke window. Hanya dipanggil di peramban.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type PhantomProvider = any;

export function getPhantom(): PhantomProvider | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  const provider = w.phantom?.solana ?? w.solana;
  return provider?.isPhantom ? provider : null;
}
