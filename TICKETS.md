# Daniruk Web — Delivery Tickets

The mobile app at `/Users/mac/Documents/projects/nigerian_coin_platform` and its `SPEC.md` are the product reference. All production data and money movement must use the existing Laravel `/api/v1` backend; no simulated successful payments, trades, reviews, or balance mutations.

## Test seams

1. Typed API adapters: verify paths, methods, payloads, authentication, and error envelopes against the mobile/backend contract. Browser rendering is intentionally outside this seam.
2. Routed workflows: exercise public-to-signup intent, session restoration, role gates, form validation, review/confirmation, and completion states through the UI. Provider-side settlement is outside this seam.
3. Rendered public pages: verify service content, legal navigation, headings, and keyboard-accessible controls. Legal approval by counsel and live store review remain outside this seam.

## WEB-01 — Foundation and responsive design system

- React/TypeScript build, strict checks, test runner, linting, and environment contract.
- Gold/warm-neutral Daniruk tokens based on the current mobile theme.
- Accessible buttons, fields, dialogs, upload controls, feedback, loading/empty/error states.
- Desktop content widths and sidebar; tablet/mobile bottom navigation; reduced-motion support.

## WEB-02 — Public acquisition site

- Landing page explaining gift-card trading, NGN wallet, transfers, airtime, data, and electricity.
- Service catalogue with clear availability; flights labelled as upcoming.
- Every service access CTA carries its intended destination into signup and requires an account.
- Responsive navigation, FAQ, trust copy without unsupported guarantees, support links.

## WEB-03 — Terms, privacy, and store-readiness disclosures

- Terms of Use covering eligibility, KYC, pending review, provider dependencies, prohibited cards, fees, and account termination.
- Privacy Notice covering collected identity/payment/device data, purposes, processors, retention, security, rights, and contact.
- Account deletion and support routes; no claim that policy text alone guarantees Apple/Google approval.

## WEB-04 — Authentication and session

- Login, signup, six-digit email OTP, password recovery/reset, show/hide password, logout.
- Bearer session restore, expiry handling, intended-destination return, API validation/error states.
- Admin role gating comes from the server user resource only.

## WEB-05 — Home, wallet, and transactions

- Live NGN balance, balance visibility, wallet actions, services, referrals, and recent activity.
- Deposit instructions, saved accounts, name enquiry, withdrawal, recipient transfer, and pending states.
- Transaction list, filters, detail, reference, fee/metadata, status, and empty/error/retry states.
- NGN values remain integer kobo end-to-end.

## WEB-06 — Gift-card trading

- Searchable brand/rate catalogue and category filters.
- Amount/range validation, region/code, front/back image upload, server file IDs, and server quote.
- Review/confirm, pending operations review, submitted state, and transaction record.
- Never calculate or display a locally invented final payout.

## WEB-07 — KYC

- BVN/NIN and supported identity document forms with validation.
- ID-front and selfie uploads, pending/verified/rejected states, rejection reason, resubmission.
- Private signed-image handling in operations views.

## WEB-08 — Bills and upcoming services

- Server-driven airtime/data/electricity catalogues; unavailable categories hidden in the authenticated app.
- Network/plan/disco selection, Nigerian phone/meter validation, meter verification, review and pay.
- Pending/failed/successful provider outcomes; flights announcement without fake booking.

## WEB-09 — Profile, referrals, and notifications

- User identity, KYC entry, support/security controls, admin entry for admins, and logout.
- Referral code/link copy and native share fallback; live invitation and earnings summary.
- Notifications with unread indicator and mark-read behavior.

## WEB-10 — Operations administration

- Dashboard metrics and queues; trade approve/decline with mandatory decline reason.
- KYC verify/reject with private images and mandatory rejection reason.
- Read-only transaction monitor and live user/KYC directory.

## WEB-11 — Verification and supervised review

- Behavior tests at the agreed seams, strict typecheck, lint, production build.
- Desktop/mobile browser smoke checks, keyboard paths, responsive overflow, and accessible names.
- Independent code/spec review, resolution of release-blocking findings, and final report of anything requiring a live backend, legal review, or store credentials.
