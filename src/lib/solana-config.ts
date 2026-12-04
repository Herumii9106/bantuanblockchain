export const SOLANA_CLUSTER = "devnet" as const;

// Set these only after the deployed Anchor program and its matching IDL are supplied.
export const SOLANA_PROGRAM_ID: string | null = null;
export const SOLANA_IDL: null = null;

export const isSolanaProgramConfigured = Boolean(SOLANA_PROGRAM_ID && SOLANA_IDL);