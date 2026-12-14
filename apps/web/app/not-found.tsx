import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-10 text-center">
      <h1 className="text-3xl font-extrabold text-forest">Page not found</h1>
      <p className="text-muted">The page you&apos;re looking for has moved or doesn&apos;t exist.</p>
      <Link href="/" className="btn-primary">Go to the homepage</Link>
    </div>
  );
}
