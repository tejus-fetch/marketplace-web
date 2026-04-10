"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SellerNav({ userId }: { userId: string }) {
  const pathname = usePathname();
  const base = `/${userId}`;

  const items = [
    { href: base, label: "Products" },
    { href: `${base}/contact`, label: "Contact" },
    { href: `${base}/refund-policy`, label: "Returns" },
    { href: `${base}/terms`, label: "Terms" },
    { href: `${base}/privacy`, label: "Privacy" },
  ];

  return (
    <nav className="nav" aria-label="Pages">
      {items.map((item) => {
        const active =
          item.href === base
            ? pathname === base || pathname === `${base}/`
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} data-active={active}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
