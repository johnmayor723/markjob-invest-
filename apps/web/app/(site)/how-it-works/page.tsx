import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "How investing works" };

const faqs = [
  ["What do I need to open an account?", "Your name, email and phone number. Before you reserve a property you upload a photo of a government ID (NIN slip, international passport, driver's licence or voter's card)."],
  ["How do instalment plans work?", "You pay a deposit to reserve your plot or home, then equal monthly payments. Each plan shows the total you'll pay before you commit, and every payment is receipted in your account."],
  ["How is my property's value worked out?", "Markjob revalues each property type in its estates on a regular schedule. When a new valuation is posted, your account shows your property's current value and gain against what you paid. Valuations are estimates, not guaranteed sale prices."],
  ["When do I get my documents?", "Your offer letter and contract are available as soon as you reserve. The survey plan and deed of assignment are released in your account once the property is fully paid."],
  ["Can I pay by bank transfer?", "Yes. Pay into Markjob's account and upload the transfer slip from your account. Our team confirms it, usually within one working day."],
  ["What happens if I don't pay the deposit?", "A reservation holds your plot for 48 hours. If no deposit arrives, the plot goes back on sale."],
];

export default function HowItWorks() {
  return (
    <div className="container-x max-w-[880px] py-14">
      <h1 className="text-[40px] font-extrabold text-forest">How investing works</h1>
      <ol className="mt-8 flex flex-col gap-4">
        {[
          ["Open your investor account", "Sign up in a minute, then verify your ID."],
          ["Choose your plot or home", "Use the 3D estate map to pick a plot, or choose a house type."],
          ["Pay the deposit", "Pay by card, bank transfer or USSD through Paystack, or by direct transfer."],
          ["Pay monthly, watch progress", "Your dashboard shows your balance, next payment, current value and photos from site."],
          ["Get your title documents", "Once fully paid, your survey plan and deed are released and your property is allocated."],
        ].map(([t, d], i) => (
          <li key={t} className="card flex gap-5 p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint font-display font-extrabold text-teal-dark">{i + 1}</span>
            <div><h2 className="text-lg font-bold text-forest">{t}</h2><p className="mt-1 text-[15px] text-muted">{d}</p></div>
          </li>
        ))}
      </ol>
      <h2 className="mb-4 mt-14 text-[30px] font-bold text-forest">Questions</h2>
      <div className="flex flex-col gap-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="card p-5">
            <summary className="cursor-pointer text-[17px] font-semibold text-forest">{q}</summary>
            <p className="mt-3 text-[15px] leading-relaxed text-[#2c3c34]">{a}</p>
          </details>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3"><Link href="/register" className="btn-primary">Open an account</Link><Link href="/contact" className="btn-outline">Talk to sales</Link></div>
    </div>
  );
}
