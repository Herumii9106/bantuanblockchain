export const SOLANA_CLUSTER = "devnet" as const;

// The supplied address exists on Devnet; transaction support stays off until its IDL is verified.
export const SOLANA_PROGRAM_ID: string | null = "HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk";
export const SOLANA_IDL: null = null;

export const isSolanaProgramConfigured = Boolean(SOLANA_PROGRAM_ID && SOLANA_IDL);