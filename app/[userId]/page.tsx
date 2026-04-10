import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getListingsBySellerId } from "@/lib/listings";
import { statusBadge } from "@/lib/listing-status";
import { formatSellerAddress, getSellerUser } from "@/lib/users";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const user = await getSellerUser(userId);
  if (!user) return { title: "Not found" };
  return {
    title: `${user.display_name}`,
    description: `Products and services sold by ${user.display_name}.`,
  };
}

function money(amount: string, currency: string) {
  const n = Number(amount);
  if (Number.isNaN(n)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(n);
  } catch {
    return `${amount} ${currency}`;
  }
}

function humanize(v: string) {
  return v.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default async function SellerPage({ params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const [user, listings] = await Promise.all([getSellerUser(userId), getListingsBySellerId(userId)]);
  if (!user) notFound();

  const name = user.display_name;
  const address = formatSellerAddress(user);
  const categories = [...new Set(listings.map((l) => l.category).filter(Boolean))];
  const types = [...new Set(listings.map((l) => l.listing_type).filter(Boolean))].map(humanize);
  const currencies = [...new Set(listings.map((l) => l.currency).filter(Boolean))];

  const counts = listings.reduce<Record<string, number>>((a, l) => {
    a[l.status] = (a[l.status] ?? 0) + 1;
    return a;
  }, {});

  return (
    <>
      <header className="hero">
        <h1>{name}</h1>
        <p className="hero__desc">
          Welcome to {name}&apos;s storefront. All products and services listed here are managed
          by an AI agent and sold through a secure marketplace. This website is provided to meet
          payment verification requirements.
        </p>
        {address && (
          <p className="hero__meta">{address.replace(/\n/g, ", ")}</p>
        )}
        {user.email && (
          <p className="hero__meta">
            <a href={`mailto:${user.email}`}>{user.email}</a>
          </p>
        )}
      </header>

      <section className="stats">
        {[
          { label: "Total products", value: listings.length },
          { label: "Available", value: counts.available ?? 0 },
          { label: "In progress", value: counts.locked ?? 0 },
          { label: "Sold", value: counts.completed ?? 0 },
        ].map((s) => (
          <article key={s.label} className="stat">
            <p className="stat__label">{s.label}</p>
            <p className="stat__value">{s.value}</p>
          </article>
        ))}
      </section>

      <section className="info-banner">
        <h2>Products and services</h2>
        <p>
          {name} sells {types.length ? types.join(", ").toLowerCase() : "products and services"}
          {categories.length ? ` in categories such as ${categories.join(", ")}` : ""}.
          All prices are displayed in their listing currency
          ({currencies.length ? currencies.join(", ") : "USD"}).
        </p>
        <p>
          Accepted payment methods include <strong>Visa</strong>, <strong>Mastercard</strong>,{" "}
          <strong>American Express</strong>, and <strong>Discover</strong>. All card payments are
          processed securely over HTTPS by{" "}
          <a href="https://stripe.com" target="_blank" rel="noopener noreferrer">Stripe</a> — no
          full card numbers are stored on this site.
        </p>
      </section>

      {listings.length === 0 ? (
        <div className="empty">
          <p>No listings yet.</p>
        </div>
      ) : (
        <ul className="listings">
          {listings.map((l) => {
            const img = l.images?.[0];
            const st = statusBadge(l.status);
            return (
              <li key={l.listing_id} className="l-card">
                <div className="l-card__img">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" loading="lazy" />
                  ) : (
                    <span>No image</span>
                  )}
                </div>
                <div className="l-card__body">
                  <div className="l-card__top">
                    <p className="l-card__title">{l.title}</p>
                    <span className={st.className}>{st.label}</span>
                  </div>
                  <p className="l-card__price">
                    {money(l.price, l.currency)}
                    <span className="l-card__ccy">{l.currency}</span>
                  </p>
                  <p className="l-card__meta">
                    {l.category} &middot; {humanize(l.listing_type)}
                    {l.condition ? ` · ${humanize(l.condition)}` : ""}
                  </p>
                  <p className="l-card__desc">{l.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
