# Frontend Engineering Guidelines & Architecture Standards

> **Applies to**: `sell-digital-assets-website` (Public Marketplace, Buyer Dashboard & Seller Studio).  
> **Scope**: UI rendering, data loading patterns, TanStack Query caching, theming synchronization, multi-gateway checkout, parallel media uploads, privacy-first telemetry, routing, and error handling.  
> **Target Audience**: AI Agents and Frontend Engineers.

---

## 1. Core Principles

1. **Live Backend Integration Principle (Zero Mock Business Data)**:
   - Authentication (`/api/v1/auth/*`), digital asset discovery & uploads (`/api/v1/assets`, `/api/v1/seller/assets`), storefronts (`/api/v1/catalog/storefronts`, `/api/v1/seller/storefront`), multi-gateway checkout & finance (`/api/v1/payments/*`, `/api/v1/orders/*`, `/api/v1/refunds/*`, `/api/v1/seller/finance/*`, `/api/v1/seller/payouts/*`), coupons (`/api/v1/coupons/*`), team RBAC (`/api/v1/seller/users/*`), telemetry (`/api/v1/analytics/events/batch`), and theming (`/api/v1/theme/active`) must communicate directly with the live backend REST API (`c:\GH\sell-digital-assets-api`).
   - Unimplemented dashboard roadmap tabs (`Bundles`, `Reviews`, `Disputes`, `Seller Analytics`, `Profile/Security/Alerts Settings`) must render cleanly with `EmptyDashboardPage` and zero mock records.
   - Never store business entities in `localStorage` or `sessionStorage` as a pseudo-database. Only authentication tokens, user session profiles, telemetry consent/visitor IDs, and draft preferences may be persisted in browser storage.

2. **Zero Layout Shift (CLS = 0)**:
   - Pages must never "jump", "expand", or "zoom" when transitioning between loading and loaded states.
   - During catalog, dashboard, or storefront data fetching, render geometric skeleton placeholders (`<Skeleton />`, `<Spinner />`) matching the exact line heights and card dimensions of the final content.

3. **Dynamic Theming & Zero-FOUC Guarantee**:
   - **Theme Synchronization**: Active palette and CSS custom properties are loaded dynamically from `/api/v1/theme/active` via `src/services/v1/themeService.ts` and synced with Material 3 design tokens.
   - **Flash Prevention**: An inline script in `index.html` synchronously evaluates dark mode preferences prior to DOM paint, preventing Flash of Unstyled Theme.
   - **Design Tokens**: Styled using **Tailwind CSS v4** with CSS variables (`@theme` in `src/theme/styles/theme.css`).

4. **Strict Popup Notification Policy (ZERO INLINE ERRORS — MANDATORY STANDARD)**:
   - **No Inline Error Renderings**: Never render inline error text paragraphs (e.g., `<p className="...text-error...">{errors.field.message}</p>`) or inline alert error banners inside cards or under form inputs anywhere across the application.
   - **Exclusive Popup Notifications**: ALL error messages, success feedback, validation failures, and informational notices MUST be presented exclusively via **Sonner toast popups** (`toast.error(...)`, `toast.success(...)`, `toast.info(...)`).
   - **Form Validation via Popups**: When form schema validation (Zod / React Hook Form) or backend API validation fails, dispatch immediately via `toast.error("Validation Error", { description: ... })`. Inputs may retain accessible visual styling (`aria-invalid="true"`, `border-error`), but textual error feedback must appear strictly in the popup toast.
   - Never render raw unhandled stack traces or unformatted error payloads in client views.

5. **Human-Understandable Error Messages & Parallel Upload Architecture (Zero Raw HTTP / Zero Cryptic Codes)**:
   - **No Raw Technical Numbers**: Never show raw HTTP status numbers (e.g., `Upload failed with HTTP status 413`, `API Error 500`, `status 404`) to users in toasts or UI.
   - **Universal Error Translation**: All errors must be resolved through `getHumanErrorMessage(error)` (`src/utils/errors.ts`) or human-friendly status mappings that explain **what failed**, **why**, and **how to fix it**.
   - **Pre-flight Client-Side Validation**: Validate file size limits (10 MB for showcase images, 500 MB for deliverable packages) and allowed MIME types BEFORE initiating upload requests, immediately informing the user via Sonner toast if a file exceeds the limit.
   - **Independent & Parallel Media Uploads**:
     - Cover Thumbnail and Product Screenshots (`CompleteAssetDetailsPage.tsx`, `useFastAssetUpload.ts`) must be treated as separate, decoupled upload pipelines.
     - Uploading a thumbnail must never block or disable uploading screenshots, and vice versa.
     - Multiple screenshot files must upload concurrently in parallel (`Promise.allSettled`), with per-file progress tracking and isolated error handling so valid files succeed even if one file fails.

6. **Mandatory Environment Separation & Local Database Rule**:
   - In local development, the marketplace connects strictly to the local backend API server (`http://localhost:5000`) running against the local PostgreSQL database.
   - Local development and automated testing must never connect to or silently fall back to live production credentials.

7. **Authentication Resilience, Session Preservation & Multi-Store RBAC**:
   - Backend infrastructure or database connection failures must never be reported as invalid credentials.
   - If the server or database is unreachable during sign-in, display: `"Unable to sign in right now. Please try again later."` (or for signup: `"Unable to complete registration right now. Please try again later."`).
   - Temporary network interruptions or 5xx/503 server responses during session restoration (`/api/v1/auth/me`) MUST NOT wipe tokens or force logouts. Token revocation is restricted strictly to definitive 401 Unauthorized responses.
   - Seller sidebar items must honor permission filtering in `dashboardNavigationService.ts` for `seller_members` collaborators.

8. **Privacy-First Telemetry Compliance**:
   - `TelemetryProvider` and `telemetryClient.ts` must strictly honor user consent stored by `CookieConsentBanner.tsx`. When consent is `"denied"`, no behavioral telemetry events may be queued or transmitted.

---

## 2. Authentication & Session Strategy

- **Dual Storage Handling**:
  - **Remember Me Checked**: Tokens and user profiles are stored in `localStorage` for persistent sessions (up to 30 days).
  - **Remember Me Unchecked**: Credentials are saved in `sessionStorage` for single-session tab security.
- **In-Flight Refresh Mutex**: `authService.refreshSession()` deduplicates concurrent expired-token renewals through a single shared promise.
- **Request & Response Interception**:
  - `src/services/interceptors/requestInterceptor.ts` attaches the active Bearer token and normalizes query parameters.
  - `src/services/interceptors/responseInterceptor.ts` intercepts HTTP `401 Unauthorized` responses and dispatches `auth:unauthorized` while preserving redirect targets (`auth_redirect_url`).
- **Multi-Store Switching & Invitations**: Supports workspace switching (`/api/v1/auth/switch-store`), buyer-to-seller upgrades (`/api/v1/auth/become-seller`), and `/accept-invite` token onboarding.

---

## 3. Routing & Layout Architecture

- **React Router v7**: All routing is declared in `src/routes/AppRoutes.tsx` using code-splitting with `React.lazy()` and `<Suspense>`.
- **Layout Topologies**:
  - **Index Shell** (`src/layouts/website/index.tsx`): Full Header, sticky Navbar, Body container, and Footer for `/` (14 live landing sections).
  - **Page Shell** (`src/layouts/website/page.tsx`): Shared layout for catalog explore (`/explore`, `/catalog`, `/categories`, `/featured`), asset detail showcases (`/asset/:slug`), checkout returns (`/checkout/*`), custom storefronts (`/:sellerUrl`), and 15 legal/creator/resource pages.
  - **Dashboard Shell** (`src/features/dashboard/layouts/DashboardLayout.tsx`): Unified authenticated shell for Buyer Portal (`/dashboard/buyer/*`) and Seller Portal (`/dashboard/seller/*`), plus direct studio mirror (`src/layouts/SellerLayout.tsx` at `/seller/*`).
  - **Standalone Auth & System Layouts**: Focused flows for `/signin`, `/signup`, `/accept-invite`, `/server`, and `*` (404 `ErrorPage`).

---

## 4. Mobile-First Responsive Design, Density & Overflow Standards

1. **Mobile-First Construction**:
   - Layouts must be built from the narrowest mobile viewport (320px) upward and enhanced progressively for tablet, laptop, and desktop.
   - Hero headlines and page titles must scale fluidly (e.g., `text-2xl sm:text-4xl lg:text-5xl font-black`) without breaking words awkwardly.
   - Use dynamic viewport units (`dvh`, `dvw`) for screen-spanning mobile wrappers to account for address bar collapse/expansion.

2. **Container Padding & Density**:
   - Base containers (`Card.tsx`) must never use `transition-all` (violates CLS; causes artificial zoom-in during state transitions). Strictly use targeted transitions: `transition-colors duration-150`.
   - Card headers, bodies, and footers must use `p-4 sm:p-6` (and `p-4 sm:p-6 pt-0`), saving 16px of horizontal space on phones while preserving desktop comfort.
   - Asset cards must use compact mobile padding: `p-3.5 sm:p-5 space-y-3 sm:space-y-4`.
   - Dialogs and modals must stack action buttons on mobile (`flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 p-4 sm:px-6`) with `max-h-[75dvh] overscroll-contain` on scrollable dialog bodies.

3. **Strict Zero Horizontal Overflow Policy**:
   - **No Band-Aid Overflow Hiding**: Never use global `overflow-x: hidden` on `body` or root containers to mask overflowing components. Layout geometries must be resolved intrinsically.
   - **Intrinsic Sizing in Flex & Grid**: Flex and grid item children must specify `min-w-0` to avoid being forced wider than their container by long text strings or URLs.
   - **Responsive Tables**: All table containers must provide `overflow-x-auto w-full overscroll-x-contain` or transform into mobile cards. Critical text cells must specify `truncate` or `break-words`.
   - **Hero Sliding Showcases**: The animated sliding column must scale responsively across breakpoints: `h-72 sm:h-96 md:h-120 lg:h-150` so mobile viewports are not vertically blocked.

---

## 5. Verification Checklist for AI Agents

Before declaring any website frontend task complete, verify:
1. `npx tsc -b` passes with **0 errors**.
2. `npm run lint` passes with **0 warnings and 0 errors** (including `jsx-a11y`).
3. `npm test` (Vitest 5) passes with **0 failing tests**.
4. All interactive forms validate inputs with Zod schemas and React Hook Form.
5. Active theme colors and dark mode toggle operate seamlessly without layout shifts.
6. Tree-shakeable SVG icons from `@/lib/icons` are used instead of heavy icon fonts.
7. Zero inline error text or alert banners exist anywhere in client views; all error and success messages use Sonner popup notifications.
8. All file uploads perform pre-flight validation (file size, format) and present clear, human-understandable error messages on failure without raw HTTP status codes.
9. Thumbnail and screenshot uploads operate independently with separate states and support concurrent parallel uploading.
10. **Mobile & Viewport Verification**: Verify layout at 320px–375px mobile widths, 768px tablet, and 1280px+ desktop: zero horizontal scrollbars, zero uncontained text, full tap-target accessibility, and no container dimension jumps.
