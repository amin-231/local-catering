/**
 * @fileoverview Renders an admin-uploaded showcase image, or a warm modern
 * editorial placeholder card when no image has been uploaded yet.
 */
import { Image as ImageIcon } from "lucide-react";

interface ShowcaseImageProps {
  /** Uploaded data URL (if empty/undefined, renders the placeholder state). */
  src?: string;
  /** Accessible alt text for the image. */
  alt: string;
  /** Placeholder heading shown while no photo is uploaded. */
  placeholderTitle?: string;
  /** Optional subtle placeholder helper caption. */
  placeholderSubtitle?: string;
  /** Additional classes applied to the `<img>` or placeholder wrapper. */
  className?: string;
  /** Whether to hide placeholder text (useful behind dark scrim overlays). */
  minimalPlaceholder?: boolean;
  /** Use native lazy loading for below-the-fold slots. */
  loading?: "lazy" | "eager";
}

/** Displays a showcase slot's photo or a polished neutral gradient placeholder. */
export default function ShowcaseImage({
  src,
  alt,
  placeholderTitle = "Photo Placeholder",
  placeholderSubtitle,
  className = "w-full h-full object-cover",
  minimalPlaceholder = false,
  loading = "lazy",
}: ShowcaseImageProps) {
  if (src) {
    return <img src={src} alt={alt} loading={loading} className={className} />;
  }

  return (
    <div
      className={`flex flex-col items-center justify-center text-center bg-gradient-to-br from-amber-50 via-stone-100 to-amber-100/70 text-amber-800/80 p-6 ${className}`}
      role="img"
      aria-label={alt}
    >
      {!minimalPlaceholder && (
        <>
          <div className="h-12 w-12 rounded-2xl bg-white/80 border border-amber-200/80 flex items-center justify-center mb-3 shadow-xs">
            <ImageIcon className="w-6 h-6 text-amber-600/80" />
          </div>
          <p className="text-sm font-semibold text-slate-700">
            {placeholderTitle}
          </p>
          {placeholderSubtitle && (
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              {placeholderSubtitle}
            </p>
          )}
        </>
      )}
    </div>
  );
}
