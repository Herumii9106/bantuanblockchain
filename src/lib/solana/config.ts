export const PROGRAM_ID = "HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk";
export const RPC_URL = "https://api.devnet.solana.com";
export const CLUSTER = "devnet";

export const explorerTx = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=${CLUSTER}`;
export const explorerAddress = (address: string) =>
  `https://explorer.solana.com/address/${address}?cluster=${CLUSTER}`;
