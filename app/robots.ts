import type { MetadataRoute } from "next";

/** Allow crawlers (including Stripe verification) to read public policy pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
  };
}
