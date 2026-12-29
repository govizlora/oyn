import type { Metadata } from "next";
import { xHandle } from "./project-profiles";

export const origin = "https://oyn.dev";
export const previewImage = {
  url: `${origin}/oyn-preview.png?v=recorder`,
  width: 1280,
  height: 640,
  alt: "OYN field recorder with a ceramic jog wheel, waveform and playback controls",
};

export function pageMeta(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "oyn",
      type: "website",
      images: [previewImage],
    },
    twitter: {
      card: "summary_large_image",
      creator: `@${xHandle}`,
      title,
      description,
      images: [previewImage],
    },
  };
}
