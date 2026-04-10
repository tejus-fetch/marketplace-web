import { cache } from "react";
import { getSql } from "./db";

export type SellerUser = {
  user_id: string;
  display_name: string;
  email: string | null;
  address_street: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
  address_country: string | null;
};

async function fetchSellerUser(userId: string): Promise<SellerUser | null> {
  const sql = getSql();
  const rows = await sql<SellerUser[]>`
    SELECT
      user_id,
      display_name,
      email,
      address_street,
      address_city,
      address_state,
      address_zip,
      address_country
    FROM users
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** Deduped per request (layout + pages). */
export const getSellerUser = cache(fetchSellerUser);

export function formatSellerAddress(u: SellerUser | null): string | null {
  if (!u) return null;
  const parts = [
    u.address_street,
    [u.address_city, u.address_state].filter(Boolean).join(", ") || null,
    u.address_zip,
    u.address_country,
  ].filter(Boolean);
  const line = parts.join("\n");
  return line.length ? line : null;
}

export async function getUserDisplayName(userId: string): Promise<string | null> {
  const u = await getSellerUser(userId);
  return u?.display_name ?? null;
}
