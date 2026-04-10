import Link from "next/link";
import type { SellerUser } from "@/lib/users";
import { formatSellerAddress } from "@/lib/users";
import { SellerNav } from "./SellerNav";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function SellerShell({
  userId,
  user,
  children,
}: {
  userId: string;
  user: SellerUser;
  children: React.ReactNode;
}) {
  const name = user.display_name;
  const address = formatSellerAddress(user);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__inner">
          <Link href={`/${userId}`} className="brand">
            <span className="brand__avatar" aria-hidden>
              {initials(name)}
            </span>
            <span className="brand__name">{name}</span>
          </Link>
          <SellerNav userId={userId} />
        </div>
      </header>

      <main className="main-content">{children}</main>

      <footer className="foot">
        <div className="foot__inner">
          <nav>
            <Link href={`/${userId}`}>Products</Link>
            <Link href={`/${userId}/contact`}>Contact</Link>
            <Link href={`/${userId}/refund-policy`}>Returns & refunds</Link>
            <Link href={`/${userId}/terms`}>Terms</Link>
            <Link href={`/${userId}/privacy`}>Privacy</Link>
          </nav>
          <p style={{ margin: 0 }}>
            &copy; {new Date().getFullYear()} {name}
            {address ? ` · ${address.replace(/\n/g, ", ")}` : ""}
          </p>
        </div>
      </footer>
    </div>
  );
}
