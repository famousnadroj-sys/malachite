# Malachite Business — Product, Acquisition & Pricing Specification

## Product decision

Malachite will offer two distinct experiences:
- **Compte personnel**: the existing dating/social experience. Existing accounts and data remain personal and unchanged.
- **Compte professionnel**: a business presence for commerçants, entreprises and prestataires de services.

The business experience may take inspiration from the functional separation of business messaging products, but must retain Malachite's own identity and must not copy another product's visual design.

## Mandatory pre-registration education

A visitor who chooses "Compte professionnel" must NOT be sent directly to a payment or registration form. Show a complete Business introduction first, with these sections in this order:
1. What Malachite Business is and who it serves.
2. A visual demonstration of a public storefront.
3. How a business is discovered by customers.
4. How the business attracts, converts and retains customers.
5. A clear feature comparison between plans.
6. Exact price, billing period, inclusions, exclusions, renewal and cancellation terms.
7. Verification requirements, privacy and customer-contact controls.
8. A clear "Créer mon compte professionnel" action.

The visitor can explore the explanation without creating an account. Never hide prices behind signup and never preselect a paid plan.

## Customer discovery strategy — core product value

Malachite Business must work as a two-sided discovery system: businesses need to be findable, and customers need to find trustworthy businesses.

### How customers find businesses
- A dedicated **Découvrir les professionnels** entry point for ordinary members, separate from dating profiles and Match.
- Search by business name, category, product/service, keyword and location/commune.
- Filters for open now (only when opening hours are supplied), distance/area, price range, service type and verified status.
- Category pages with useful visual tiles: restaurants, accommodation, beauty, fashion, repairs, transport, health/wellness providers where legally appropriate, education, events and other locally relevant services.
- Location-aware results only with explicit device permission; allow manual commune/neighbourhood selection as an alternative.
- A map/list toggle for businesses that choose to publish a location. Never reveal a private home address by default.
- Search result cards with authentic business image, name, category, short description, area, current offer and verification state. No fabricated ratings or availability.
- Public, shareable storefront URL and QR code so a business can bring existing customers from posters, packaging, social networks and in-person visits.
- Relevant recommendations based on the customer's chosen search and interactions; do not use private dating, message or sensitive profile data for business targeting.

### How businesses attract and convert customers
- A complete storefront with logo, cover, real photos, description, products/services, transparent prices, hours, service area and approved contact options.
- Clear actions: ask a question, request a quote, call, open directions, save business, share storefront or visit external booking/order page.
- Business inbox for customer inquiries, with response status and optional saved replies. Customer contact details are visible only to the business handling that inquiry and only as needed.
- Promotions with explicit start/end dates, conditions and stock/availability details.
- Shareable QR code, storefront link and downloadable promotional card.
- Basic analytics: storefront views, search appearances, product views, clicks, inquiries and contact actions. Distinguish views from unique people where measurement allows; never present clicks as sales.
- Paid sponsored placement is separate from the subscription. It must be labelled "Sponsorisé" and targeted by category/area/context, not by private dating data.
- Customer reviews only after a qualifying interaction where feasible, with report, moderation and anti-fraud controls. Do not sell positive reviews or fabricate testimonials.
- Practical guidance in the dashboard: complete the profile, add quality photos, publish prices, respond quickly, update hours and share the QR code. Do not promise a guaranteed number of customers or sales.

### Trust and safety
- Business verification is a review process, not a paid badge. A paid subscription cannot buy verification.
- Show verification scope and date/status clearly; distinguish identity/business-document review from quality endorsement.
- Provide report, block, moderation, business suspension and appeal paths.
- Do not expose private member profiles, match data, personal photos, personal conversations or unrelated member lists to businesses.
- No unsolicited bulk messaging. Businesses may reply to customer-initiated inquiries and use only consented marketing channels.

## Pre-registration visual storytelling and illustrations

The Business introduction must include real, relevant, high-quality illustrative images, not generic decorative stock unrelated to the feature. Create a consistent set of image assets for:
- a shop owner presenting products;
- a service professional at work;
- a customer discovering a nearby business on a phone;
- a polished example storefront and product catalogue;
- a customer sending an inquiry and receiving a reply;
- a business reviewing simple performance statistics;
- a QR code/shareable storefront use case.

Use diverse, natural Congolese/African business contexts where possible, with respectful and believable scenes. Avoid fake screenshots that imply unbuilt functionality. Label demo storefronts as examples. Images must be optimized, responsive, have descriptive alt text, and not delay the registration page. Preserve Malachite's existing personal-site imagery and experience.

## Registration journey

1. Visitor chooses Personnel or Professionnel.
2. For Professionnel, show the full explanation, customer-acquisition demonstration, plans and exact prices first.
3. User selects one plan (Free is the default if offered), then creates credentials and enters business details.
4. Collect business category, public name, contact details, area, description and optional evidence. Ask separately whether exact address, phone and external links should be public.
5. Persist account type and business ownership server-side; never trust editable client metadata.
6. New businesses start pending verification. Do not display a verified badge before documented approval.
7. The business can complete its storefront while review is pending, but restricted trust/advertising capabilities remain unavailable until approval.
8. Failed/abandoned registration must not create partially privileged records.

## Professional workspace

Dedicated responsive workspace, separate from personal navigation:
- Tableau de bord
- Ma vitrine
- Produits
- Services
- Demandes / clients
- Messages professionnels
- Statistiques
- Promotions et publicités
- QR code et partage
- Vérification et paramètres

Dashboard onboarding should guide the business through profile completion and first customer acquisition. It must not imply that a customer has been acquired when only an impression or click occurred.

## Public business profile

Business name, logo, cover, category, description, verification state, optional public area/address, opening hours, approved contact methods, products/services with prices and availability, promotions and moderated reviews. Businesses control which contact details and location precision are public.

## Recommended launch pricing — proposal for founder approval, not yet active

Keep account creation free so Malachite can build supply and customer choice. Charge for enhanced business tools, not for merely registering or being listed.

| Plan | Proposed price | Included value |
|---|---:|---|
| **Découverte** | **$0** | Public basic listing, business name/category/area, short description, up to 5 photos, up to 5 products or services, customer inquiries, shareable storefront link and basic monthly stats. |
| **Essentiel** | **$3 / 30 days** | Everything in Découverte, expanded catalogue (up to 30 items), richer storefront, opening hours, QR code, promotions, inquiry management and more detailed stats. |
| **Croissance** | **$8 / 30 days** | Everything in Essentiel, expanded catalogue (up to 100 items), advanced analytics, multiple staff seats when team access is ready, campaign tools and enhanced discovery eligibility. No guaranteed ranking or sales. |

Pricing principles:
- Prices are launch hypotheses for a Lubumbashi pilot, not market-validated facts and not approved for billing until the founder confirms them.
- Show USD price and the exact payable CDF equivalent calculated at checkout using the disclosed exchange-rate source and timestamp; do not silently change a price after checkout starts.
- No automatic renewal at launch. A plan expires after 30 days unless the owner explicitly renews it. If recurring billing is introduced later, obtain clear consent and provide cancellation controls.
- Keep the free plan genuinely useful. No payment is required to create an account or appear in basic discovery.
- Verification is free and independent of subscription tier.
- Sponsored placements, if offered, are optional and separately priced with campaign duration, audience/area, delivery definition and reporting. A subscription must not silently include paid ads spend.
- Do not change existing personal offers or their prices: Premium, Calls, Boost, Rencontre and Spotlight remain separate.

## Revenue beyond subscriptions

Potential independent revenue streams, activated only after operational readiness:
1. Sponsored business placements with explicit labels and campaign contracts.
2. Optional promotional boosts for storefronts or offers, with clear duration and reporting.
3. Affiliate/lead referral commissions under written partner agreements and disclosed terms.
4. Transaction commissions only if Malachite later facilitates checkout and can reliably verify completed/refunded orders.
5. Event promotion/ticketing with clear organizer, fees, refunds and settlement responsibilities.

Never call impressions, clicks, leads or an unverified order "revenue received". Report separately: gross sales, fees/commissions due, payments received, refunds, provider fees and net proceeds.

## Payments and financial controls

The founder has personal Airtel Money and Orange Money numbers. Do not silently repurpose them as merchant endpoints. Before charging businesses:
- confirm provider requirements for merchant/business accounts, settlement, fees, limits and refund handling;
- use dedicated merchant identifiers/accounts where available and reconcile them separately;
- show payment destination, amount, currency, plan, period and reference before confirmation;
- verify payment server-side using provider callbacks/API or a controlled reconciliation workflow; never grant paid entitlements based only on a screenshot or client-side success;
- store immutable transaction references, amount, currency, payer, product, status, timestamps, refunds and reconciliation evidence;
- make callbacks idempotent and prevent duplicate references;
- retain an auditable manual exception process;
- separate professional-plan receipts from member offers, sponsored campaigns, affiliate commissions and marketplace/event receipts.

## Authorization and data model requirements

A professional account is an account type, not an administrator role. Business owners must never gain founder/admin permissions.

Suggested entities: business_profiles; business_members; business_products; business_services; business_inquiries; business_subscriptions/entitlements; business_payment_events; business_reviews; business_promotions; business_analytics_events.

Security requirements:
- RLS enabled for all exposed tables;
- ownership/team membership checks on every read/write;
- privileged verification, entitlement and payment operations in private schema or trusted server-side functions;
- never authorize from user-editable user_metadata;
- no public access to verification documents, payment evidence, private customer data or founder finance records;
- business accounts cannot read personal messages, match data or unrelated member details;
- audit verification, entitlement, refund and financial state changes;
- collect only analytics needed for the feature, with transparent privacy information and retention limits.

## Visual direction

Preserve the current Malachite personal experience. Business experience: deep malachite green, warm ivory, restrained champagne accents, clear dark text; legible modern sans-serif for body and controls, refined display face only for major headings; airy layout, compact data cards, consistent spacing, subtle borders, restrained motion, accessible contrast; no clutter or horizontal scrolling. Public storefronts should feel warm and human; management tools should feel clear and professional.

## Delivery sequence and release gates

1. Validate this customer-discovery model and proposed prices with the founder.
2. Inspect existing registration, profile, permissions, schema and navigation contracts.
3. Build the public Business explanation page and image set before the registration form.
4. Implement account-type choice and persist it securely without changing existing users.
5. Build professional registration, verification-pending state, storefront and workspace.
6. Add discovery search, category/location filters, inquiries, QR/share and analytics with RLS tests.
7. Confirm prices, merchant account and payment provider; then implement server-verified billing.
8. Test personal-account regression, business ownership isolation, mobile accessibility, image performance, payment idempotency and admin verification on isolated staging.
9. Release only after staging validation; do not force-refresh existing visitors.

## Explicit non-goals

- No automatic conversion of existing personal accounts.
- No changes to existing personal offer prices.
- No production database migration or deployment in this specification update.
- No live business payment collection before prices and merchant settlement are approved.
- No fabricated business verification, reviews, customers, revenue or analytics.
