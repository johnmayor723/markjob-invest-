import Image from "next/image";
import Link from "next/link";

export function Logo({ height = 44, href = "/" }: { height?: number; href?: string }) {
  return (
    <Link href={href} className="inline-flex shrink-0" aria-label="Markjob Real Estate, home">
      <Image src="/img/logo-horizontal.png" alt="Markjob Real Estate" width={Math.round((height * 1626) / 300)} height={height} priority />
    </Link>
  );
}
