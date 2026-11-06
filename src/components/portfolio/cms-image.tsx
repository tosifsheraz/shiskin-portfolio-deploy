import Image from "next/image";

/**
 * Image rendered from CMS-managed media. Sources under `/api/media/*`
 * are streamed from the database, so `unoptimized` is required;
 * static `/images/*` assets keep normal Next.js optimization.
 * Renders with `fill` — the parent element must be `relative`.
 */
export function CmsImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  const isCmsMedia = src.startsWith("/api/media/");
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={isCmsMedia}
      className={className}
      priority={priority}
    />
  );
}
