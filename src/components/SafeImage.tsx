import { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackLabel?: string;
  fallbackClassName?: string;
  ariaHidden?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'landscape',
  fallbackLabel,
  fallbackClassName = 'bg-gradient-to-br from-light-primary-container via-light-surface-container-low to-light-secondary-container text-light-on-primary-container',
  ariaHidden = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role={ariaHidden ? undefined : 'img'}
        aria-label={ariaHidden ? undefined : alt}
        aria-hidden={ariaHidden || undefined}
        className={`flex flex-col items-center justify-center gap-1 p-4 text-center ${fallbackClassName} ${className}`}
      >
        <span className="material-symbols-outlined text-[32px] opacity-80" aria-hidden="true">
          {fallbackIcon}
        </span>
        {fallbackLabel && (
          <span className="font-label text-label-sm opacity-90">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={ariaHidden ? '' : alt}
      aria-hidden={ariaHidden || undefined}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
