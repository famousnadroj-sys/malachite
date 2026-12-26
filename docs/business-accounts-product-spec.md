# Malachite Business — Product & Technical Foundation

## Product decision

Malachite will offer two distinct account experiences at registration:
- **Compte personnel**: the existing dating/social experience. Existing accounts and their data remain personal and unchanged.
- **Compte professionnel**: a business presence for three eligible categories: commerçant, entreprise, prestataire de services.

The professional experience is inspired by the functional distinction of a business messaging product, but retains Malachite's own visual identity and does not copy another product's interface.

## Registration journey

1. The public landing and registration entry explain both account types before credentials are entered.
2. The user selects Personnel or Professionnel.
3. The selected type is persisted server-side; it must never be trusted solely from editable client metadata.
4. Professional registration collects business category, public business name, contact details, location, description, and optional registration evidence.
5. A professional account starts as pending verification. It cannot display a verified badge or use restricted business capabilities until approved.
6. A failed or abandoned professional registration must not create a partially privileged account.

## Professional workspace

Initial navigation: Tableau de bord; Ma vitrine; Produits; Services; Clients / demandes; Messages professionnels; Statistiques; Promotions et publicités; Paramètres et vérification.

The workspace must be responsive on Android, iOS and desktop. It must not alter the existing personal navigation or consume its tabs.

## Public business profile

A professional profile may contain business name, logo and cover image; category and description; verified status only after documented review; address/area, opening hours and approved contact methods; products and services with clear prices and availability; promotions with dates and terms; customer reviews only from eligible, moderated interactions.

Personal profiles, private conversations, personal photos and dating/match data must not be exposed to business accounts by default.

## Plans and pricing — intentionally not activated yet

Proposed tiers for commercial design:
- Starter: public listing and basic storefront;
- Plus: richer catalog, business insights and promotion tools;
- Premium: advanced business tools and visibility options.

No price, paid entitlement, recurring billing, or payment destination is approved by this specification. Prices must be agreed with the founder and displayed with currency, billing period, included features, renewal/cancellation terms and applicable fees before payment is enabled. Avoid double-charging for features already included in a plan.

## Payments and financial controls

The founder already has personal Airtel Money and Orange Money numbers. These must not be silently repurposed as merchant payment endpoints. Before launch:
- confirm providers' merchant/business account requirements and settlement rules;
- use dedicated merchant identifiers/accounts where available;
- keep business-plan receipts separate from member offers, sponsored campaigns, affiliate commissions and marketplace/event revenue;
- verify payment server-side through provider callbacks/API or controlled reconciliation; never grant a paid plan based only on a screenshot or client-side success message;
- record immutable transaction references, amount, currency, payer, product, status, timestamps, refunds and reconciliation evidence;
- prevent duplicate callbacks and duplicate payment references;
- provide a manual exception/reconciliation workflow with audit history.

## Authorization and data model requirements

A professional account is an account type, not an administrator role. Business owners must never gain founder/admin permissions.

Suggested normalized entities (names to be finalized after schema inspection): business_profiles (owner user id, category, public details, verification state); business_members (business id, user id, role and invitation state); business_products and business_services; business_inquiries; business_subscriptions / entitlements; business_payment_events and financial ledger references; business_reviews and moderation state.

Security requirements:
- RLS enabled for all exposed tables;
- ownership and team membership checks on every read/write;
- privileged verification, entitlement and payment operations kept in private schema or trusted server-side functions;
- never authorize from user-editable user_metadata;
- no public access to verification documents, payment evidence, private customer data or founder finance records;
- professional accounts cannot read personal messages, match data or unrelated member details;
- audit all verification, plan, refund and financial state changes.

## Visual direction

- Preserve Malachite's current personal experience and brand character.
- Business workspace: deep malachite green, warm ivory, restrained champagne accents, clear dark text.
- Use a highly legible modern sans-serif for controls and body text; reserve a refined display face for major headings only.
- Airy layout, compact data cards, consistent spacing, subtle borders, restrained motion and accessible contrast.
- Avoid excessive gradients, oversized cards, cluttered dashboards and horizontal scrolling.
- Keep the public storefront warm and human; keep management tools clear and professional.

## Delivery sequence and release gates

1. Inspect existing registration, profile, permissions, schema and navigation contracts.
2. Implement account-type choice and persist it securely without changing existing users.
3. Build professional registration flow and pending-verification state.
4. Build isolated professional workspace and public storefront.
5. Add catalog, inquiries and analytics with RLS tests.
6. Agree prices and merchant payment provider; then implement server-verified billing.
7. Test personal-account regression, professional ownership isolation, mobile layout, payment idempotency and admin verification on isolated staging.
8. Release only after staging validation; do not force-refresh existing visitors.

## Explicit non-goals for this foundation

- No automatic conversion of existing personal accounts.
- No changes to existing Premium, Calls, Boost, Rencontre or Spotlight prices.
- No production database migration or production deployment.
- No live payment collection until merchant account and payment verification are configured.
- No fabricated business verification badges, reviews, revenue or analytics.
