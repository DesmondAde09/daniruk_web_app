export function safeDestination(value: string | null): string {
  return value?.startsWith('/app') && !value.startsWith('//') ? value : '/app';
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
