export function formatNaira(kobo: number, showKobo = true): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: showKobo ? 2 : 0,
    maximumFractionDigits: showKobo ? 2 : 0,
  }).format(kobo / 100);
}

export function nairaToKobo(value: string): number | null {
  if (!/^\d+(\.\d{0,2})?$/.test(value)) return null;
  const [naira, decimal = ''] = value.split('.');
  const kobo = Number(naira) * 100 + Number(decimal.padEnd(2, '0'));
  return Number.isSafeInteger(kobo) ? kobo : null;
}

export function formatDate(value: string, includeTime = false): string {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' } : {}),
  }).format(new Date(value));
}

export function formatRelativeDate(value: string): string {
  const date = new Date(value);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const day = sameDay
    ? 'Today'
    : date.toDateString() === yesterday.toDateString()
      ? 'Yesterday'
      : new Intl.DateTimeFormat('en-NG', { month: 'short', day: 'numeric' }).format(date);
  return `${day}, ${new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit' }).format(date)}`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
