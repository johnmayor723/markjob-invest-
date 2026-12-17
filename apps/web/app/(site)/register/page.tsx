import { RegisterForm } from "@/components/AuthForms";
export const metadata = { title: "Open an investor account", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-[480px] p-8">
        <h1 className="text-[30px] font-extrabold text-forest">Open an investor account</h1>
        <p className="mb-6 mt-2 text-muted">Track every payment, your property&apos;s value and building progress.</p>
        <RegisterForm referral={sp.ref} next={sp.next} agent={sp.agent} />
      </div>
    </div>
  );
}
