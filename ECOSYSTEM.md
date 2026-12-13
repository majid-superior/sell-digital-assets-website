# Sell Digital Assets (AssetDrop) — Platform Ecosystem Architecture Guide

> **Ecosystem**: AssetDrop / Sell Digital Assets Multi-Portal Digital Goods Platform  
> **Code Repositories**:  
> 1. `sell-digital-assets-api` (Backend REST API, Payments, Storage & Analytics Engine — Port `5000`)  
> 2. `sell-digital-assets-website` (Public Marketplace, Buyer Portal & Seller Studio — Port `5173`)  
> 3. `sell-digital-assets-admin` (Operational Platform Admin Console — Port `5174`)  
> **Local Storage Vault**: `sell-digital-assets-storage` (`public/` showcase previews & `vault/` private deliverables in local development)

---

## 1. System Ecosystem Topology

The platform consists of three decoupled application repositories operating against a unified PostgreSQL 16+ database (42 tables, 5 views), synchronized Material 3 design tokens, pluggable object storage, multi-gateway payments, and privacy-first telemetry:

```mermaid
graph TB
    subgraph "Client Portals (Vercel Edge Network)"
        WebClient["sell-digital-assets-website<br/>React 19.3 + Vite 8 + React Router v7 + TanStack Query v5<br/>Marketplace, Buyer Dashboard & Seller Studio — Port 5173"]
        AdminClient["sell-digital-assets-admin<br/>React 19.2 + Vite 8 + In-Memory SWR<br/>Observability, Moderation, Finance & Governance — Port 5174"]
    end

    subgraph "Backend Engine (Render Web Service)"
        API["sell-digital-assets-api<br/>Node.js 22+ + Express 5 + TypeScript 7 ESM<br/>14 Domain Modules — Port 5000"]
    end

    subgraph "Persistence & Infrastructure"
        PG[("PostgreSQL 16+<br/>Extensions: citext, pgcrypto, uuid-ossp, pg_trgm<br/>42 Tables & 5 Views")]
        Storage["Object Storage<br/>Local Disk (sell-digital-assets-storage) / S3 / Cloudflare R2 / Supabase"]
        Gateways["Payment Gateways<br/>Stripe Checkout, PayPal Orders v2 & Manual Bank"]
        SMTP["Transactional Email<br/>Nodemailer SMTP (+ In-App Fallback)"]
    end

    WebClient -->|"Catalog, Storefronts, Checkout, Buyer/Seller Portals, Telemetry"| API
    AdminClient -->|"Analytics, Moderation, Orders/Refunds/Payouts, Config, Logs"| API
    Gateways -->|"Signed Raw-Body Webhooks"| API
    API -->|"Pooled SQL (pg) + Resilient DNS/SSL"| PG
    API -->|"Presigned / Signed Streams & Watermarking"| Storage
    API -->|"Checkout Sessions & Refunds"| Gateways
    API -->|"Store Team Invitations"| SMTP
```

---

## 2. Port Allocation & Local Development Matrix

| Service | Technology | Local Port | Default URL | Ecosystem Role |
| :--- | :--- | :--- | :--- | :--- |
| **API** | Express 5 / Node.js 22+ / TS 7 | `5000` | `http://localhost:5000` | Authoritative REST API (`/api/v1/*`), PostgreSQL engine, payments & webhooks, storage streaming, dynamic CSS (`/theme/theme.css`), SSR status dashboard (`/`), protected Swagger UI (`/doc`) |
| **Website** | React 19.3 / Vite 8 / Router v7 / Query v5 | `5173` | `http://localhost:5173` | Public marketplace, 14-section dynamic landing page, catalog explore, custom seller storefronts (`/:sellerUrl`), multi-gateway checkout, Buyer Dashboard, Seller Studio & team RBAC, privacy-first telemetry |
| **Admin** | React 19.2 / Vite 8 / SWR Cache | `5174` | `http://localhost:5174` | Superadmin console: 7-tab Analytics, asset moderation & curation, categories, users & journey modal, Finance (Orders, Refunds, Payouts, Payment Gateways), Hero & Banners, Commerce & Policy Settings, Branding, Appearance, Audit Logs |
| **Local Storage** | Local Filesystem (`LOCAL_STORAGE_PATH`) | — | `C:\GH\sell-digital-assets-storage` | Local offline storage split into `public/` (10 MB previews) and `vault/` (500 MB private deliverables) |

---

## 3. Cross-Repository Data Contracts & Flows

### A. Authentication, Multi-Store Collaboration & RBAC
* **Unified Dual-Token JWT Standard**: Both portals authenticate via `sell-digital-assets-api` (`/api/v1/auth/signin`, `/signup`, `/refresh`, `/signout`, `/me`) with dynamically configurable token TTLs (`organizations.system_settings`: default 15m access, 7d refresh, 30d Remember Me) and PostgreSQL JTI revocation (`revoked_tokens`).
* **Dual Storage & Concurrency Mutex**: Remember Me stores tokens in `localStorage`; unchecked sessions use `sessionStorage`. Both frontends deduplicate concurrent token renewals via in-flight refresh mutexes.
* **Two-Tier Account Architecture**:
  * `users` (Platform Scope): `ADMIN` (1), `SELLER` (2), `BUYER` (3). Buyers can upgrade to Sellers via `POST /api/v1/auth/become-seller`.
  * `seller_members` (Store Scope): Collaborators bound to a seller store with roles `MANAGER` (4), `USER` (5), `ANALYST` (6) and 16 granular permissions (`permissions`, `role_default_permissions`, `seller_role_permissions`).
* **Store Invitations & Workspace Switching**: Sellers invite collaborators via `/api/v1/seller/users` (delivering SMTP email + in-app notification). Recipients accept via `/accept-invite` (`AcceptInvitePage`) or dashboard notifications and switch active workspaces via `POST /api/v1/auth/switch-store`.

### B. Organization Branding, Commerce Policies & Dynamic Currencies
* The protected singleton `organizations` row (`id = 1`, guarded by `no_delete_organizations` and `trg_prevent_truncate_organizations`) stores platform identity, legal entity, logos, favicon, address, social links, default currency, `platform_fee_percent`, `payout_minimum`, homepage `bottom-banner` configuration, and `system_settings` JSONB (session idle timeouts, token TTLs, login lockout limits, password rules, registration/verification toggles, maintenance mode).
* Active global currencies (`PKR`, `USD`, `EUR`, `GBP`, `CAD`, `AUD`, `JPY`, `CNY`, `AED`, `SAR`) reside in `currencies` and are served via `GET /api/v1/organizations/currencies`.
* Changes made in `sell-digital-assets-admin` (**Branding**, **Commerce Settings**, **System Policies**, **Banner**) propagate across the website and API status pages in real time.

### C. Dynamic Theme & Material 3 Design Tokens Synchronization
* The unified `themes` table stores active color hex maps, semantic tokens, mode (`dark`/`light`), typography, and border radius.
* The API compiles and serves live CSS custom properties at `/theme/theme.css` and `/api/v1/theme/css`, plus JSON palettes at `/api/v1/theme/active`.
* Both frontends execute synchronous Zero-FOUC scripts in `index.html` and synchronize live theme edits committed from the Admin **Appearance** page.

### D. Catalog Taxonomy, Digital Asset Ingestion, Moderation & Storefronts
* **Taxonomy (`categories`)**: 296 seeded hierarchical categories protected by soft-delete rule `no_delete_categories` (`is_active = false`), administered in Admin **Categories** and consumed by Website `CategoryMegaMenu`, `CategoryGrid`, and `ExplorePage`.
* **Smart Upload & Watermarking**: Sellers upload deliverables and independent parallel thumbnails/screenshots in Website Seller Studio (`/dashboard/seller/upload`, `/dashboard/seller/assets/complete/:id`) via upload intents, chunked multipart uploads, presigned URLs, and `sharp` preview watermarking.
* **Moderation & Curation**: Submitted assets enter Admin **Assets** review queue (with live sidebar pending count badge) for `approve`, `reject`, or `needs_update` decisions, and Admin **Curation** toggles featured/curated homepage placements.
* **Custom Storefronts (`seller_storefronts`)**: Sellers configure vanity slugs (`/:sellerUrl`), banners, descriptions, and featured items, discovered via `/api/v1/catalog/storefronts/featured` and `SellerStorefrontPage`.

### E. Multi-Gateway Commerce, Coupons, Licensing, Downloads & Payouts
* **Checkout & Payments**: Buyers purchase digital assets on Website (`CheckoutModal`) through Admin-enabled gateways (**Stripe Checkout**, **PayPal Orders v2**, or **Manual Bank Transfer** configured in Admin **Commerce Settings**). Stripe and PayPal webhooks verify raw-body HMAC signatures idempotently (`payment_webhook_events`); manual bank transfers are approved/rejected in Admin **Orders**.
* **Authoritative Pricing & Coupons**: Seller percentage coupons (`1%–90%`, managed in Website `SellerCouponsPage`) are validated and redeemed atomically on the backend (`coupons`, `coupon_redemptions`). Platform commission uses per-seller `custom_platform_fee_percent` or `organizations.platform_fee_percent`.
* **Licensing & Downloads**: Paid orders issue cryptographic license keys (`licenses`, `license_activations`) and time-limited signed download links (`download_audits`), accessible in Website Buyer Dashboard (`/dashboard/buyer/library/downloads`, `/keys`, `/orders`, `/invoices`, `/payments`).
* **Refunds & Creator Payouts**: Buyers request refunds in Website `BuyerRefundsPage` and Admins resolve them in Admin **Refunds**. Sellers manage earnings and payout profiles in Website `SellerSalesPage`, `SellerPayoutsPage`, `SellerPayoutSettingsPage`, and Admins process disbursements in Admin **Payouts**.

### F. Privacy-First Telemetry, Analytics & Centralized Audit Logs
* **Telemetry Pipeline**: Website `TelemetryProvider` (respecting `CookieConsentBanner` opt-in/essential-only choice) batches page views, dwell heartbeats, scroll depths, searches, cart actions, and storefront views to `POST /api/v1/analytics/events/batch` (with `navigator.sendBeacon` flush on unload).
* **Admin Intelligence**: Admin **Analytics** renders 7 live intelligence views (**Revenue**, **Supply**, **Search**, **Behavior**, **Retention**, **Marketing**, **Growth**) plus CSV exports, and Admin **Users** surfaces per-user timelines via `UserJourneyModal`.
* **Audit Logging**: API security, auth, admin, system, and error events write asynchronously to `audit_logs`, searchable with retention cleanup in Admin **Logs**.

---

## 4. Local Development Orchestration Runbook

> [!IMPORTANT]
> **Strict Localhost Database Isolation:** All three projects in local development (`npm run dev`) and automated tests (`npm test`) MUST run exclusively against the local PostgreSQL instance (`LOCAL_DATABASE_URL`) and local API (`http://localhost:5000`).

### Step 1: Initialize Local PostgreSQL Schema & Seeds
```powershell
cd c:\GH\sell-digital-assets-api
npm install
npm run db:reset
# Optional local sample accounts & assets:
npm run db:user
npm run db:assets
```

### Step 2: Run All Three Applications Simultaneously

```powershell
# Terminal 1 — Backend API (Port 5000 | Status: / | Protected Swagger: /doc)
cd c:\GH\sell-digital-assets-api
npm run dev

# Terminal 2 — Marketplace Website & Seller Studio (Port 5173)
cd c:\GH\sell-digital-assets-website
npm install
npm run dev

# Terminal 3 — Operational Admin Console (Port 5174)
cd c:\GH\sell-digital-assets-admin
npm install
npm run dev
```

### Step 3: Verification Commands Across All Three Projects
```powershell
# API
cd c:\GH\sell-digital-assets-api; npx tsc --noEmit; npm test

# Admin Console
cd c:\GH\sell-digital-assets-admin; npx tsc -b; npm run lint; npm test

# Marketplace Website
cd c:\GH\sell-digital-assets-website; npx tsc -b; npm run lint; npm test
```

---

## 5. Production Deployment Topology

```mermaid
flowchart LR
    subgraph Vercel ["Vercel Edge Network (SPA Rewrites)"]
        WebSite["Marketplace & Seller Studio<br/>https://assetdrop.com"]
        AdminSite["Admin Console<br/>https://admin.assetdrop.com"]
    end

    subgraph Render ["Render Cloud Platform"]
        APIInstance["Express 5 API Service<br/>https://api.assetdrop.com"]
    end

    subgraph CloudInfra ["Managed Data, Storage & External Services"]
        PostgreSQL[("Managed PostgreSQL 16+<br/>Supabase / Render (SSL)")]
        ObjectStorage["Cloud Object Storage<br/>Cloudflare R2 / Supabase S3"]
        PaymentProviders["Stripe & PayPal<br/>Checkout + Raw-Body Webhooks"]
        EmailService["SMTP Provider<br/>SendPulse / Brevo / Resend"]
    end

    WebSite -->|CORS Allowed Origin| APIInstance
    AdminSite -->|CORS Allowed Origin| APIInstance
    APIInstance --> PostgreSQL
    APIInstance --> ObjectStorage
    APIInstance <--> PaymentProviders
    APIInstance --> EmailService
```

* **Backend CORS Configuration**: `ALLOWED_ORIGINS` in `sell-digital-assets-api` must include all active production frontend origins:
  ```env
  ALLOWED_ORIGINS=https://assetdrop.com,https://admin.assetdrop.com,http://localhost:5173,http://localhost:5174
  ```
* **Direct IP Defense & HTTPS**: In production, `ipGuardMiddleware` blocks direct IP requests and enforces HTTPS redirects on verified hostnames.
* **Protected Docs in Production**: Swagger UI (`/doc`) and `/openapi.json` remain locked behind live PostgreSQL administrator authentication.
