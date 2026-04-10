CREATE EXTENSION IF NOT EXISTS postgis;

-- ─────────────────────────────────────────────────────────
-- USERS  (all buyers and sellers — no payment data here)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    user_id          TEXT PRIMARY KEY,
    display_name     TEXT NOT NULL,
    email            TEXT,
    address_street   TEXT,
    address_city     TEXT,
    address_state    TEXT,
    address_zip      TEXT,
    address_country  TEXT,
    location         GEOGRAPHY(Point, 4326),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- SELLER ACCOUNTS  (created lazily on first listing)
--
-- seller_id = user_id for simplicity (1:1 mapping).
-- Contains all Stripe Connect data, earnings tracking,
-- and debt ledger totals.
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS seller_accounts (
    seller_id              TEXT PRIMARY KEY,
    user_id                TEXT NOT NULL UNIQUE REFERENCES users(user_id),
    stripe_account_id      TEXT,
    onboarding_complete    BOOLEAN NOT NULL DEFAULT FALSE,
    charges_enabled        BOOLEAN NOT NULL DEFAULT FALSE,
    transfers_active       BOOLEAN NOT NULL DEFAULT FALSE,
    pending_earnings_cents INTEGER NOT NULL DEFAULT 0,
    earnings_count         INTEGER NOT NULL DEFAULT 0,
    seller_debt_cents      INTEGER NOT NULL DEFAULT 0,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- LISTINGS
--
-- status values:
--   available  → visible in search, editable, deletable
--   locked     → active offer in progress; hidden; not editable/deletable
--   completed  → sold, permanently closed
--   deleted    → soft-deleted (only from available)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listings (
    listing_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id       TEXT NOT NULL REFERENCES seller_accounts(seller_id),
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    listing_type    TEXT NOT NULL CHECK (listing_type IN ('physical_good', 'digital_asset', 'service')),
    category        TEXT NOT NULL,
    tags            TEXT[]   DEFAULT '{}',
    condition       TEXT     CHECK (condition IN ('new', 'like_new', 'good', 'fair', 'poor')),
    price           NUMERIC(12, 2) NOT NULL,
    currency        TEXT NOT NULL DEFAULT 'USD',
    images          TEXT[]   DEFAULT '{}',
    metadata        JSONB    DEFAULT '{}',
    status          TEXT NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available', 'locked', 'completed', 'deleted')),
    active_offer_id UUID,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- OFFERS
--
-- One active offer per listing at a time
-- (enforced by listing.status = 'locked' + active_offer_id).
--
-- status values:
--   initialized        → offer row created, checkout being built
--   pending            → buyer completed checkout, payment authorized
--   declined_by_seller → seller rejected; listing unlocks
--   declined_by_buyer  → buyer cancelled before seller acted
--   payment_failed     → Stripe checkout failed or expired
--   accepted           → seller accepted; payment captured; order created
--   completed          → OTP verified; transaction done
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS offers (
    offer_id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id          UUID NOT NULL REFERENCES listings(listing_id),
    buyer_id            TEXT NOT NULL REFERENCES users(user_id),
    message             TEXT,
    status              TEXT NOT NULL DEFAULT 'initialized'
                        CHECK (status IN (
                            'initialized', 'pending',
                            'declined_by_seller', 'declined_by_buyer',
                            'payment_failed', 'accepted', 'completed'
                        )),
    decline_reason      TEXT,
    confirmation_code   TEXT,
    price_at_offer      NUMERIC(12, 2),
    amount_cents        INTEGER,
    checkout_session_id TEXT,
    payment_intent_id   TEXT,
    payment_strategy    TEXT,
    ui_mode             TEXT,
    publishable_key     TEXT,
    client_secret       TEXT,
    product_name        TEXT,
    product_description TEXT,
    currency            TEXT,
    lock_expires_at     TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Back-reference from listings to active offer (idempotent)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_listings_active_offer'
    ) THEN
        ALTER TABLE listings
            ADD CONSTRAINT fk_listings_active_offer
            FOREIGN KEY (active_offer_id) REFERENCES offers(offer_id);
    END IF;
END
$$;

-- ─────────────────────────────────────────────────────────
-- ORDERS
--
-- Created when an offer is accepted (payment captured).
-- Tracks post-capture lifecycle only.
--
-- status values:
--   captured    → payment captured to platform
--   transferred → funds sent to seller after OTP
--   cancelled   → cancelled (see cancel_initiated_by)
--   refunded    → refunded after capture
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
    order_id            TEXT PRIMARY KEY,
    offer_id            UUID NOT NULL REFERENCES offers(offer_id),
    seller_id           TEXT NOT NULL REFERENCES seller_accounts(seller_id),
    amount_cents        INTEGER NOT NULL,
    currency            TEXT NOT NULL DEFAULT 'USD',
    fee_cents           INTEGER NOT NULL DEFAULT 0,
    payment_intent_id   TEXT,
    transfer_id         TEXT,
    payment_strategy    TEXT,
    capture_method      TEXT NOT NULL DEFAULT 'manual',
    status              TEXT NOT NULL DEFAULT 'captured'
                        CHECK (status IN (
                            'captured', 'transferred', 'cancelled', 'refunded'
                        )),
    cancel_initiated_by TEXT,
    cancel_reason       TEXT,
    refund_id           TEXT,
    refund_amount_cents INTEGER,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- EXCHANGES  (message/event log per session)
--
-- direction values:
--   sent     → message originated from this peer
--   received → message arrived at this peer
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS exchanges (
    exchange_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id   TEXT NOT NULL,
    peer         TEXT NOT NULL,
    message_id   TEXT,
    direction    TEXT NOT NULL CHECK (direction IN ('sent', 'received')),
    protocol     TEXT NOT NULL,
    type         TEXT NOT NULL,
    content      TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Existing deployments created before ``message_id`` (idempotent)
ALTER TABLE exchanges ADD COLUMN IF NOT EXISTS message_id TEXT;

-- ─────────────────────────────────────────────────────────
-- SELLER LOG  (append-only ledger; keyed on seller_id)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS seller_log (
    log_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id      TEXT NOT NULL REFERENCES seller_accounts(seller_id),
    event_type     TEXT NOT NULL,
    amount_cents   INTEGER,
    currency       TEXT DEFAULT 'USD',
    reference_id   TEXT,
    reference_type TEXT,
    metadata       JSONB DEFAULT '{}',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- BUYER LOG  (append-only ledger; keyed on user_id)
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS buyer_log (
    log_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        TEXT NOT NULL REFERENCES users(user_id),
    event_type     TEXT NOT NULL,
    amount_cents   INTEGER,
    currency       TEXT DEFAULT 'USD',
    reference_id   TEXT,
    reference_type TEXT,
    metadata       JSONB DEFAULT '{}',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────────────────

-- listings: search only hits 'available' rows
CREATE INDEX IF NOT EXISTS idx_listings_search
    ON listings (category, price, status)
    WHERE status = 'available';

CREATE INDEX IF NOT EXISTS idx_listings_seller   ON listings (seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_tags     ON listings USING GIN (tags);

-- offers
CREATE INDEX IF NOT EXISTS idx_offers_listing    ON offers (listing_id);
CREATE INDEX IF NOT EXISTS idx_offers_buyer      ON offers (buyer_id, status);
CREATE INDEX IF NOT EXISTS idx_offers_expiry
    ON offers (lock_expires_at)
    WHERE status = 'initialized';

-- orders
CREATE INDEX IF NOT EXISTS idx_orders_offer      ON orders (offer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller     ON orders (seller_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_status     ON orders (status, created_at);

-- exchanges
CREATE INDEX IF NOT EXISTS idx_exchanges_session ON exchanges (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exchanges_peer    ON exchanges (peer, created_at DESC);
-- Dedupe when ``message_id`` is set (NULL rows are not covered — multiple NULLs allowed)
CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_message_dedupe
    ON exchanges (session_id, peer, message_id)
    WHERE message_id IS NOT NULL;

-- logs (time-series queries)
CREATE INDEX IF NOT EXISTS idx_seller_log_seller ON seller_log (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_log_user    ON buyer_log (user_id, created_at DESC);