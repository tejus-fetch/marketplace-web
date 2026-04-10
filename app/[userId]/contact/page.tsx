import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatSellerAddress, getSellerUser } from "@/lib/users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const user = await getSellerUser(userId);
  if (!user) return { title: "Not found" };
  return { title: `Contact ${user.display_name}` };
}

export default async function ContactPage({ params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const user = await getSellerUser(userId);
  if (!user) notFound();

  const name = user.display_name;
  const email = user.email?.trim() || null;
  const address = formatSellerAddress(user);

  return (
    <>
      <header className="hero">
        <p className="hero__eyebrow">Customer service</p>
        <h1>Contact {name}</h1>
        <p className="hero__desc">
          Reach out directly using the contact details below. This information is provided to
          satisfy Stripe&apos;s requirement for at least one direct contact method.
        </p>
      </header>

      <div className="contact-grid">
        <div className="contact-card">
          <p className="contact-card__label">Email</p>
          {email ? (
            <p className="contact-card__value">
              <a href={`mailto:${email}`}>{email}</a>
            </p>
          ) : (
            <p className="contact-card__value muted">Not provided</p>
          )}
        </div>

        <div className="contact-card">
          <p className="contact-card__label">Address</p>
          {address ? (
            <p className="contact-card__value" style={{ whiteSpace: "pre-line" }}>
              {address}
            </p>
          ) : (
            <p className="contact-card__value muted">Not provided</p>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h2>Response time</h2>
        <p>
          {name} typically responds within one business day. When reaching out, include your
          order or listing reference, a brief description of the issue, and any relevant photos
          if the item arrived damaged or not as described.
        </p>
      </div>
    </>
  );
}
