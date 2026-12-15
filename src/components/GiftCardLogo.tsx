import { useState } from 'react';

export function GiftCardLogo({
  brand,
  className = '',
}: {
  brand: { name: string; imageUrl: string | null; imageFallback: string };
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = brand.imageUrl && failedUrl !== brand.imageUrl;

  return (
    <span className={`gift-card-logo ${className}`}>
      {showImage ? (
        <img
          src={brand.imageUrl ?? undefined}
          alt={`${brand.name} logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(brand.imageUrl)}
        />
      ) : (
        <span className="gift-card-logo__fallback" role="img" aria-label={`${brand.name} logo`}>
          <span aria-hidden="true">{brand.imageFallback || 'GC'}</span>
        </span>
      )}
    </span>
  );
}
