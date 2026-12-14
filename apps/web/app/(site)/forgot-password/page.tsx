import { ForgotForm } from "@/components/AuthForms";
export const metadata = { title: "Reset your password", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="container-x flex justify-center py-16">
      <div className="card w-full max-w-[480px] p-8">
        <h1 className="text-[30px] font-extrabold text-forest">Reset your password</h1>
        <p className="mb-6 mt-2 text-muted">We&apos;ll email you a link to choose a new one.</p>
        <ForgotForm />
      </div>
    </div>
  );
}
