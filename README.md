# Local Catering — Storefront & Admin Platform

White-label web application for independent and family-run catering businesses. It pairs a modern public storefront (live menu with automatic bulk-tier pricing, editable showcase banners with clean built-in placeholders, authentic kitchen photo gallery, checkout with policy acceptance, customer accounts, and opt-in dietary & spice preferences) with a protected `/admin` portal (full CRUD for categories, menu items, image libraries, customers, orders, change history, kitchen prep sheet, blackout dates, scheduled recurring overrides, custom quick-pick options, and printable PDF receipts).

Built with **React 19**, **TypeScript**, **Vite 8 (Rolldown)**, **React Router 7**, **Tailwind CSS 4**, **Firebase 13 (Auth + Cloud Firestore)**, **Lucide Icons**, **Oxlint**, and **PWA** installability.

**Live Demo:** https://local-catering-demo.web.app *(populated with fictional sample menu items, photos, customers, and orders — admin access available on request or via your own Firebase project)*

---

## Highlights

### Public Storefront (`/`)
- **Live Editable Branding & Showcase Slots**: Business name, optional **custom uploaded logo**, and header/footer/receipt wordmark update automatically from **Admin → Contact Info**. All 8 storefront photo slots (`Home Hero`, `Featured Dish 1–3`, `About Hero`, `About Story`, `Menu Banner`, `Login Welcome`) — plus the titles & descriptions for the featured dish cards — are managed from **Admin → Photos → Showcase Photos**, with clean warm placeholder cards when empty.
- **Live Menu (`/menu`)**: Collapsible categories, search, **Highlights** (`Popular`, `Combo Packages`), multi-select **Dietary** filters (matching both permanent and on-request tags), customer dietary auto-filtering, availability badges, min/max quantities, and graduated bulk price tiers.
- **Authentic Photo Gallery (`/gallery`)**: Displays real event/kitchen photos from `realPhotos` with search, dish filter pills, and lightbox zoom.
- **About (`/about`) & Policies (`/policies`)**: Story layout, live workflow summary, dynamic cancellation/refund policy copy, optional custom/home-kitchen notices, and required Checkout policy acceptance checkbox (Policies stays in the footer/Home/About instead of the top navbar).
- **Checkout (`/checkout`)**: Permanent vs. admin-approved optional dietary tags per dish, compact per-item spice sliders (*per-item tweak → saved Profile preference → dish default*), saved contact/venue profiles, fulfillment & delivery-fee checks, lead-time warnings, blackout dates, optional sales tax, and scheduled overrides.
- **Customer Account (`/login`, `/my-orders`, `/profile`)**: Split-screen login/sign-up card, live order tracking, order number search (`LC-XXXXXXXX`), customer-visible order updates, cancel/cancel-request flows, printable receipts, reorder, saved profiles, and opt-in dietary/spice preferences.

### Admin Portal (`/admin`)
- **Dashboard (`/admin`)**: Live counts, revenue & top-dish summary, and quick links.
- **Menu (`/admin/menu`)**: Full CRUD for **categories** (add, inline rename, reorder `displayOrder`, delete when empty) and **menu items** (pause/hide, tiers, lead time, per-item taxability, permanent vs. optional tags, default spice, photo picker, Google dish lookup).
- **Photos (`/admin/photos`)**: Three tabs — **Menu Photo Library**, **Real Photos (Gallery)**, and **Showcase Photos** (upload/replace/reset banners and card copy for all public pages).
- **Customers (`/admin/customers`)**: Full CRUD, multi-address Google Maps links, saved checkout profiles, saved dietary/spice preferences (auto-fills phone orders), duplicate-email warnings, and linked order history.
- **Orders (`/admin/orders`)**: Phone/offline order builder respecting scheduled overrides and customer preferences, inline item/discount/tax/payment/time editors, change-log history (public + admin-only notes), cancellation flows, and printable PDF receipts.
- **Prep & Dates (`/admin/prep`)**: Kitchen prep dish totals, printable run sheet, daily order-cap warnings, CSV export, and blackout dates manager.
- **Unified Settings & Policy (`/admin/settings`)**: Four sub-tabs — *Store & Orders*, *Cancellation Policy* (`before_accept_only` default, `hybrid`, `call_only`), *Scheduled Overrides* (`once`, `weekly`, `monthly`, `yearly`), and *Custom Options* (12 quick-pick lists protecting built-in defaults).
- **Owner's Guide (`/admin/guide`)**: Expandable handbook explaining every workflow and setting.

---

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Firebase web config plus `VITE_ADMIN_EMAIL`:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_ADMIN_EMAIL=admin@test.com
   ```
3. **Set up Firebase:**
   - Enable **Email/Password** authentication in Firebase Console.
   - Create a Cloud Firestore database.
   - Copy `firestore.rules.example` to `firestore.rules` (gitignored), replace `admin@test.com` with your `VITE_ADMIN_EMAIL`, and deploy:
     ```bash
     npx -y firebase-tools@latest deploy --only firestore:rules --project <YOUR_PROJECT_ID>
     ```
4. **Run locally:**
   ```bash
   npm run dev
   ```
   - Public storefront: `http://localhost:5173/`
   - Admin portal: `http://localhost:5173/admin`

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR. |
| `npm run build` | Type-check (`tsc -b`) and build the code-split production bundle into `dist/`. |
| `npm run lint` | Run Oxlint (`0` warnings and `0` errors expected). |
| `npm test` | Run Vitest unit, auth/access-control, functional, and non-functional tests. |
| `npm run test:watch` | Run Vitest in interactive watch mode. |
| `npm run preview` | Preview the production build locally. |

## Testing Coverage

- **Unit tests (`src/lib/__tests__/`):** Graduated bulk-tier pricing, money rounding, tax/delivery fee math, order numbering & sorting, deposit capping, cancellation policy rules, scheduled overrides (incl. month/year wrap-around), dietary tag normalization, and timezone-safe date parsing.
- **Auth & Role Access (`src/__tests__/authAndAccess.test.ts`, `disabledAndRoleAccess.test.tsx`):** Case-insensitive & fail-closed admin check, admin/customer portal separation, `/admin` blocking for guests & customers, hidden paused menu items (`isAvailable: false`), disabled feature toggles, and privacy of internal admin-only notes.
- **Functional flows (`src/__tests__/functionalFlows.test.tsx`):** Menu search, permanent + optional dietary matching, Popular/Combo filters, live tiered `CartSummaryBar` totals, Checkout policy acceptance / pause mode / delivery minimum checks, `ShowcaseImage` placeholders, and `BrandLogo` white-label fallback.
- **Automated CI:** GitHub Actions workflow (`.github/workflows/ci.yml`) automatically runs `npm run lint`, `npm test`, and `npm run build` on every push and pull request to `main`.
- **Non-functional (`src/__tests__/nonFunctional.test.ts`, `a11y.test.tsx`):** Performance budgets (10k pricing lookups, 2k order sorts, 200 override rules), XSS/URL sanitization, `firestore.rules.example` invariants, corrupted `localStorage` & `NaN` resilience, and accessibility checks.
- **Branding & Helpers (`src/__tests__/brandingAndHelpers.test.tsx`):** Custom `BrandLogo` upload vs. fallback, `BusinessSettings` name/logo editor, showcase slot definitions, address deduplication/syncing, and spice metadata fallbacks.
- **Black-Box, White-Box & Boundary (`src/__tests__/blackBox.test.tsx`, `whiteBox.test.ts`, `boundaryCases.test.ts`):** Equivalence partitioning, `PublicMenu` empty-search recovery, `ReceiptModal` output, internal branch coverage across pricing/overrides/policies/charges, and off-by-one boundary analysis (`$499.99`/`$500.00`, `47h59m`/`48h00m`, `$149.99`/`$150.00`, `minQty`, day `1`/`31`, `12-31`/`01-01`, and `dataUrl` limits).

---

## Architecture Notes

- **Zero paid backend add-ons required:** Images are compressed client-side to fit comfortably under Firestore's 1 MiB document limit (no Storage bucket billing required), and payments track Zelle/Venmo/Cash/Check/Card without commission fees.
- **ACID Transactions:** All multi-step and read-modify-write workflows (checkout, edits, cancellations, blackout dates, scheduled overrides, customer/profile updates, account linking) run inside Firestore `runTransaction()`.
- **Single Source of Truth:** Pricing (`src/lib/pricing.ts`), currency rounding/tax math (`src/lib/siteSettings.ts`), order statuses/payment methods (`src/lib/orderMeta.ts`), cancellation policy (`src/lib/cancelPolicy.ts`), showcase slots (`src/lib/showcaseMedia.ts`), and local-timezone-safe dates (`src/lib/dateUtils.ts`) are centralized.
- **Code Splitting:** All non-Home routes load lazily via `React.lazy` with Rolldown vendor chunk splitting.
- **Development Workflow:** Built using AI-assisted workflows (Google Antigravity / Gemini) with iterative architecture design, refactoring, security-rule review, and build/lint verification.

## License

MIT — feel free to fork and customize for your own catering business!
