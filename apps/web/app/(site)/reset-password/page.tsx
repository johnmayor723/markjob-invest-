import { ResetForm } from "@/components/AuthForms";
export const metadata = { title: "Choose a new password", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-[480px] p-8">
        <h1 className="text-[30px] font-extrabold text-forest">Choose a new password</h1>
        <p className="mb-6 mt-2 text-muted">Use at least 8 characters.</p>
        <ResetForm token={sp.token ?? ""} />
      </div>
    </div>
  );
}
