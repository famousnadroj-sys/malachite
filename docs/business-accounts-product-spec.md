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
- A separate professional feed and discovery surfaces for business posts and Stories, with controls to follow/unfollow, hide, report and manage notifications.
- Relevant recommendations based on the customer's chosen search and interactions; do not use private dating, message or sensitive profile data for business targeting.

### How businesses attract and convert customers
- A complete storefront with logo, cover, real photos, description, products/services, transparent prices, hours, service area and approved contact options.
- Clear actions: ask a question, request a quote, call, open directions, save business, share storefront or visit external booking/order page.
- Business inbox for customer inquiries, with response status and optional saved replies. Customer contact details are visible only to the business handling that inquiry and only as needed.
- Promotions with explicit start/end dates, conditions and stock/availability details.
- Professional Stories: photo/video updates that expire after 24 hours by default, with clear audience controls and optional saved highlights.
- A professional publishing feed for text, single photos, photo albums and video posts; customers can like/react, comment, share and follow the business.
- A business profile tab bringing together storefront, catalogue, Stories, posts, offers, reviews and contact actions.
- Follower/subscriber counts and notifications for new followers, reactions, comments and inquiries, with user controls and anti-spam limits.
- Shareable QR code, storefront link and downloadable promotional card.
- Basic analytics: storefront views, search appearances, product views, clicks, inquiries and contact actions. Distinguish views from unique people where measurement allows; never present clicks as sales.
- Paid sponsored placement is separate from the subscription. It must be labelled "Sponsorisé" and targeted by category/area/context, not by private dating data.
- Customer reviews only after a qualifying interaction where feasible, with report, moderation and anti-fraud controls. Do not sell positive reviews or fabricate testimonials.
- Practical guidance in the dashboard: complete the profile, add quality photos, publish prices, respond quickly, update hours and share the QR code. Do not promise a guaranteed number of customers or sales.

### Trust and safety
- Business verification is a review process, not a paid badge. A paid subscription cannot buy verification.
- Assign a distinct category badge after approval: green for Commerçant, blue for Entreprise, champagne/bronze for Prestataire. These are category identifiers, not trust marks.
- Add a separate verification seal only after document/business checks. Its appearance must be visually distinct from category badges; show verification scope and status clearly and do not imply an endorsement of quality.
- Provide report, block, moderation, business suspension and appeal paths.
- Do not expose private member profiles, match data, personal photos, personal conversations or unrelated member lists to businesses.
- No unsolicited bulk messaging. Businesses may reply to customer-initiated inquiries and use only consented marketing channels.
- Moderate Stories, posts, videos, comments and reactions; provide report, block, takedown and appeal flows. Enforce copyright/consent rules, upload limits, file-size and duration limits, rate limits, spam detection and age-appropriate content controls.
- Business posts and Stories must not automatically appear as personal dating content. Keep business followers and personal matches/conversations separate.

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
3. User selects Business Essentiel ($3/30 days) or Business Croissance ($5/30 days); there is no free professional account at launch.
4. Keep the application short: business/public name, one of the three activity categories, business category, city and optional commune, one contact method, short description, and the appropriate proof of activity. Ask separately whether exact address, phone and external links should be public. Do not ask for a long biography or unnecessary personal details.
5. Collect payment and verify it server-side before creating/activating the professional account. A client screenshot or client-side success is never proof of payment. Show the full amount, currency, period, destination and refund terms before confirmation.
6. After confirmed payment, create the account in pending-verification status. Persist account type and business ownership server-side; never trust editable client metadata.
7. Review the business evidence independently of payment. Do not display the verified seal before documented approval. If verification is refused, apply the published refund policy and provide an appeal path.
8. Once payment is confirmed and the business is approved, activate its paid workspace and all core professional capabilities. Failed/abandoned payment must not create a privileged or billable account.

## Professional workspace

Dedicated responsive workspace, separate from personal navigation:
- Tableau de bord
- Ma vitrine
- Produits
- Services
- Publications et vidéos
- Stories
- Abonnés et interactions
- Demandes / clients
- Messages professionnels
- Statistiques
- Promotions et publicités
- QR code et partage
- Vérification et paramètres

Dashboard onboarding should guide the business through profile completion and first customer acquisition. It must not imply that a customer has been acquired when only an impression or click occurred.

## Public business profile

Business name, logo, cover, category, description, category badge, separately earned verification seal, optional public area/address, opening hours, approved contact methods, products/services with prices and availability, Stories, posts/videos, follower count, promotions and moderated reviews. Businesses control which contact details and location precision are public.

## Approved launch pricing — founder decision, not yet active

The founder has approved the two proposed professional subscription prices and the paid-before-account-creation rule. These prices must be reflected consistently in the Business introduction and checkout. Billing remains inactive until merchant settlement, server-side verification, refunds and staging tests are ready.

| Plan | Price | Access |
|---|---:|---|
| **Business Essentiel** | **$3 / 30 days** | Access to every core professional feature: public storefront, full professional profile, catalogue, products/services, Stories, photo/video/text posts, likes/reactions, comments, sharing, followers, professional inbox, customer inquiries, QR code, promotions, basic analytics and notifications. |
| **Business Croissance** | **$5 / 30 days** | Every feature in Essentiel, plus higher catalogue/media capacity, more detailed analytics, team/staff access when ready, and expanded campaign-management capacity. |

Pricing and entitlement principles:
- No free professional account at launch. Payment must be confirmed server-side before a professional account is created.
- Both paid plans include the complete core Business experience. Do not lock Stories, posts, video, comments, messaging, customer inquiries, storefront or other essential Business capabilities behind the higher tier.
- Croissance differentiates by capacity and management scale, not by withholding essential functionality.
- Business subscriptions are independent of personal Premium, Calls, Boost, Malachite Rencontre and Spotlight. A Business subscriber must never need to buy personal offers to use professional features.
- The two prices are for 30 days; no automatic renewal at launch. Expiry and manual renewal must be clearly explained.
- Verification is free and independent of subscription tier. Payment does not buy a badge or guarantee approval.
- Publish a clear refusal/refund and appeal policy before accepting payment. If a paid application is rejected after review, apply that policy transparently.
- Show USD price and exact payable CDF equivalent at checkout using a disclosed exchange-rate source and timestamp.
- Sponsored placements are optional, separately priced and labelled; subscription payment does not silently purchase ad spend.
- Existing personal offer prices remain unchanged.

## Revenue beyond subscriptions

Potential independent revenue streams, activated only after operational readiness:
1. Sponsored business placements with explicit labels and campaign contracts.
2. Optional promotional boosts for storefronts or offers, with clear duration and reporting.
3. Affiliate/lead referral commissions under written partner agreements and disclosed terms.
4. Transaction commissions only if Malachite later facilitates checkout and can reliably verify completed/refunded orders.
5. Event promotion/ticketing with clear organizer, fees, refunds and settlement responsibilities.

Never call impressions, clicks, leads or an unverified order "revenue received". Report separately: gross sales, fees/commissions due, payments received, refunds, provider fees and net proceeds.

## Payments and financial controls

Payment-channel setup is deliberately deferred until the business registration and settlement arrangements are ready. The founder will not use a personal phone number for Malachite payments. The current plan is to use a dedicated Airtel SIM for the Airtel Money merchant application and the separate Orange SIM intended for Malachite; a bank account may also be considered later. Do not publish or integrate either number until the founder confirms the dedicated line, account ownership, merchant approval and settlement details. Before charging businesses:
- confirm provider requirements for merchant/business accounts, settlement, fees, limits and refund handling;
- use dedicated merchant identifiers/accounts and reconcile them separately;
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

## Implementation status — 26 December 2026

Completed on the feature branch:
- Public Business introduction page with responsive visual assets and concise pricing explanation.
- Business entry point from the public welcome/login screens and from the signed-in personal profile; personal bottom navigation remains unchanged.
- Separate workspace route for a provisioned Business owner, with dashboard, storefront editor, text/photo/video posts, 24-hour Stories, reactions, comments, separate inbox and basic activity counts.
- Distinct category badge colors; the verified seal remains a separate, non-purchasable trust mark.
- Supabase schema created only on isolated staging project `malachite-match-test` (`sbawknyxcjslvhknomkd`): business accounts/subscriptions, profiles, posts, Stories, reactions, comments, follows, Story views/reactions and separate business conversations/messages.
- Private `business-media` bucket for photos/videos, with owner upload and published-content read policies.
- RLS enabled and explicit table grants narrowed; direct client creation or modification of business accounts/subscriptions is not granted.
- Block/suspension checks added to key social interactions and business inbox creation.
- JavaScript syntax parsed successfully for `app-core.js` and `malachite-business.js`.

Not yet completed:
- The real checkout/provider connection and merchant settlement identifiers are not configured. The founder's personal payment numbers must not be reused as merchant endpoints.
- The server-side payment confirmation and trusted post-payment account provisioning flow are not implemented. No Business account can be created from the public page yet.
- The application form, verification review console, public professional directory/search, customer-side follow/contact entry points, and complete end-to-end tests with a provisioned staging account remain to be built.
- No production Supabase migration, production deployment, or PR merge has been performed.

Release gate: keep the PR in draft until payment-before-account-creation, owner verification, RLS, upload limits, social interactions, separate messaging, mobile layout and personal-account regression have been exercised on isolated staging. Existing personal offers and personal account flows remain unchanged.
