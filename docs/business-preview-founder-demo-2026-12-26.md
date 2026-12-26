# Malachite Business — test founder access

Date: 2026-12-26

The isolated Business source is maintained on `feature/business-accounts-foundation` and published at `/business-preview/` by the controlled Pages build.

## Founder demonstration

On the isolated test site, selecting **Créer mon compte professionnel** opens the Business workspace directly in a clearly marked in-memory demonstration mode. It does not require personal-account registration, does not create a business account or merchant profile, and does not create subscriptions, payments, or persistent data.

The demonstration uses no Supabase client for Business operations. Write actions are blocked while demonstration mode is active. The preview build continues to replace production Supabase configuration with the staging project and checks that production project identifiers and keys are absent from the artifact.

This change is limited to the isolated Business preview source. No production application source, production database, payment configuration, or production Business signup behavior is changed by this preview-only update.

## Manual test

1. Open `https://famousnadroj-sys.github.io/malachite/business-preview/`.
2. Select **Créer mon compte professionnel**.
3. Confirm the Business workspace opens directly with the founder demonstration notice.
4. Navigate through the workspace sections; attempt a write action and confirm it is blocked.
5. Confirm the staging banner remains visible and no real account or payment is created.


## Mobile Business navigation update

The isolated preview now presents a fixed six-tab bottom navigation on mobile:
- Actus
- Catalogue
- Stories
- Messages
- Vitrine
- Stats

The active tab is highlighted. The personal-account bottom navigation is hidden only while the Business workspace is open, so there is one clear navigation bar. The desktop horizontal tab strip remains unchanged. Content has additional bottom spacing and respects the device safe area so the last controls remain reachable.

Release validation: `business-bottom-nav-v26` JavaScript and `business-bottom-nav-v24` CSS cache versions, service-worker cache `malachite-static-v409`.


## Mobile navigation swipe refinement — 2026-12-26

The isolated Business preview keeps the fixed bottom navigation and now uses consistent 78px touch targets for each of its six sections, guaranteeing horizontal overflow and finger-swipe navigation on narrow phones. The tabs are Actus, Catalogue, Stories, Messages, Profil and Stats. Only the Business preview source is updated; the personal account and production Business logic are unchanged.

Release assets: `business-bottom-nav-v26` JavaScript, `business-swipe-tabs-v25` CSS, service-worker cache `malachite-static-v439`.
