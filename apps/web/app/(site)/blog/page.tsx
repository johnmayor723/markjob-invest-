import type { Metadata } from "next";
import Link from "next/link";
import { api } from "@/lib/api";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Guides" };
export const revalidate = 300;

export default async function Blog() {
  const { posts } = await api<{ posts: { slug: string; title: string; category: string; excerpt: string; publishedAt: string }[] }>("/v1/posts", { auth: false });
  return (
    <div className="container-x max-w-[880px] py-14">
      <h1 className="text-[40px] font-extrabold text-forest">Guides for land buyers</h1>
      <div className="mt-8 flex flex-col gap-4">
        {posts.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="card p-6 text-ink no-underline hover:border-teal">
            <p className="text-sm text-muted">{p.category} · {fmtDate(p.publishedAt)}</p>
            <h2 className="mt-1 text-xl font-bold text-forest">{p.title}</h2>
            <p className="mt-2 text-[15px] text-muted">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
