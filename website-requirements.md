# Marketplace Website Requirements for Stripe Verification

This document lists everything the marketplace website must contain to pass Stripe's
URL verification for connected accounts (`business_profile.url`).

Sources:
- https://docs.stripe.com/get-started/checklist/website
- https://docs.stripe.com/connect/handling-api-verification#url-verification
- Card network rules (Visa, Mastercard, Amex, Discover)

---

## Why a website is required

Stripe requires every connected account that requests the `card_payments` capability
to provide a working `business_profile.url`. The URL is verified automatically and
must point to a publicly accessible page that clearly describes the business.

For a marketplace like ours (where individual sellers don't have their own websites),
the platform provides the URL. All connected accounts will be prefilled with the
same marketplace website URL via the API before onboarding begins.

---

## Required content

### 1. Business name and description

- The marketplace name must appear prominently.
- A clear description of what the marketplace does and what is sold
  (pre-owned goods, electronics, etc.).
- Stripe error if missing: `invalid_url_website_incomplete`

### 2. Product / service description

- Describe the types of goods and services available on the platform.
- Explain how transactions work (buyer pays, seller ships or meets in person,
  platform holds funds until delivery is confirmed).
- This must match the `business_profile.product_description` set on the Account.

### 3. Customer service contact information

- At least one direct contact method (email address, phone number, or live chat).
- Contact forms alone are not sufficient; a direct channel is required.
- Stripe error if missing: `invalid_url_website_incomplete_customer_service_details`

### 4. Refund policy

- Describe the conditions under which a buyer can receive a refund.
- Cover scenarios: item not received, item not as described, damaged in transit.
- State timeframes (e.g., "within 30 days of purchase").
- Stripe error if missing: `invalid_url_website_incomplete_refund_policy`

### 5. Return policy and process

- Describe the conditions under which buyers can return purchased goods.
- Explain the return process step by step (who pays return shipping, where to send, etc.).
- For in-person exchanges, explain how returns work at meetup.
- Stripe error if missing: `invalid_url_website_incomplete_return_policy`

### 6. Cancellation policy

- Describe when and how a buyer can cancel an order or subscription.
- Cover pre-payment, post-payment-pre-delivery, and post-delivery scenarios.
- Stripe error if missing: `invalid_url_website_incomplete_cancellation_policy`

### 7. Terms and conditions (Terms of Service)

- Cover acceptable use, prohibited items, account termination, liability limits.
- Stripe's own terms template is available under CC BY 4.0:
  https://stripe.com/stripe-shop/legal
- Stripe error if missing: `invalid_url_website_incomplete_terms_and_conditions`

### 8. Privacy policy

- Explain how customer data is collected, used, stored, and shared.
- Reference compliance with applicable privacy laws (CCPA, GDPR, etc.).
- Disclose that Stripe processes payment data (link to Stripe's privacy policy).

### 9. Legal / export restrictions (if applicable)

- If selling goods subject to restrictions (age-gated, region-restricted, etc.),
  disclose those restrictions clearly.
- Stripe error if missing: `invalid_url_website_incomplete_legal_restrictions`

### 10. Purchase currency

- Clearly display the currency for all prices (e.g., "USD", not just "$").
- Important for international buyers.

### 11. Business address

- Display a physical or mailing address if one exists.
- Adds credibility and is expected by card networks.

### 12. Accepted payment methods

- Show logos of accepted card brands (Visa, Mastercard, Amex, Discover).
- Reduces checkout friction and satisfies card network rules.

### 13. Promotion / discount terms (if applicable)

- If the marketplace runs promotions, discounts, or trials, clearly disclose
  the conditions, eligibility, and expiration.

### 14. Website security

- The site must be served over HTTPS.
- Must not be susceptible to card testing.
- Display a note that payment information is handled securely (Stripe handles PCI).

---

## Technical requirements

| Requirement | Detail |
| --- | --- |
| HTTPS | Mandatory. HTTP will fail verification. |
| Publicly accessible | No login wall, password protection, or geo-blocking on policy pages. |
| Not under construction | All pages must be complete. Placeholder or "coming soon" content will fail. |
| Reachable by Stripe | Stripe's verification bot must be able to crawl the URL. Do not block it via robots.txt or WAF. |
| URL format | Must be a valid URL (e.g., `https://marketplace.example.com`). |
| Not a generic URL | Cannot be a generic domain like `example.com` or `google.com`. Must be specific to the business. |
| Content matches account | Business information on the website must match the Stripe account details. |

---

## Stripe verification error codes (for reference)

If the website fails verification, Stripe returns one of these error codes on the
account's `requirements.errors` array:

| Error code | What it means |
| --- | --- |
| `invalid_url_denylisted` | URL matches a generic or unrelated business website. |
| `invalid_url_format` | URL is not formatted correctly. |
| `invalid_url_web_presence_detected` | Stripe detected the account sells online but no URL was provided. |
| `invalid_url_website_business_information_mismatch` | Website info doesn't match the Stripe account info. |
| `invalid_url_website_empty` | Website has no content. |
| `invalid_url_website_inaccessible` | Stripe cannot reach the URL. |
| `invalid_url_website_inaccessible_geoblocked` | URL is geo-blocked. |
| `invalid_url_website_inaccessible_password_protected` | URL is behind a login/password. |
| `invalid_url_website_incomplete` | Missing business name or product/service description. |
| `invalid_url_website_incomplete_cancellation_policy` | Missing cancellation policy. |
| `invalid_url_website_incomplete_customer_service_details` | Missing customer service contact info. |
| `invalid_url_website_incomplete_legal_restrictions` | Missing legal/export restriction disclosures. |
| `invalid_url_website_incomplete_refund_policy` | Missing refund policy. |
| `invalid_url_website_incomplete_return_policy` | Missing return policy. |
| `invalid_url_website_incomplete_terms_and_conditions` | Missing terms and conditions. |
| `invalid_url_website_incomplete_under_construction` | Website is still under construction. |
| `invalid_url_website_other` | Stripe cannot verify the business from the provided URL. |

---

## Recommended page structure

A single-page site is acceptable. Suggested sections:

```
/                       -- Home: marketplace name, description, how it works
/terms                  -- Terms and Conditions
/privacy                -- Privacy Policy
/refund-policy          -- Refund, Return, and Cancellation Policy
/contact                -- Customer Service contact details
```

Alternatively, all sections can live on one page with anchor links.

---

## Integration notes

Once the website is live, the URL should be:

1. Set as the `STRIPE_CONNECT_BUSINESS_URL` environment variable.
2. Prefilled on every connected account via `business_profile.url` at
   `Account.create` time and via `Account.modify` before `AccountLink.create`.
3. This removes the "business website" field from hosted onboarding entirely.
