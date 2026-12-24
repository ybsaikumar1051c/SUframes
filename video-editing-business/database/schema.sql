-- =====================================================================
-- Video Editing Business - PostgreSQL schema (Neon compatible)
-- Source of truth for all tables. Idempotent: safe to run repeatedly.
-- =====================================================================

-- Shared trigger to keep updated_at fresh
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- admins
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
    id                   SERIAL PRIMARY KEY,
    email                VARCHAR(255) NOT NULL UNIQUE,
    password_hash        VARCHAR(255) NOT NULL,
    name                 VARCHAR(120) NOT NULL DEFAULT 'Admin',
    phone                VARCHAR(40),
    avatar_url           TEXT,
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    token_version        INTEGER NOT NULL DEFAULT 0,      -- bump to invalidate all JWTs (logout / password change)
    reset_token_hash     VARCHAR(255),
    reset_token_expires  TIMESTAMPTZ,
    last_login_at        TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT admins_email_lower CHECK (email = LOWER(email))
);

-- ---------------------------------------------------------------------
-- website_settings  (key/value, value is JSONB)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS website_settings (
    key         VARCHAR(100) PRIMARY KEY,
    value       JSONB,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- social_links
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS social_links (
    id          SERIAL PRIMARY KEY,
    platform    VARCHAR(50)  NOT NULL,          -- instagram | youtube | facebook | twitter | linkedin | website | other
    label       VARCHAR(100) NOT NULL,
    url         TEXT         NOT NULL,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_social_links_sort ON social_links (sort_order);

-- ---------------------------------------------------------------------
-- services
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
    id                 SERIAL PRIMARY KEY,
    title              VARCHAR(150) NOT NULL,
    slug               VARCHAR(160) NOT NULL UNIQUE,
    short_description  VARCHAR(300) NOT NULL DEFAULT '',
    description        TEXT         NOT NULL DEFAULT '',
    icon               VARCHAR(60)  NOT NULL DEFAULT 'Film',   -- lucide-react icon name
    image_url          TEXT,
    starting_price     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (starting_price >= 0),
    currency           VARCHAR(10)  NOT NULL DEFAULT 'INR',
    delivery_time      VARCHAR(80),                           -- e.g. "24-48 hours"
    features           JSONB        NOT NULL DEFAULT '[]'::jsonb,   -- array of strings
    sort_order         INTEGER      NOT NULL DEFAULT 0,
    is_active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_services_active_sort ON services (is_active, sort_order);

-- ---------------------------------------------------------------------
-- pricing_packages
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pricing_packages (
    id                 SERIAL PRIMARY KEY,
    service_id         INTEGER REFERENCES services(id) ON DELETE SET NULL,
    group_name         VARCHAR(150) NOT NULL,                 -- pricing tab / group, e.g. "Instagram Reel Editing"
    name               VARCHAR(100) NOT NULL,                 -- e.g. "Basic", "Standard", "Premium"
    description        TEXT         NOT NULL DEFAULT '',
    price              NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    discount_percent   NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
    currency           VARCHAR(10)  NOT NULL DEFAULT 'INR',
    is_starting_price  BOOLEAN      NOT NULL DEFAULT FALSE,   -- render as "Starting at"
    features           JSONB        NOT NULL DEFAULT '[]'::jsonb,   -- array of strings
    delivery_time      VARCHAR(80),
    revisions          VARCHAR(80),                           -- e.g. "2 revisions", "Unlimited"
    note               TEXT,                                  -- custom pricing note
    is_popular         BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active          BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order         INTEGER      NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_pricing_service ON pricing_packages (service_id);
CREATE INDEX IF NOT EXISTS idx_pricing_group_sort ON pricing_packages (group_name, sort_order);
CREATE INDEX IF NOT EXISTS idx_pricing_active ON pricing_packages (is_active);

-- ---------------------------------------------------------------------
-- video_categories
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS video_categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    slug        VARCHAR(110) NOT NULL UNIQUE,
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- portfolio_videos
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS portfolio_videos (
    id                  SERIAL PRIMARY KEY,
    title               VARCHAR(200) NOT NULL,
    description         TEXT         NOT NULL DEFAULT '',
    category_id         INTEGER REFERENCES video_categories(id) ON DELETE SET NULL,
    video_url           TEXT         NOT NULL,
    video_public_id     VARCHAR(255),          -- Cloudinary public id or local file key
    thumbnail_url       TEXT,
    thumbnail_public_id VARCHAR(255),
    duration_seconds    INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    aspect_ratio        VARCHAR(10) NOT NULL DEFAULT '16:9',   -- '16:9' | '9:16' | '1:1' | '4:5'
    is_featured         BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order          INTEGER      NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_portfolio_category ON portfolio_videos (category_id);
CREATE INDEX IF NOT EXISTS idx_portfolio_active_sort ON portfolio_videos (is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_portfolio_featured ON portfolio_videos (is_featured);

-- ---------------------------------------------------------------------
-- enquiries
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enquiries (
    id                 SERIAL PRIMARY KEY,
    name               VARCHAR(120) NOT NULL,
    email              VARCHAR(255) NOT NULL,
    whatsapp           VARCHAR(40)  NOT NULL,
    service_id         INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name       VARCHAR(150),                  -- snapshot of service title at submission time
    video_duration     VARCHAR(80),
    requirements       TEXT         NOT NULL,
    reference_url      TEXT,
    expected_delivery  DATE,
    attachments        JSONB        NOT NULL DEFAULT '[]'::jsonb,  -- [{url, public_id, name, resource_type}]
    status             VARCHAR(30)  NOT NULL DEFAULT 'new'
                       CHECK (status IN ('new','contacted','quotation_sent','in_progress','completed','cancelled')),
    admin_notes        TEXT,
    ip_address         VARCHAR(64),
    tracking_code      VARCHAR(20)  NOT NULL UNIQUE,   -- shown to customer, e.g. "SUF-7K3P9Q"
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries (status);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_email ON enquiries (email);
-- Optional amount the customer is willing to pay (their counter-offer to the listed price).
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS budget NUMERIC(12,2) CHECK (budget IS NULL OR budget >= 0);

-- ---------------------------------------------------------------------
-- orders
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
    id                 SERIAL PRIMARY KEY,
    enquiry_id         INTEGER REFERENCES enquiries(id) ON DELETE SET NULL,
    customer_name      VARCHAR(120) NOT NULL,
    customer_email     VARCHAR(255),
    customer_whatsapp  VARCHAR(40),
    service_id         INTEGER REFERENCES services(id) ON DELETE SET NULL,
    service_name       VARCHAR(150),
    agreed_amount      NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (agreed_amount >= 0),
    advance_paid       NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (advance_paid >= 0),
    remaining_amount   NUMERIC(12,2) GENERATED ALWAYS AS (agreed_amount - advance_paid) STORED,
    currency           VARCHAR(10)  NOT NULL DEFAULT 'INR',
    deadline           DATE,
    status             VARCHAR(30)  NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','in_progress','review','revision','completed','delivered','cancelled')),
    delivery_link      TEXT,
    admin_notes        TEXT,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT orders_advance_le_agreed CHECK (advance_paid <= agreed_amount)
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_deadline ON orders (deadline);
CREATE INDEX IF NOT EXISTS idx_orders_enquiry ON orders (enquiry_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at DESC);

-- ---------------------------------------------------------------------
-- order_status_history
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_status_history (
    id          SERIAL PRIMARY KEY,
    order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    old_status  VARCHAR(30),
    new_status  VARCHAR(30) NOT NULL,
    note        TEXT,
    changed_by  INTEGER REFERENCES admins(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history (order_id, created_at DESC);

-- ---------------------------------------------------------------------
-- testimonials
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS testimonials (
    id              SERIAL PRIMARY KEY,
    customer_name   VARCHAR(120) NOT NULL,
    customer_role   VARCHAR(150),                 -- e.g. "YouTuber, 250K subscribers"
    avatar_url      TEXT,
    rating          SMALLINT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
    review          TEXT     NOT NULL,
    is_featured     BOOLEAN  NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN  NOT NULL DEFAULT TRUE,
    sort_order      INTEGER  NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_testimonials_active_sort ON testimonials (is_active, sort_order);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['admins','website_settings','social_links','services','pricing_packages',
                             'video_categories','portfolio_videos','enquiries','orders','testimonials']
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$s', t);
        EXECUTE format('CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$s
                        FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
    END LOOP;
END $$;
