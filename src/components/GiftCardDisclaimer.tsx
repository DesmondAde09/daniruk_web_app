function asPlainText(disclaimer: string): string {
  const document = new DOMParser().parseFromString(disclaimer, 'text/html');
  return (document.body.textContent || disclaimer).replace(/\s+/g, ' ').trim();
}

export function GiftCardDisclaimer({ disclaimer, className = '' }: { disclaimer: string; className?: string }) {
  return (
    <details className={`gift-card-disclaimer ${className}`.trim()} aria-label="Card terms">
      <summary>View card terms</summary>
      <p className="gift-card-disclaimer__content">{asPlainText(disclaimer)}</p>
    </details>
  );
}
