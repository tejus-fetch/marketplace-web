import { cache } from "react";
import { getSql } from "./db";

export type ListingRow = {
  listing_id: string;
  seller_id: string;
  title: string;
  description: string;
  listing_type: string;
  category: string;
  tags: string[] | null;
  condition: string | null;
  price: string;
  currency: string;
  images: string[] | null;
  status: string;
  created_at: Date;
};

async function fetchListingsBySellerId(sellerId: string): Promise<ListingRow[]> {
  const sql = getSql();
  const rows = await sql<ListingRow[]>`
    SELECT
      listing_id::text,
      seller_id,
      title,
      description,
      listing_type,
      category,
      tags,
      condition,
      price::text,
      currency,
      images,
      status,
      created_at
    FROM listings
    WHERE seller_id = ${sellerId}
    ORDER BY created_at DESC
  `;
  return [...rows];
}

export const getListingsBySellerId = cache(fetchListingsBySellerId);
