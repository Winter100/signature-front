"use client";

import { useState, type ReactElement } from "react";
import { resolveApiImage } from "@/lib/api-client";

export const PlatformMark = ({ imageUrl, className = "size-4" }: Readonly<{
  imageUrl?: string | null;
  className?: string;
}>): ReactElement | null => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const source: string | null = resolveApiImage(imageUrl ?? null);
  if (!source || source === failedUrl) return null;

  // The URL can point to the configured public storage domain or a local file preview.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={source} alt="" className={`${className} shrink-0 rounded-sm object-contain`}
    onError={() => setFailedUrl(source)} />;
};
