interface EditorialBackdropProps {
  imageSrc: string;
  imageAlt?: string;
}

/**
 * Full-bleed documentary nature backdrop shared across sub-pages.
 * Uses a fixed viewport layer with soft corner vignette, gradient scrim,
 * and subtle inline SVG film grain so foliage photography frames every view
 * cleanly while foreground controls stay crisp and legible.
 */
export function EditorialBackdrop({ imageSrc, imageAlt = '' }: EditorialBackdropProps) {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#0e1410]"
      aria-hidden="true"
    >
      <img
        src={imageSrc}
        alt={imageAlt}
        className="w-full h-full object-cover scale-[1.02]"
      />
      <div className="absolute inset-0 editorial-page-scrim" />
      <div className="absolute inset-0 editorial-vignette" />
      <div className="absolute inset-0 editorial-grain" />
    </div>
  );
}
