# Sell Digital Assets Marketplace — System Architecture & Technical Specifications

> **System**: Public Marketplace, Buyer Portal & Seller Studio (`sell-digital-assets-website`).  
> **Tech Stack**: React 19.3, TypeScript 6 (Strict Mode), Vite 8.3, Tailwind CSS v4.3, React Router v7.18, TanStack Query v5.103, React Hook Form 7, Zod 4, Sonner 2, Lucide React, Vitest 5.  
> **Deployment Target**: Vercel (Edge CDN + SPA Rewrites).

---

## 1. Architectural Overview

`sell-digital-assets-website` delivers three tightly integrated experiences inside a code-split React 19 Single Page Application: the **Public Marketplace & Custom Creator Storefronts**, the **Buyer Portal** (downloads, licenses, orders, invoices, payments, refunds), and the **Seller Studio** (smart asset uploads, storefront branding, coupons, sales, payouts, and dynamic multi-store RBAC team management).

```mermaid
graph TD
    User(["Visitor / Buyer / Seller / Store Member"]) --> WebApp["Marketplace Shell (App.tsx)"]

    subgraph "sell-digital-assets-website"
        WebApp --> ThemeEngine["ThemeProvider + Index Zero-FOUC Guard"]
        WebApp --> Telemetry["TelemetryProvider + CookieConsentBanner"]
        WebApp --> AuthEngine["AuthProvider (Watchdog + Refresh Mutex + Multi-Store Switcher)"]
        WebApp --> Router["React Router v7 (React.lazy + Suspense)"]

        Router --> PublicShell["Public Shells (Index & Page Layouts)"]
        PublicShell --> Home["HomePage (14 Live Sections)"]
        PublicShell --> Catalog["ExplorePage, AssetDetailPage (+ CheckoutModal), SellerStorefrontPage"]
        PublicShell --> InfoPages["15 Legal, Creator & Resource Pages"]

        Router --> AuthPages["Auth & Invites (/signin, /signup, /accept-invite)"]

        Router --> Protected{"ProtectedRoute (Auth + Role Guard)"}
        Protected --> BuyerDash["Buyer Dashboard (Downloads, Keys, Orders, Invoices, Payments, Refunds)"]
        Protected --> SellerDash["Seller Dashboard & Studio (Overview, Storefront, Smart Upload, Assets, Coupons, Sales, Payouts, Team RBAC)"]

        Home & Catalog & BuyerDash & SellerDash & AuthPages --> QueryLayer["TanStack Query v5 + 14 v1 Domain Services"]
        QueryLayer --> Interceptors["api.ts + requestInterceptor + responseInterceptor"]
        Telemetry -->|"Batched POST / sendBeacon"| BackendAPI
    end

    Interceptors -->|"HTTPS REST (/api/v1/*)"| BackendAPI[("sell-digital-assets-api (Port 5000)")]
```

### 1.1 Environment Isolation & Error Handling Standards
- **Localhost Development Exclusivity:** During local development (`npm run dev`), Vite proxies `/api` traffic strictly to `http://localhost:5000` (`sell-digital-assets-api`), which connects exclusively to the local PostgreSQL instance.
- **Human-Understandable Error Policy:** Never surface raw HTTP codes (`500`, `413`, `404`), socket errors (`ECONNREFUSED`), or raw SQL errors. All failures pass through `getHumanErrorMessage()` (`src/utils/errors.ts`) and display strictly as Sonner toast popups.
- **Authentication Resilience & Session Preservation:** Temporary 5xx/network outages during session check (`/api/v1/auth/me`) never wipe tokens or force logout; sign-in failures due to outages display `"Unable to sign in right now. Please try again later."`.

---

## 2. Client Routing & Layout Topology

All routes are declared in `src/routes/AppRoutes.tsx` with route-level code-splitting (`React.lazy()` + `<Suspense>`) and manual vendor chunking in `vite.config.ts` (`vendor-react`, `vendor-query`, `vendor-icons`):

```mermaid
flowchart TD
    AppRouter{"AppRoutes"}

    AppRouter -->|"/"| LayoutIndex["Index Layout -> HomePage (14 Live Sections)"]
    AppRouter -->|"/signin, /signup, /accept-invite"| StandaloneAuth["Standalone Auth & Invitation Flows"]
    AppRouter -->|"/server, *"| SystemFallbacks["ServerPage & 404 ErrorPage"]

    AppRouter -->|"Public Catalog & Info"| LayoutPage["Page Layout (Header + Navbar + CategoryMegaMenu + Footer)"]
    LayoutPage --> Explore["ExplorePage (/explore, /catalog, /categories, /featured)"]
    LayoutPage --> Detail["AssetDetailPage (/asset/:slug) + CheckoutReturnPage (/checkout/*)"]
    LayoutPage --> Storefront["SellerStorefrontPage (/:sellerUrl)"]
    LayoutPage --> LegalInfo["15 Info, Legal, Creator & Resource Pages"]

    AppRouter -->|"Authenticated"| Guard{"ProtectedRoute"}
    Guard --> DashLayout["DashboardLayout (/dashboard/*)"]
    DashLayout --> BuyerPortal["Buyer Portal (/dashboard/buyer/*): Downloads, Keys, Orders, Invoices, Payments, Refunds"]
    DashLayout --> SellerPortal["Seller Portal (/dashboard/seller/*): Overview, Storefront, Upload, Assets, Coupons, Sales, Payouts, Users RBAC"]
    Guard --> SellerStudio["SellerLayout (/seller/*): Direct Studio Mirror"]
```

---

## 3. Directory & File Organization

```text
sell-digital-assets-website/
├── public/                              # favicon.ico, logo.png
├── src/
│   ├── assets/                          # Plus Jakarta Sans WOFF2 font, icons & images
│   ├── components/
│   │   ├── common/                      # AssetCard, CookieConsentBanner, ScrollToTop, WatermarkOverlay
│   │   └── ui/                          # Badge, Button, Card, Checkbox, EmptyState, Input, Label, Modal, Skeleton, Spinner
│   ├── config/                          # env.ts, zod.ts (+ zod.test.ts)
│   ├── context/                         # authContext.ts, TelemetryContext.ts, themeContext.ts
│   ├── features/
│   │   ├── auth/                        # useSignInMutation, useSignUpMutation, Zod schemas, AcceptInvitePage.tsx
│   │   ├── dashboard/                   # DashboardLayout, Header, Sidenav, Footer, navigationHelper,
│   │   │   ├── pages/buyer/             # BuyerDownloadsPage, BuyerLicensesPage, BuyerOrdersPage, BuyerPaymentsPage, BuyerRefundsPage
│   │   │   ├── pages/seller/            # SellerOverviewPage, SellerAssetsPage, SellerCouponsPage, SellerSalesPage,
│   │   │   │                            # SellerPayoutsPage, SellerPayoutSettingsPage, RolesPage, PermissionsPage, MembersPage
│   │   │   └── services/                # dashboardNavigationService.ts (+ .test.ts) — permission-filtered nav
│   │   ├── public-catalog/              # Public AssetCard & SellerStorefrontPage.tsx
│   │   ├── seller-dashboard/            # QuickUploadPage, CompleteAssetDetailsPage, StorefrontSetupPage,
│   │   │                                # BannerCropModal, CoverCropModal, QuickUploadDropzone, useFastAssetUpload (+ tests)
│   │   └── website/                     # 14 landing components, CheckoutModal, InfoPageShell, HomePage, ExplorePage,
│   │                                    # AssetDetailPage, CheckoutReturnPage & 15 legal/creator/resource pages
│   ├── hooks/                           # useAuth, useBanners, useCategories, useCategoryTaxonomy, useDebounce,
│   │                                    # useOrganization, usePageDwellTracker, useSectionObserver, useTelemetry, useTheme
│   ├── layouts/                         # website/ (Index, Page, Header, Navbar, CategoryMegaMenu, Body, Footer, pages/) + SellerLayout
│   ├── lib/                             # icons/ (semantic & brands), queryClient.ts, utils.ts
│   ├── provider/                        # AuthProvider, TelemetryProvider, ThemeProvider
│   ├── routes/                          # AppRoutes.tsx, ProtectedRoute.tsx
│   ├── services/
│   │   ├── api.ts, queryKeys.ts         # Fetch wrapper (15s timeout), TanStack query keys
│   │   ├── interceptors/                # requestInterceptor.ts, responseInterceptor.ts
│   │   ├── telemetry/                   # telemetryClient.ts, telemetryStorage.ts, telemetryTypes.ts
│   │   └── v1/                          # 14 domain services + Vitest suites (asset, auth, banner, bottomBanner, category,
│   │                                    # coupon, download, hero, license, notification, organization, payment, sellerUser, theme)
│   ├── theme/                           # Material 3 tokens & Tailwind CSS v4 styles
│   ├── types/                           # asset, banner, category, coupon, hero, license, user
│   └── utils/                           # clipboard, currency, date, errors, file, media, sanitize, slugValidator (+ tests)
└── vite.config.ts                       # Port 5173, /api proxy, manualChunks, heroDataSyncPlugin & htmlTemplatePlugin
```

---

## 4. HTTP Interceptor Pipeline, Commerce Checkout & Telemetry

### 4.1 Centralized HTTP Pipeline (`src/services/api.ts`)
```mermaid
sequenceDiagram
    autonumber
    actor View as React Feature Component
    participant Query as TanStack Query v5
    participant API as api.ts Client
    participant ReqInt as requestInterceptor.ts
    participant Backend as Backend API (/api/v1/*)
    participant ResInt as responseInterceptor.ts

    View->>Query: useQuery / useMutation
    Query->>API: apiClient.request(endpoint, opts)
    API->>ReqInt: buildRequestUrl() & attach Bearer Token
    API->>Backend: Fetch (15s AbortController timeout)
    Backend-->>API: HTTP Response
    API->>ResInt: parseResponseBody() / handleResponseError()
    alt 401 Unauthorized
        ResInt->>View: Triggers single-flight refresh or "auth:unauthorized" event
    else 2xx Success
        ResInt-->>Query: Typed JSON data cached by queryKeys
    end
```

### 4.2 Multi-Gateway Checkout & Fulfillment Flow
- `CheckoutModal.tsx` queries enabled payment providers (`GET /api/v1/payments/providers`), validates optional seller coupons (`POST /api/v1/coupons/validate`), and initiates checkout (`POST /api/v1/payments/checkout`) for **Stripe Checkout**, **PayPal Orders v2**, or **Manual Bank Transfer** (displaying configured bank details/instructions and capturing the buyer's transfer reference).
- External gateway returns land on `CheckoutReturnPage.tsx` (`/checkout/success`, `/checkout/cancel`), calling `POST /api/v1/payments/verify` or `POST /api/v1/payments/orders/:orderId/cancel` to reconcile order fulfillment, issue cryptographic license keys, and unlock immediate downloads.

### 4.3 Privacy-First Telemetry Pipeline (`TelemetryProvider` & `telemetryClient.ts`)
- `CookieConsentBanner.tsx` presents delayed non-intrusive privacy controls (`Accept All` vs `Essential Only`), firing `telemetry:consent_changed` in real time.
- When not denied, `telemetryClient` buffers `page_view`, `dwell_heartbeat`, `search_query`, `add_to_cart`, and `seller_store_view` events and flushes every `5s` or `15` events to `POST /api/v1/analytics/events/batch` (using `navigator.sendBeacon` on `visibilitychange` / `beforeunload`).

---

## 5. Dynamic Theme Engine & Zero-FOUC Implementation

1. **Synchronous Head Evaluation:** An inline script in `index.html` evaluates persisted theme mode or system `prefers-color-scheme` and applies `.dark` prior to initial paint.
2. **Backend Palette Sync:** `ThemeProvider` and `src/services/v1/themeService.ts` query `/api/v1/theme/active` and map Material 3 color tokens onto `:root` custom properties bound to Tailwind CSS v4 `@theme` utilities.

---

## 6. Authentication, Session Watchdog & Multi-Store Switching

1. **Dual Storage & Token Lifetimes:** Access tokens (`auth_token`, default `15m`) and refresh tokens (`auth_refresh_token`, default `7d` / `30d` Remember Me) persist in `localStorage` when Remember Me is enabled and `sessionStorage` otherwise, paired with configurable idle session timeouts (`30m` default).
2. **In-Flight Refresh Mutex:** `authService.refreshSession()` deduplicates concurrent expired-token renewals through a single shared promise (`refreshPromise`) to prevent replay rejections against rotated `jti` entries in `revoked_tokens`.
3. **React 19 StrictMode Hydration & Watchdog:** `AuthProvider` uses `AbortController` cleanup and a 5-second watchdog failsafe so `isLoading` always settles cleanly.
4. **Expired Session Redirect & Destination Preservation:** Genuine expiration clears storage keys, preserves the protected route in `sessionStorage` (`auth_redirect_url`) and `/?redirect=...`, displays a Sonner toast (`"Your session has expired. Please sign in again."`), and restores the destination after sign-in.
5. **Multi-Store Workspace Switcher & Buyer-to-Seller Upgrade:** Authenticated users can upgrade to a Seller (`POST /api/v1/auth/become-seller`) or switch seamlessly between their primary account and invited stores (`POST /api/v1/auth/switch-store`).

---

## 7. Mobile-First Responsive Design & Zero-Overflow Architecture

1. **Mobile-First Layout Topology:** Designed from 320px smartphones upward using fluid typography (`text-3xl sm:text-5xl lg:text-6xl font-black`), dynamic viewport units (`dvh`/`dvw`), and responsive hero slider heights (`h-72 sm:h-96 md:h-120 lg:h-150`).
2. **CLS-Safe Geometry & Strict Popup Policy:** `Card.tsx` uses targeted `transition-colors duration-150` (never `transition-all`), `p-4 sm:p-6` padding (`p-3.5 sm:p-5` on `AssetCard`), stacked mobile modal footers (`flex-col-reverse sm:flex-row`), and zero inline form error text (100% Sonner popups).
3. **Zero Horizontal Overflow:** No global `overflow-x: hidden` on `body`/`html`; flex and grid children apply `min-w-0`; wide dashboard tables remain contained (`overflow-x-auto w-full overscroll-x-contain`) or stack into mobile cards.

---

## 8. Seller Store Users, Team RBAC & Invitation Architecture

1. **Dedicated Store Users Pages:** Integrated into `/dashboard/seller/users/{roles,permissions,members}` (and `/seller/users/*` mirror) via `RolesPage.tsx`, `PermissionsPage.tsx`, and `MembersPage.tsx`, backed by `sellerUserService.ts` and TanStack Query (`queryKeys.sellerUsers`).
2. **Separate `seller_members` Model & 16 Granular Permissions:**
   - Platform accounts live in `users` (`ADMIN`, `SELLER`, `BUYER`); store collaborators live in `seller_members` bound to `seller_id` with store-scoped roles (`MANAGER`, `USER`, `ANALYST`, plus seller-managed store roles via `POST /api/v1/seller/users/roles`).
   - Store owners customize the 16-permission matrix (`analytics:view`, `products:*`, `coupons:*`, `orders:view`, `financial:view`, `storefront:*`, `team:*`, `settings:*`) atomically via `PUT /api/v1/seller/users/roles/permissions`.
   - `dashboardNavigationService.ts` dynamically filters Seller sidebar navigation items based on the active member's permission set.
3. **Email & In-App Store Invitation Flow:**
   - Inviting a team member generates a hashed 7-day token and delivers both an in-app notification and an optional SMTP email.
   - Recipients verify/accept via `/accept-invite` (`AcceptInvitePage.tsx` -> `GET /api/v1/auth/invitations/verify`, `POST /api/v1/auth/invitations/accept-token`) or respond inside dashboard notifications (`POST /api/v1/auth/invitations/:memberId/respond`).
4. **Multi-Tenant Isolation:** Backend middleware binds `req.actingSellerId` and blocks cross-store tampering or privilege escalation to platform roles.

---

## 9. Persistent Coupon & Discount System Architecture

1. **PostgreSQL Schema (`coupons` & `coupon_redemptions`):**
   - `coupons`: Seller-owned (`seller_id`), globally unique normalized uppercase `code`, integer `discount_percent` (`1%–90%`), UTC window (`ends_at > starts_at`), optional `usage_limit`, atomic `usage_count`, and `is_active` toggle.
   - `coupon_redemptions`: Enforces one coupon per checkout order via `UNIQUE (order_id) WHERE order_id IS NOT NULL`.
2. **Authoritative Backend Validation & Atomic Redemption:**
   - Discounts apply only to paid, published assets owned by the coupon's seller; free (`$0.00`) assets are excluded and client-supplied prices are never trusted.
   - Checkout atomically increments `usage_count` with `WHERE usage_limit IS NULL OR usage_count < usage_limit` and rolls back on payment cancellation/failure.
3. **Seller Coupons Module (`SellerCouponsPage.tsx`):**
   - Mounted at `/dashboard/seller/assets/coupons` (aliases `/dashboard/seller/coupons`, `/seller/assets/coupons`), displaying KPIs (Total Coupons, Active Codes, Redemptions, Total Discount Given) and one-click **"Copy Share Message"** clipboard formatting with Sonner feedback.

---

## 10. Build & Quality Assurance Standards

```powershell
# Strict TypeScript check
npx tsc -b

# ESLint 9 + JSX Accessibility rules (0 warnings / 0 errors)
npm run lint

# Vitest 5 unit & service test suite
npm test

# Production build verification
npm run build
```
