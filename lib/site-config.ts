/** Minimal site-wide labels (root metadata only; seller pages use DB). */
export const siteConfig = {
  siteTitle: process.env.NEXT_PUBLIC_SITE_TITLE ?? "Seller showcase",
};

export function getMarketplaceAgentProfileUrl(): string {
  const url = process.env.MARKETPLACE_AGENT_PROFILE_URL?.trim();
  if (!url) {
    throw new Error(
      "MARKETPLACE_AGENT_PROFILE_URL is not set. Add it to .env (e.g. your Agentverse profile URL).",
    );
  }
  return url;
}
