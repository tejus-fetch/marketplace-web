import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SellerShell } from "@/components/SellerShell";
import { getSellerUser } from "@/lib/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Props = { children: React.ReactNode; params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  if (!userId || userId.length > 256) return { title: "Seller" };
  const user = await getSellerUser(userId);
  const name = user?.display_name ?? userId;
  return {
    title: name,
    description: `Listings and policies for ${name}`,
  };
}

export default async function SellerLayout({ children, params }: Props) {
  const { userId } = await params;
  if (!userId || userId.length > 256) notFound();

  const user = await getSellerUser(userId);
  if (!user) notFound();

  return (
    <SellerShell userId={userId} user={user}>
      {children}
    </SellerShell>
  );
}
