"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-10 text-center">
      <h1 className="text-3xl font-extrabold text-forest">Something went wrong</h1>
      <p className="text-muted">Please try again. If it keeps happening, contact Markjob on 0702 585 2124.</p>
      <button onClick={reset} className="btn-primary">Try again</button>
    </div>
  );
}
