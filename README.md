<p align="center">
  <img src="public/logo.png" alt="AssetDrop Logo" width="96" height="96" style="border-radius: 20px;" />
</p>

# AssetDrop — Sell Digital Assets Marketplace & Creator Studio

A high-performance, full-featured digital goods marketplace, buyer portal, and creator studio built for designers, developers, and digital creators. Engineered with **React 19.3**, **TypeScript 6 (Strict Mode)**, **Vite 8**, **Tailwind CSS v4**, **React Router v7**, **TanStack React Query v5**, **React Hook Form + Zod 4**, and **Vitest 5**.

![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=flat-square)
![Lint](https://img.shields.io/badge/eslint-9%20%2B%20a11y-brightgreen?style=flat-square)
![TypeScript](https://img.shields.io/badge/typescript-6.0-blue?style=flat-square)
![React](https://img.shields.io/badge/react-19.3-61dafb?style=flat-square)
![TailwindCSS](https://img.shields.io/badge/tailwind-v4.3-38bdf8?style=flat-square)
![Tests](https://img.shields.io/badge/vitest-5.0-6E9F18?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## Architecture & Core Capabilities

- **Dynamic 14-Section Database-Driven Marketplace (`/`)**:
  - Live `PromoBar`, animated 15-image `HeroSection`, `MarketplaceStatsBar`, `CategoryRow`, `CuratedTabs`, `TopWeeklyDownloads`, `NewArrivalsSection`, `FreeAssetsSection`, `CategoryGrid`, `FeaturedCreatorsSection`, `LicenseTiersSection`, `CreatorCtaSection`, `FaqSection`, and configurable `BottomBanner` with curated free assets.
- **Catalog Discovery, Category MegaMenu & Custom Seller Storefronts**:
  - Full-text catalog search, taxonomy filtering, and sorting across `/explore`, `/catalog`, `/categories`, and `/featured`.
  - Branded vanity storefronts at `/:sellerUrl` (`SellerStorefrontPage.tsx`) backed by `seller_storefronts`.
  - Asset detail showcase (`/asset/:slug`) featuring `WatermarkOverlay`, preview gallery, technical specifications, tiered licensing, live coupon validation, and multi-gateway `CheckoutModal` (**Stripe**, **PayPal**, **Manual Bank Transfer**) with `/checkout/success` and `/checkout/cancel` return handling.
- **Buyer Portal (`/dashboard/buyer/*`)**:
  - Live **Downloads** (`BuyerDownloadsPage`), **License Keys & Activations** (`BuyerLicensesPage`), **Orders & Invoices** (`BuyerOrdersPage`), **Payments Ledger** (`BuyerPaymentsPage`), and **Refund Requests** (`BuyerRefundsPage`), plus roadmap placeholders (`Reviews`, `Disputes`, `Settings`).
- **Seller Dashboard & Creator Studio (`/dashboard/seller/*` & `/seller/*`)**:
  - **Storefront & Catalog**: Live **Overview** (`SellerOverviewPage`), **Storefront Setup** (`StorefrontSetupPage` + `BannerCropModal`), **Quick Smart Upload** (`QuickUploadPage` + `QuickUploadDropzone` + `useFastAssetUpload`), **Complete Asset Details** (`CompleteAssetDetailsPage` + `CoverCropModal` with independent parallel thumbnail & screenshot uploads), and **All Assets** (`SellerAssetsPage`).
  - **Sales, Payouts & Coupons**: Live **Sales History** (`SellerSalesPage`), **Payout Requests & History** (`SellerPayoutsPage`), **Payout Profile Settings** (`SellerPayoutSettingsPage`), and **Percentage Coupons** (`SellerCouponsPage` with one-click shareable promo messages).
  - **Multi-Store Team & Dynamic RBAC**: Live **Roles** (`RolesPage`), **Permissions Matrix** (`PermissionsPage`), and **Team Members** (`MembersPage`) managing `seller_members` across 16 database-backed permissions, email/in-app invitations (`/accept-invite`), multi-store workspace switching, and permission-filtered sidebar navigation (`dashboardNavigationService.ts`).
- **Privacy-First Telemetry & Consent Governance**:
  - `TelemetryProvider` batches page views, active dwell heartbeats (`usePageDwellTracker`), section impressions (`useSectionObserver`), search queries, cart actions, and storefront views to `/api/v1/analytics/events/batch` (with `navigator.sendBeacon` flush on unload), strictly respecting user choices from `CookieConsentBanner`.
- **15 Legal, Creator & Resource Pages**:
  - Built-in `/terms`, `/privacy`, `/licenses`, `/security`, `/docs`, `/help`, `/about`, `/careers`, `/community`, `/become-a-creator`, `/creator-guidelines`, `/payouts`, `/standards`, `/seller-handbook`, and `/api-docs`.
- **Zero-FOUC Dynamic Theme & Strict Popup-Only Notifications**:
  - Synchronous head script prevents dark/light theme flicker; `ThemeProvider` syncs active Material 3 tokens from `/api/v1/theme/active`.
  - All validation, upload, and API errors appear strictly via human-understandable **Sonner** toast popups (zero inline error text, zero raw HTTP status codes).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Core Framework** | [React 19.3](https://react.dev/) + [Vite 8.3](https://vite.dev/) (with manual vendor chunking) |
| **Language** | [TypeScript 6](https://www.typescriptlang.org/) (`~6.0.2`, Strict Mode) |
| **Styling & Design System** | [Tailwind CSS v4.3](https://tailwindcss.com/) with Material 3 CSS Variables (`@theme`) |
| **Routing** | [React Router v7.18](https://reactrouter.com/) (Lazy code-splitting + `<Suspense>`) |
| **State & Data Fetching** | [TanStack React Query v5.103](https://tanstack.com/query) (+ Devtools) |
| **Forms & Validation** | [React Hook Form 7](https://react-hook-form.com/) + [Zod 4](https://zod.dev/) |
| **Icons** | [Lucide React](https://lucide.dev/) (Tree-shakeable SVGs via `@/lib/icons`) |
| **Notifications** | [Sonner](https://sonner.emilkowal.ski/) (`^2.0.8`) |
| **Testing & Linting** | [Vitest 5](https://vitest.dev/), [ESLint 9](https://eslint.org/), `typescript-eslint`, `eslint-plugin-jsx-a11y` |

---

## Directory Structure

```text
sell-digital-assets-website/
├── public/                              # Static assets (favicon.ico, logo.png)
├── src/
│   ├── assets/                          # Self-hosted Plus Jakarta Sans WOFF2 font & brand images
│   ├── components/
│   │   ├── common/                      # AssetCard, CookieConsentBanner, ScrollToTop, WatermarkOverlay
│   │   └── ui/                          # Badge, Button, Card, Checkbox, EmptyState, Input, Label, Modal, Skeleton, Spinner
│   ├── config/                          # env.ts, zod.ts (+ zod.test.ts)
│   ├── context/                         # authContext.ts, TelemetryContext.ts, themeContext.ts
│   ├── features/
│   │   ├── auth/                        # Sign-in/up hooks, Zod schemas, types & AcceptInvitePage.tsx
│   │   ├── dashboard/                   # Shared DashboardLayout (Header/Sidenav/Footer), navigationHelper,
│   │   │   ├── pages/buyer/             # BuyerDownloadsPage, BuyerLicensesPage, BuyerOrdersPage, BuyerPaymentsPage, BuyerRefundsPage
│   │   │   ├── pages/seller/            # SellerOverviewPage, SellerAssetsPage, SellerCouponsPage, SellerSalesPage,
│   │   │   │                            # SellerPayoutsPage, SellerPayoutSettingsPage, RolesPage, PermissionsPage, MembersPage
│   │   │   └── services/                # dashboardNavigationService.ts (+ .test.ts)
│   │   ├── public-catalog/              # Public AssetCard & SellerStorefrontPage.tsx (/:sellerUrl)
│   │   ├── seller-dashboard/            # QuickUploadPage, CompleteAssetDetailsPage, StorefrontSetupPage,
│   │   │                                # BannerCropModal, CoverCropModal, QuickUploadDropzone, useFastAssetUpload (+ tests)
│   │   └── website/                     # 14 landing sections, CheckoutModal, InfoPageShell, HomePage, ExplorePage,
│   │                                    # AssetDetailPage, CheckoutReturnPage & 15 legal/creator/resource pages
│   ├── hooks/                           # useAuth, useBanners, useCategories, useCategoryTaxonomy, useDebounce,
│   │                                    # useOrganization, usePageDwellTracker, useSectionObserver, useTelemetry, useTheme
│   ├── layouts/
│   │   ├── website/                     # Index, Page, Header, Navbar, CategoryMegaMenu, Body, Footer, standalone auth/error pages
│   │   └── SellerLayout.tsx             # Direct /seller/* studio shell
│   ├── lib/                             # icons/ (semantic & brands), queryClient.ts, utils.ts
│   ├── provider/                        # AuthProvider.tsx, TelemetryProvider.tsx, ThemeProvider.tsx
│   ├── routes/                          # AppRoutes.tsx, ProtectedRoute.tsx
│   ├── services/
│   │   ├── api.ts, queryKeys.ts         # Fetch client (15s timeout), interceptors & query key registry
│   │   ├── interceptors/                # requestInterceptor.ts, responseInterceptor.ts
│   │   ├── telemetry/                   # telemetryClient.ts, telemetryStorage.ts, telemetryTypes.ts
│   │   └── v1/                          # 14 domain services (asset, auth, banner, bottomBanner, category, coupon,
│   │                                    # download, hero, license, notification, organization, payment, sellerUser, theme) + tests
│   ├── theme/                           # Material 3 tokens & Tailwind CSS v4 stylesheets
│   ├── types/                           # asset, banner, category, coupon, hero, license, user
│   ├── utils/                           # clipboard, currency, date, errors, file, media, sanitize, slugValidator (+ tests)
│   ├── App.tsx                          # ScrollToTop, AppRoutes, CookieConsentBanner & Toaster
│   └── main.tsx                         # React 19 + Providers bootstrap
├── .env.example                         # Environment template
├── eslint.config.js                     # Flat ESLint + JSX A11y config
├── package.json
├── tsconfig.app.json
├── vercel.json                          # Vercel SPA rewrite rules
└── vite.config.ts                       # Vite 8 config, manualChunks, heroDataSyncPlugin & /api proxy (Port 5173)
```

---

## Routing Topology

### Public Storefront, Catalog & Checkout
| Path | Layout | Description |
| :--- | :--- | :--- |
| `/` | `Index` | 14-section live database-driven marketplace homepage |
| `/explore`, `/catalog`, `/categories`, `/featured` | `Page` | Full-text search, category taxonomy filter & sorting |
| `/asset/:slug`, `/assets/:slug` | `Page` | Asset showcase, watermarked previews, tiers, coupons & `CheckoutModal` |
| `/checkout/success`, `/checkout/cancel` | `Page` | Payment gateway return & verification handler (`CheckoutReturnPage`) |
| `/:sellerUrl` | `Page` | Custom creator storefront (`SellerStorefrontPage`) |
| `/terms`, `/privacy`, `/licenses`, `/security`, `/docs`, `/help`, `/about`, `/careers`, `/community`, `/become-a-creator`, `/creator-guidelines`, `/payouts`, `/standards`, `/seller-handbook`, `/api-docs` | `Page` | Legal, trust, creator onboarding, payout & developer resource pages |

### Authentication, Invitations & System Fallbacks
| Path | Layout | Description |
| :--- | :--- | :--- |
| `/signin`, `/signup` | Standalone | Auth forms with Zod validation, Remember Me & password strength meter |
| `/accept-invite` | Standalone | Email/link store collaborator invitation acceptance (`AcceptInvitePage`) |
| `/server` | Standalone | Backend maintenance & outage fallback view |
| `*` | Standalone | 404 Not Found error page |

### Buyer Dashboard (`/dashboard/buyer/*` — Protected)
| Path | Status | Description |
| :--- | :--- | :--- |
| `/dashboard/buyer/library/downloads` | Live | Signed download links & asset deliverable history |
| `/dashboard/buyer/library/keys` | Live | Cryptographic license keys & seat activations |
| `/dashboard/buyer/orders`, `/invoices` | Live | Order history and downloadable invoice details |
| `/dashboard/buyer/payments` | Live | Payment transaction ledger across gateways |
| `/dashboard/buyer/refunds` | Live | Refund request submission and status tracking |
| `/dashboard/buyer/reviews`, `/disputes`, `/settings/*` | Placeholder | Clean `EmptyDashboardPage` roadmap views |

### Seller Dashboard & Studio (`/dashboard/seller/*` & `/seller/*` — Role & Permission Protected)
| Path | Status | Description |
| :--- | :--- | :--- |
| `/dashboard/seller/overview` | Live | Seller revenue, sales, and store performance overview |
| `/dashboard/seller/storefront` | Live | Vanity URL, visibility toggle, banner cropper & featured asset setup |
| `/dashboard/seller/upload`, `/assets/edit/:id`, `/assets/complete[/:id]` | Live | Smart upload dropzone, chunked uploads & independent parallel media editor |
| `/dashboard/seller/assets/all` | Live | Seller asset catalog, review statuses & moderation feedback |
| `/dashboard/seller/assets/coupons` | Live | Percentage discount coupons CRUD, KPIs & copy share message |
| `/dashboard/seller/sales` | Live | Store sales history & platform fee breakdown |
| `/dashboard/seller/payouts`, `/settings/payouts` | Live | Earnings balance, payout withdrawal requests & payout profile setup |
| `/dashboard/seller/users/roles`, `/permissions`, `/members` | Live | Dynamic store roles, 16-permission matrix & team member invitations |
| `/dashboard/seller/assets/bundles`, `/reviews`, `/disputes`, `/analytics`, `/settings/profile`, `/settings/alerts` | Placeholder | Clean `EmptyDashboardPage` roadmap views |

---

## Getting Started

### Prerequisites

- **Node.js** v20.0.0+ (v22+ LTS recommended)
- **npm** v10+
- **Backend API** running locally at `http://localhost:5000` (`sell-digital-assets-api`)

### Installation & Configuration

```powershell
npm install
Copy-Item .env.example .env
```

Default `.env`:
```env
VITE_API_URL=http://localhost:5000
VITE_API_BASE_URL=/api/v1
```

### Run Development Server (Port 5173)

```powershell
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Vite 8 dev server on port `5173` with `/api` proxy to `http://localhost:5000` |
| `npm run build` | Runs strict TypeScript check (`tsc -b`) and builds code-split production bundle to `dist/` |
| `npm run lint` | Lints all `.ts`, `.tsx`, and `.js` files with ESLint 9 & `jsx-a11y` rules |
| `npm test` | Runs Vitest 5 automated test suite once (`vitest run`) |
| `npm run preview` | Serves the compiled production build locally |

---

## Deployment on Vercel

1. Push to GitHub and import `sell-digital-assets-website` in [vercel.com](https://vercel.com).
2. Vercel detects `vercel.json` SPA rewrites (`Framework: Vite`, `Build: npm run build`, `Output: dist`).
3. Set `VITE_API_BASE_URL` to your deployed backend API URL (e.g., `https://api.assetdrop.com/api/v1`) and `VITE_API_URL` to `https://api.assetdrop.com`.

> [!IMPORTANT]
> **Backend CORS Configuration:** Ensure your deployed website origin (e.g., `https://assetdrop.com`) is listed in `sell-digital-assets-api`'s `ALLOWED_ORIGINS` environment variable.

---

## License

This project is licensed under the **MIT License**.
