export function parseFeatureFlag(value: string | undefined, fallback: boolean): boolean {
  return value === undefined ? fallback : value.trim().toLowerCase() === 'true';
}

export const features = {
  banking: parseFeatureFlag(import.meta.env.VITE_ENABLE_BANKING, true),
  crypto: parseFeatureFlag(import.meta.env.VITE_ENABLE_CRYPTO, false),
} as const;
