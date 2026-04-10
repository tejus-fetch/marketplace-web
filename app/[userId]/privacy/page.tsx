import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatSellerAddress, getSellerUser } from "@/lib/users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const user = await getSellerUser(userId);
  if (!user) return { title: "Not found" };
  return { title: `Privacy policy — ${user.display_name}` };
}

export default async function PrivacyPage({ params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const user = await getSellerUser(userId);
  if (!user) notFound();

  const name = user.display_name;
  const email = user.email?.trim();
  const address = formatSellerAddress(user);

  return (
    <>
      <header className="hero">
        <p className="hero__eyebrow">Legal</p>
        <h1>Privacy policy</h1>
        <p className="hero__desc">
          How <strong>{name}</strong> handles your information when you interact with their
          listings, make a purchase, or contact them. Payment data is processed by{" "}
          <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">
            Stripe
          </a>.
        </p>
      </header>

      <div className="card-grid">
        <div className="card">
          <h2>Information collected</h2>
          <ul>
            <li>Your name, email, or phone if you buy or message through the marketplace.</li>
            <li>Shipping address or meetup details needed to complete a sale.</li>
            <li>Support messages and any information you share during disputes.</li>
            <li>
              Payment metadata (e.g. last four digits, card brand) as shared by Stripe — full card
              numbers are never stored by {name}.
            </li>
          </ul>
        </div>

        <div className="card">
          <h2>How data is used</h2>
          <p>
            To fulfill orders, respond to questions, prevent fraud, meet legal obligations, and
            resolve issues. Data is not sold to third parties.
          </p>
        </div>

        <div className="card">
          <h2>Third-party sharing</h2>
          <p>
            Information may be shared with service providers (hosting, email, shipping) under
            contracts limiting their use. Card payment processing is handled by{" "}
            <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">
              Stripe
            </a>
            . Information may be disclosed if required by law.
          </p>
        </div>

        <div className="card">
          <h2>Your rights</h2>
          <p>
            Depending on where you live, you may have rights to access, correct, delete, or
            export personal data (GDPR, CCPA/CPRA, and similar laws). Contact {name} using the
            details below to exercise these rights. You may also lodge a complaint with your local
            supervisory authority.
          </p>
        </div>

        <div className="card">
          <h2>Seller contact</h2>
          {email && (
            <p>
              Email: <a href={`mailto:${email}`}>{email}</a>
            </p>
          )}
          {address && (
            <p style={{ whiteSpace: "pre-line" }}>{address}</p>
          )}
          {!email && !address && (
            <p>
              <Link href={`/${userId}/contact`}>View contact page</Link>
            </p>
          )}
        </div>

        <div className="card">
          <h2>Data retention &amp; children</h2>
          <p>
            Information is kept as long as needed to provide the service, meet legal and tax
            obligations, and resolve disputes. This service is not directed to children under 13
            (or a higher age where required by law).
          </p>
        </div>
      </div>

      <div className="links-row">
        <Link href={`/${userId}/contact`}>Contact {name}</Link>
        <Link href={`/${userId}/terms`}>Terms &amp; conditions</Link>
        <Link href={`/${userId}/refund-policy`}>Returns &amp; refunds</Link>
      </div>
    </>
  );
}
