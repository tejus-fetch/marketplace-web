import Link from "next/link";

export default function NotFound() {
  return (
    <div className="not-found">
      <p className="not-found__code">404</p>
      <h2>Page not found</h2>
      <p>
        The seller or page you&apos;re looking for doesn&apos;t exist. The link may be outdated
        or the seller ID may be incorrect.
      </p>
      <Link href="/" className="not-found__link">
        Back to marketplace
      </Link>
    </div>
  );
}
