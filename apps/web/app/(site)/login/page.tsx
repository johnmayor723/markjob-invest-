import { LoginForm } from "@/components/AuthForms";
export const metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-[480px] p-8">
        <h1 className="text-[30px] font-extrabold text-forest">Sign in</h1>
        <p className="mb-6 mt-2 text-muted">Welcome back. Sign in to see your portfolio.</p>
        {sp.reset && <p role="status" className="mb-4 rounded-xl bg-mint p-3 text-sm">Password changed. Sign in with your new password.</p>}<LoginForm next={sp.next} />
      </div>
    </div>
  );
}
