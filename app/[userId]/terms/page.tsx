import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSellerUser } from "@/lib/users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const user = await getSellerUser(userId);
  if (!user) return { title: "Not found" };
  return { title: `Terms & conditions — ${user.display_name}` };
}

export default async function TermsPage({ params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const user = await getSellerUser(userId);
  if (!user) notFound();

  const name = user.display_name;

  return (
    <>
      <header className="hero">
        <p className="hero__eyebrow">Legal</p>
        <h1>Terms and conditions</h1>
        <p className="hero__desc">
          These terms govern purchases from <strong>{name}</strong>. By buying from this seller
          you agree to these terms. All transactions are processed through a secure marketplace
          with Stripe handling card payments.
        </p>
      </header>

      <div className="card-grid">
        <div className="card">
          <h2>Listing accuracy</h2>
          <p>
            {name} describes items as accurately as possible. If something is unclear, ask before
            purchasing. This website is a display page — live inventory and pricing are authoritative
            in the marketplace app.
          </p>
        </div>

        <div className="card">
          <h2>Acceptable use</h2>
          <p>
            Harassment, fraud, chargeback abuse, or attempts to circumvent payments are not
            tolerated. {name} reserves the right to refuse service and may work with the
            marketplace to enforce rules and terminate accounts.
          </p>
        </div>

        <div className="card">
          <h2>Prohibited items &amp; legal restrictions</h2>
          <p>
            {name} will not list illegal, unsafe, or counterfeit goods. Buyers must comply with
            applicable laws including age-gated product rules, local possession and use laws, and
            import-export regulations. Cross-border buyers are responsible for customs, duties, and
            legality in their destination country.
          </p>
        </div>

        <div className="card">
          <h2>Promotions &amp; discounts</h2>
          <p>
            If {name} offers discounts, each promotion will state eligibility, start and end dates,
            stock or quantity limits, and whether it can combine with other offers. Expired or
            invalid promotions are void.
          </p>
        </div>

        <div className="card">
          <h2>Limitation of liability</h2>
          <p>
            To the extent permitted by law, {name}&apos;s liability for any claim related to a sale
            is limited to the amount you paid for that item. Nothing in these terms limits rights
            you may have under mandatory consumer protection laws.
          </p>
        </div>

        <div className="card">
          <h2>Payment security</h2>
          <p>
            All transactions are served over HTTPS. Card payments are processed by{" "}
            <a href="https://stripe.com" target="_blank" rel="noopener noreferrer">Stripe</a>,
            a PCI Level 1 certified service provider. {name} does not store your full card number.
          </p>
        </div>
      </div>

      <div className="links-row">
        <Link href={`/${userId}/contact`}>Contact {name}</Link>
        <Link href={`/${userId}/privacy`}>Privacy policy</Link>
        <Link href={`/${userId}/refund-policy`}>Returns &amp; refunds</Link>
      </div>
    </>
  );
}
