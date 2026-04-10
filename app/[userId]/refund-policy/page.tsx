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
  return { title: `Returns & refunds — ${user.display_name}` };
}

export default async function RefundPage({ params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const user = await getSellerUser(userId);
  if (!user) notFound();

  const name = user.display_name;
  const email = user.email?.trim();

  return (
    <>
      <header className="hero">
        <p className="hero__eyebrow">Seller policy</p>
        <h1>Returns, refunds &amp; cancellation</h1>
        <p className="hero__desc">
          The policies below apply to purchases from <strong>{name}</strong>. All transactions
          are processed through a secure marketplace with Stripe payments.
        </p>
      </header>

      <div className="card-grid">
        <div className="card">
          <h2>Refund policy</h2>
          <p>You may receive a refund when:</p>
          <ul>
            <li>
              <strong>Item not received</strong> — tracking shows no delivery, or {name} cannot
              prove shipment within the stated handling time.
            </li>
            <li>
              <strong>Not as described</strong> — the item is materially different from the listing
              (wrong model, missing major parts, wrong condition).
            </li>
            <li>
              <strong>Damaged in transit</strong> — the item arrived damaged, with photo evidence
              provided.
            </li>
          </ul>
          <p>
            Request a refund by contacting{" "}
            {email ? (
              <a href={`mailto:${email}`}>{email}</a>
            ) : (
              <Link href={`/${userId}/contact`}>{name}</Link>
            )}{" "}
            within <strong>30 days</strong> of purchase or the latest estimated delivery date.
            Approved refunds are returned to your original payment method.
          </p>
        </div>

        <div className="card">
          <h2>Return process</h2>
          <p>
            <strong>1.</strong> Contact {name} with your order details and reason for return.
          </p>
          <p>
            <strong>2.</strong> If approved, follow the return instructions — ship or meet as
            directed.
          </p>
          <p>
            <strong>3.</strong> Keep tracking or handoff proof until the return is confirmed.
          </p>
          <p>
            <strong>4.</strong> Refund is issued after the item is verified. Return shipping cost
            depends on cause (seller fault vs. change of mind) and applicable law.
          </p>
          <p>
            <strong>In-person exchanges:</strong> Inspect items at the meetup. If something
            doesn&apos;t match the listing, do not complete the handoff — document the issue and
            contact {name} immediately.
          </p>
        </div>

        <div className="card">
          <h2>Cancellation policy</h2>
          <p>
            <strong>Before payment:</strong> You can cancel an offer or checkout freely, with no
            charge.
          </p>
          <p>
            <strong>After payment, before delivery:</strong> Cancellation depends on whether
            {name} has already shipped. If not yet shipped, cancellation may be possible. If
            shipped, standard refund rules apply once the item arrives.
          </p>
          <p>
            <strong>After delivery:</strong> Cancellations are treated as returns under the refund
            policy above.
          </p>
          <p>
            {name} may cancel before accepting an offer if an item is no longer available — you
            will not be charged.
          </p>
        </div>
      </div>

      <div className="links-row">
        <Link href={`/${userId}/contact`}>Contact {name}</Link>
        <Link href={`/${userId}/terms`}>Terms and conditions</Link>
        <Link href={`/${userId}/privacy`}>Privacy policy</Link>
      </div>
    </>
  );
}
