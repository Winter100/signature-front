"use client";

import Image from "next/image";
import { useState, type ReactElement } from "react";
import { resolveApiImage } from "@/lib/api-client";

const fallback = "/creators/default-photocard.webp";

type CreatorPhotoProps = Readonly<{ src: string | null; sizes: string }>;

export const CreatorPhoto = ({ src, sizes }: CreatorPhotoProps): ReactElement => {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const imageUrl: string | null = resolveApiImage(src);
  const source: string = imageUrl && imageUrl !== failedSource ? imageUrl : fallback;

  return (
    <Image src={source} alt="" fill sizes={sizes} unoptimized={source !== fallback}
      onError={() => { if (source !== fallback) setFailedSource(source); }}
      className="object-cover object-center"
    />
  );
};
