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
    <div className="container-x py-14 lg:py-20">
      <h1 className="text-forest">How investing works</h1>
      <ol className="rows mt-12">
        {[
          ["Open your investor account", "Sign up in a minute, then verify your ID."],
          ["Choose your plot or home", "Use the 3D estate map to pick a plot, or choose a house type."],
          ["Pay the deposit", "Pay by card, bank transfer or USSD through Paystack, or by direct transfer."],
          ["Pay monthly, watch progress", "Your dashboard shows your balance, next payment, current value and photos from site."],
          ["Get your title documents", "Once fully paid, your survey plan and deed are released and your property is allocated."],
        ].map(([t, d], i) => (
          <li key={t} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-7 md:grid-cols-[4rem_minmax(0,5fr)_minmax(0,7fr)]">
            <span className="h-item tabular-nums text-teal-dark">{i + 1}</span>
            <h2 className="h-item text-forest">{t}</h2>
            <p className="col-start-2 text-[17px] leading-relaxed text-muted md:col-start-3">{d}</p>
          </li>
        ))}
      </ol>
      <div className="mt-20 grid gap-8 lg:mt-32 lg:grid-cols-12">
      <h2 className="h-section text-forest lg:col-span-4">Questions</h2>
      <div className="rows lg:col-span-8">
        {faqs.map(([q, a]) => (
          <details key={q} className="faq">
            <summary className="text-forest">{q}</summary>
            <p className="prose-copy pb-6">{a}</p>
          </details>
        ))}
      </div>
      </div>
      <div className="mt-12 flex flex-wrap gap-3"><Link href="/register" className="btn-primary">Open an account</Link><Link href="/contact" className="btn-outline">Talk to sales</Link></div>
    </div>
  );
}
