import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { api } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ estates }, { posts }] = await Promise.all([
    api<{ estates: { slug: string }[] }>("/v1/estates", { auth: false }).catch(() => ({ estates: [] })),
    api<{ posts: { slug: string }[] }>("/v1/posts", { auth: false }).catch(() => ({ posts: [] })),
  ]);
  return [
    ...["", "/estates", "/tour", "/how-it-works", "/about", "/blog", "/contact", "/careers", "/marketers"].map((p) => ({ url: `${SITE_URL}${p}` })),
    ...estates.map((e) => ({ url: `${SITE_URL}/estates/${e.slug}` })),
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}` })),
  ];
}
