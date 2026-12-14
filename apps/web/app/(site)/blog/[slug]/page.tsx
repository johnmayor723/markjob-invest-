import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { apiOrNull } from "@/lib/api";
import { fmtDate } from "@/lib/format";

interface Post { title: string; category: string; excerpt: string; body: string; publishedAt: string }
const load = (slug: string) => apiOrNull<{ post: Post }>(`/v1/posts/${encodeURIComponent(slug)}`, { auth: false });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await load((await params).slug);
  return d ? { title: d.post.title, description: d.post.excerpt } : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = await load((await params).slug);
  if (!d) notFound();
  return (
    <article className="container-x max-w-[720px] py-14">
      <p className="text-sm text-muted"><Link href="/blog" className="text-forest no-underline">Guides</Link> · {d.post.category} · {fmtDate(d.post.publishedAt)}</p>
      <h1 className="mt-3 text-[36px] font-extrabold leading-tight text-forest">{d.post.title}</h1>
      <div className="mt-6 text-[17px] leading-[1.75] text-[#2c3c34]">
        {d.post.body.split("\n\n").map((para, i) => <p key={i} className="mb-5">{para}</p>)}
      </div>
      <Link href="/estates/heirs-garden" className="btn-primary mt-4">See Heirs Garden</Link>
    </article>
  );
}
