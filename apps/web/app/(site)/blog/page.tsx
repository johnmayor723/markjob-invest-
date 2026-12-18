import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Guides" };
export const revalidate = 300;

export default async function Blog() {
  const { posts } = await api<{ posts: { slug: string; title: string; category: string; excerpt: string; publishedAt: string }[] }>("/v1/posts", { auth: false });
  return (
    <div className="container-x py-14 lg:py-20 lg:pb-28">
      <h1 className="text-forest">Guides for land buyers</h1>
      <div className="rows mt-12">
        {posts.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="group grid gap-x-8 gap-y-2 py-7 text-ink no-underline md:grid-cols-12">
            <p className="order-last text-sm leading-6 text-muted md:order-none md:col-span-2">{p.category}<br />{fmtDate(p.publishedAt)}</p>
            <h2 className="h-item text-forest group-hover:underline md:col-span-5">{p.title}</h2>
            <p className="text-[17px] leading-relaxed text-muted md:col-span-5">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
