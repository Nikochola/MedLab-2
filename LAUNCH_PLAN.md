# MedLab University Launch Plan


> **Status (30 Nov 2026):** `TODO.md` is now the working list and implementation plan. This file is kept for history. Pages named below that no longer exist (`/institutions`, `/educators`, `/pricing`, `/cases`) were folded into `/`, `/students` and `/curriculum` in the site restructure, and redirect there.

**Goal:** sell MedLab to universities, our main customers. A university should get from first visit to students solving cases with as few steps as possible.
**Rule for the whole site:** nothing we can't prove. That means no partner names (TSMU included) until we have written approval, no made-up stats, and no compliance badges without documents behind them.

---

## Phase 0: Trust and safety fixes (first, about 1 day)

- [x] **Remove every TSMU mention.**
  - `apps/marketing/app/institutions/page.tsx`: the partner card around line 149 and the "TSMU · Tbilisi, Georgia" line.
  - `apps/marketing/app/about/page.tsx`: the TSMU section (lines 61–90).
  - Check the blog, OG images, the deck and emails too: `grep -ri tsmu apps`.
  - Replace these with neutral wording, e.g. "Piloting with medical schools."
- [x] **Remove claims we can't back up** from the `/institutions` hero stats:
  - "FERPA · Compliance ready". Bring it back only once the compliance pack (Phase 5) exists.
  - "50+ students per cohort" and "3 hrs average onboarding". Use real numbers or drop them.
  - "USMLE Step prep built in" on the landing page. Keep it only if it's true.
- [x] **Delete the unused fake social proof:** `components/sections/Testimonials.tsx`, `LogoStrip.tsx` and `Stats.tsx` (Harvard, Hopkins, Mayo, "+5000 students").
- [x] **Make the pitch deck private.** `apps/marketing/public/MedLab 500 Pitch.pdf` can be downloaded by anyone with the URL.
  - Move it out of `public/` and serve it behind auth or a signed link.
  - Remove the `/deck/c8f3a2d9b` route, or protect it.
- [x] **Stop email failing silently.** `apps/web/src/lib/emails.ts` falls back to `re_mock_key`. In production it should throw at startup when `RESEND_API_KEY` is missing.
- [x] **Lock down dev routes:** confirm `/dev/auth-debug`, `/api/dev/*` and `/ecggen1` return 404 in production.

---

## University site + faculty features (done)

- [x] Shared curriculum package `packages/curriculum` (`@medlab/curriculum`) used by both apps:
  - Learning objectives, system, year level and reasoning competencies on every unit.
  - Three semester templates.
- [x] Case library in the portal (`/institution/library`):
  - Filters for modality, level, year, system and competency.
  - **Assign** opens the assignment form with the unit already selected.
  - **Apply semester plan** creates the weekly assignments.
- [x] Every live unit can now be assigned, simulations included. Before, only patient cases could be.
- [x] Competency & outcomes report (`/institution/reports/competency`):
  - Course and date filters.
  - Score change over the period, a competency table and a per-student × competency table.
  - Print/PDF layout and a CSV export.
- [x] Marketing site:
  - White backgrounds and neutral greys everywhere.
  - SEO ideas and "Image Ideas" removed from the blog.
  - About page rewritten for institutions.
- [x] `/institutions` rebuilt:
  - Hero with real catalog stats.
  - Coded faculty-portal replicas (analytics, library, report).
  - Sections on the gap, curriculum fit, assessment evidence and content quality.
  - Paid **$2,500 semester pilot**, annual plans, a security section and an FAQ for each buyer.
- [x] New pages: public `/cases` catalog and a rebuilt `/educators`.
- [x] Navigation and footer:
  - Navbar leads with For Universities, with "Book a demo" as the main button.
  - New footer.
  - "For medical schools" band on the landing page.
- [x] One demo link everywhere (`DEMO_BOOKING_URL` → cal.com/medlab).
- [x] The request-access dialog is restyled and now used for the pilot. The old `/institutions/schedule` page is gone.
- [ ] **Founder to confirm:**
  - The $2,500 pilot terms.
  - The "reply within one business day" promise.
  - Invoice/PO billing.
  - Clinician sign-off on the new learning objectives in `packages/curriculum/src/curriculum.ts`.

---

## Marketing restructure (done)

- [x] Five pages:
  - `/`: university pitch, plus the faculty section from the old `/educators`
  - `/rhythmlab`
  - `/curriculum`: was `/cases`
  - `/students`: student page plus plans
  - `/blog`
- [x] About, Privacy and Terms are in the footer only.
- [x] Permanent redirects: `/institutions` and `/educators` → `/`, `/pricing` → `/students#pricing`, `/cases` → `/curriculum`.
- [x] Nav: RhythmLab, Curriculum, Blog, a small "Student? Start free" link, Log in and Book a demo.
- [x] The ECG and case engine is named RhythmLab everywhere.
- [x] Students: free tier kept as a lead source. Pro still sells quietly on `/students`.
- [x] Independent students see a "Tell your faculty" prompt on the Learn page.
- [ ] Check Pro revenue in Dodo. If it's negligible, drop the paid tier and run students as free-only.

---

## Phase 1: University buying and onboarding flow (top priority)

### Current flow
Marketing request form → internal review (`/internal/institution-requests`) → admin creates a setup link → 6-step `InstitutionOnboardingWizard` → courses → invite educators and students.

### Target flow (short and clear)
1. **Discover:** the landing page (`/`), then **Book a demo** or **Request access**.
2. **Request:** a short form with name, work email, university, role and estimated number of students. The visitor sees what happens next and when.
3. **Approve:** we approve in admin with one click. That sends a branded setup email automatically.
4. **Set up the workspace:** 3 steps at most.
   1. Create the account (pre-filled from the request).
   2. Workspace name and URL, plus logo (optional).
   3. Create the first course.
5. **Invite:** paste or upload a list of educators and students, or share a course join link or code.
6. **First value:** educators land on a "Getting started" checklist. Students land straight in their first assigned case.

### Tasks
- [ ] **Request access**
  - [x] Merge `RequestAccessDialog`, `/institutions/schedule` and `cal.com/medlab` into one primary CTA path, with the demo booking as a secondary option.
  - [ ] Auto-reply email to the person who requested access ("we'll respond within 1 business day").
  - [ ] Internal notification for each new request (email or Slack).
  - [ ] Check that `app/api/request-access/route.ts` validates input and handles errors, with rate limiting and spam protection.
- [ ] **Admin approval**
  - [ ] One-click Approve/Reject in `/internal/institution-requests` that creates the setup link and sends the email.
  - [ ] Request status: pending, approved, set up, active.
  - [ ] A way to resend or extend expired setup links.
- [ ] **Onboarding wizard** (`src/components/institution/InstitutionOnboardingWizard.tsx`)
  - [ ] Cut from 6 steps to 3. Move anything optional to settings.
  - [ ] Show progress, save it between visits, and keep the back button working.
  - [ ] Clear screens when the setup link has expired or was already claimed. Today these silently redirect to login.
  - [ ] Check that email-domain detection (`detectInstitutionByEmailDomain`) joins a user to an existing workspace when it should.
- [ ] **Inviting people**
  - [ ] Bulk invite from pasted emails or a CSV upload, with a preview and error rows.
  - [ ] A join link or code for each course (expiring, can be revoked), as an alternative to emailed invites.
  - [ ] Invite status table showing pending, accepted and expired, with resend and revoke.
  - [ ] Branded invite emails for educators and students that explain what MedLab is.
- [ ] **First run**
  - [ ] "Getting started" checklist for institution admins: create a course, invite educators, invite students, assign the first case, view analytics.
  - [ ] Empty states with one clear action on courses, students, assignments and analytics.
  - [ ] Students invited by an institution skip B2C pricing and paywalls, and land on their assignments.
  - [ ] Starter case sets ready to assign (e.g. "ECG fundamentals, week 1–4").
- [ ] **Access and billing for institutions**
  - [ ] Check that the institution access status control (latest commit) gates students and educators correctly.
  - [ ] Seat counts and limits visible to the admin.
  - [ ] Invoice/PO billing path, since universities rarely pay by card. A manual invoice flow is fine for v1.
- [ ] **Finish or hide the thin portal pages**
  - [ ] Reports: add a date range and a filter by course. Keep the CSV exports.
  - [ ] Support: a real contact email, response-time promise and help docs link.
  - [ ] Enterprise and Integrations: show only what works (check SSO and API keys). Mark anything else "Contact us".

---

## Phase 2: Product gaps (match what we sell)

- [ ] **Radiology (X-ray and CT)**, the biggest missing feature. *Partly done:* chest X-ray units 1, 2, 4, 5 and 9 are live on 137 reviewed NIH films; the rest is tracked in `TODO.md`.
  - Today `/xray`, `/ct` and the radiology learning units all render `RadiologyComingSoon`.
  - The datasets are already in the repo (`chest_xray`, `nih_chest_xray`, `chest_ct_scan`).
  - Until it ships, every mention on the marketing site is labelled "Coming soon".
- [ ] **Clinical workup:** labs, physical exam and "order tests". Either finish `ClinicalWorkupMode` across all cases, or change the marketing copy to match what exists.
- [ ] **AI tutor:** confirm it works reliably on every case type, with rate limits, cost controls and a fallback when the provider fails.
- [ ] **Remove or finish the "Coming soon" placeholders:** `/shop`, the two practice cards, the ECG hub item and admin settings.
- [ ] **Replace the mock data** in `app/(student)/more/page.tsx`.

---

## Phase 3: Landing page and marketing polish (2–3 days)

- [ ] **Truthful messaging aimed at universities**
  - Hero speaks to programs first: "Clinical reasoning training your faculty can assign and measure."
  - The student CTA comes second.
  - Lead with ECG and clinical cases. Label radiology "Coming soon".
- [ ] **Real product visuals:** replace the hand-drawn SVG mockup in `HeroPreview` with real screenshots or a short screen recording. Show the educator dashboard as well as the student view.
- [ ] **Institution section:** how a pilot works in 3 steps (request → set up in a day → students practicing), what's included, and an FAQ for procurement (security, data, pricing, contract length).
- [ ] **Proof without names:** "Piloting with medical schools", plus anonymised outcome numbers once they're real. No logos without approval.
- [ ] **Pricing**
  - Make the B2C copy consistent: Free = 5 cases/month; Pro = 7-day trial, then $12/month or $99/year.
  - Make institution pricing clear: "From $30/student/year", what's included, and "Request a quote".
- [ ] **One demo CTA** used everywhere.
- [ ] **SEO:** add `app/sitemap.ts` and `app/robots.ts`, including the blog posts. Check canonical URLs and OG/Twitter images for each page.
- [ ] **Quality pass**
  - Phone layout at 375px.
  - Lighthouse at 90+ for performance, accessibility and SEO.
  - Keyboard navigation and focus states.
  - Image sizes.
  - Check the DataFast script and cookie notice.
- [ ] **Pages:** refresh `/about` (no TSMU, done), `/educators` (folded into `/`) and `/students` to match the new messaging. Check that privacy and terms cover institutional data.

---

## Phase 4: Reliability and tests (about 1 week)

- [ ] Playwright end-to-end tests for the critical paths:
  - [ ] Access request → admin approval → setup link → wizard → first course.
  - [ ] Bulk invite → student accepts → completes an assigned case → shows in analytics → CSV export.
  - [ ] Student signup → free limit → Pro checkout (Dodo test mode).
  - [ ] Institution access disabled → users blocked with a clear message.
- [ ] Unit tests for ECG answer validation and usage gating.
- [ ] Run lint, typecheck and tests in CI (`.github/workflows`) on every PR.
- [ ] Error monitoring (e.g. Sentry) on web and marketing.
- [ ] Uptime check.
- [ ] Clean the repo: remove committed `dump.sql`, `schema_dump.sql` and `tmp/`, and check them for real user data.

---

## Phase 5: University procurement pack (about 1 week, in parallel)

- [ ] **Security overview page and PDF:**
  - Hosting region.
  - Encryption at rest and in transit.
  - Access control and roles.
  - Backups.
  - Incident response.
- [ ] **Data Processing Agreement** template and a **sub-processor list:** Supabase, Vercel, Resend, Dodo Payments, the AI provider and DataFast.
- [ ] **Data retention and deletion policy**, including deleting an institution's data on request.
- [ ] **FERPA/GDPR statement**, written with care. Only then bring the badge back.
- [ ] **Accessibility:** a WCAG 2.1 AA audit of the student and educator flows, and a VPAT/ACR document.
- [ ] **SSO (SAML/OIDC):** finish it, or say plainly that it's "available on request".
- [ ] **Sales kit:**
  - One-pager.
  - Pilot proposal template.
  - Order form.
  - Updated, private pitch deck.

---

## Definition of done

- A university admin can go from **Request access to students practicing** in under 1 day, without contacting us beyond the approval.
- Every claim on the marketing site is true and can be checked.
- No partner names appear without written approval.
- The critical flows are covered by end-to-end tests that run in CI.
- The procurement pack is ready to send after the first demo call.
