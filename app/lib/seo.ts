import type { MetaDescriptor } from "react-router";

export const SITE_NAME = "WHISPER · 晚风集";
export const APP_NAME = "晚风集";
export const DEFAULT_DESCRIPTION = "测最近的你，不测永远的你。";
export const HOME_DESCRIPTION =
  "测最近的你，不测永远的你。晚风集是一份安静的独处人格测试。";
export const OG_IMAGE_PATH = "/og-image.png";
export const OG_IMAGE_ALT =
  "晚风集的纸墨风封面图，左侧有标题“晚风集”、副题“二十四种独处”。";

const siteUrl = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, "") || "";

type BuildMetaInput = {
  title: string;
  description: string;
  pathname?: string;
  robots?: string;
};

function resolveUrl(path: string) {
  return siteUrl ? new URL(path, `${siteUrl}/`).toString() : path;
}

export function buildMeta({
  title,
  description,
  pathname = "/",
  robots = "index,follow",
}: BuildMetaInput): MetaDescriptor[] {
  const imageUrl = resolveUrl(OG_IMAGE_PATH);
  const pageUrl = siteUrl ? new URL(pathname, `${siteUrl}/`).toString() : null;

  const descriptors: MetaDescriptor[] = [
    { title },
    { name: "description", content: description },
    { name: "robots", content: robots },
    { property: "og:type", content: "website" },
    { property: "og:locale", content: "zh_CN" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: imageUrl },
    { property: "og:image:alt", content: OG_IMAGE_ALT },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: imageUrl },
    { name: "twitter:image:alt", content: OG_IMAGE_ALT },
  ];

  if (pageUrl) {
    descriptors.push(
      { property: "og:url", content: pageUrl },
      { tagName: "link", rel: "canonical", href: pageUrl },
    );
  }

  return descriptors;
}
