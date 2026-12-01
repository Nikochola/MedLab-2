# MedLab: launch plan

## The goal
When a university says yes, MedLab is ready for them the same day:
1. We send their admin a setup link.
2. The admin fills in our student sheet and imports it.
3. Faculty assign units or a semester plan.
4. Students practise.
5. Faculty see results and export the competency report.
6. We send an invoice.

Nothing they see is broken, unfinished or untrue. If something fails, we hear about it before they do.

We expect a handful of schools, not hundreds, so we onboard each school ourselves. No self-serve signup.

**Marks:** items marked **(You)** need you: an account, a payment, a signature, or a decision. Everything else Claude does.

---

## Phase 1: Make every claim true
A buyer will check what the site says. Each promise is either built, put in writing, or softened.

- [x] **AI tutor privacy.** Every Gemini call goes through one function that strips emails, IDs, URLs, phone numbers, long numbers and "my name is…" (`src/lib/ai/redact.ts`). The routes send only the case and the answer.
- [x] **AI tutor provider: Groq's free tier.** Groq doesn't train on API inputs or keep them by default. The tutor tries these models in order, moving on when one hits its daily free limit or fails:
  1. `openai/gpt-oss-120b`
  2. `llama-3.3-70b-versatile`
  3. `openai/gpt-oss-20b`
  4. Gemini, only if a paid `GEMINI_API_KEY` is set.

  Each request times out after 20 seconds. Retired Gemini model names are gone.
- [x] **Groq key added and tested** (30 Nov 2026).
  - Real hint, answer check and case feedback all run on `gpt-oss-120b`, in 0.8–2.9 s.
  - Feedback is valid JSON and correctly caught a flutter-versus-fibrillation mistake.
  - An email address placed in the student's answer was redacted before sending.
- [ ] **(You) Turn on Zero Data Retention** at console.groq.com/settings/data-controls. Without it, Groq may keep requests for up to 30 days when investigating abuse or reliability problems. With it, the Security page's "not kept" is true without exceptions.
  - Groq's terms (Services Agreement, section 4.2) forbid using inputs or outputs for training.
  - Data is stored in the US.
  - Groq has a DPA at console.groq.com/docs/legal/customer-data-processing-addendum, which we accept as a customer.
- [ ] **Free-tier capacity.** Measured limits for the 120b model: 1,000 requests a day and 8,000 tokens a minute. Tokens a minute is the tight one: about five feedback reports a minute. Above that, requests fall through to the other models. That's fine for a pilot. Watch usage once a class of 150 is active; adding a card on Groq raises the limits without a monthly fee.
- [x] **Deleting a whole institution.**
  - **Where:** platform admin, on the institution's page, under Data.
  - **What it removes:** every class, membership, assignment, attempt, invite, integration, API key and audit event, plus the institution itself.
  - **Accounts:** people's accounts go too, except anyone in another institution or with their own paid plan.
  - **Safeguards:** you type the school's name to confirm, and a deletion receipt is written to the server log.
  - **Tested:** against the real database with a throwaway school that had a student, a class and an attempt; nothing was left behind.
- [x] **Exports.**
  - "Export all data" (one JSON file) for institution admins in Settings, and for the MedLab team on the platform admin page.
  - API key hashes and LMS tokens are left out of the export.
  - Tested on the demo school: 236 attempts and 27 people.
- [x] **Documents drafted** in `docs/legal/`: the data processing agreement, the retention and deletion policy, and the FERPA/GDPR statement.
- [ ] **(You) Fill in and approve the documents:**
  - the legal entity name and address;
  - the Supabase region;
  - the backup and log retention periods.
- [x] **Privacy policy** now matches the code:
  - Dodo Payments, not Paddle;
  - the institution is the controller and MedLab the processor (it said "joint controllers");
  - no AI training at all (it said "without explicit consent").
- [x] **Security page.**
  - Response times now say "we aim to".
  - Removed Cloudflare R2 and DataFast, which aren't used; images are served from Vercel.
  - The export line matches the new full export.
  - Deletion is "ask us to delete".
- [x] **"Clinician-reviewed"** removed from the landing page (meta description, hero, FAQ) and the About page. It now says cases are written against learning objectives and current guidelines.
- [x] **SSO** says "available on request for annual contracts" on the landing FAQ and the Security page. The onboarding wizard has no SSO option a school can pick.
- [x] **Integrations page:** LMS roster sync is marked Beta, with "email us before connecting". It has never been run against a real Canvas or Moodle.
- [ ] **(You) Make sure these addresses receive mail:** support@, privacy@, security@, sales@, legal@, access@ and priority@ at medlabinteractive.com.

## Phase 2: Onboard a signed school
- [x] **Request alert and auto-reply.**
  - The team alert already existed and goes to `MEDLAB_TEAM_NOTIFICATION_EMAIL`, or the first of `MEDLAB_TEAM_EMAILS`.
  - The requester now gets a "we'll reply within one working day" email, with the booking link if they asked for a call.
  - Fixed a bug: Resend failures were being recorded as "sent".
- [x] **Setup links.**
  - Requests already had "Resend Setup Link" (a fresh 7-day link).
  - Platform admin, then Setup links, now has "Send new link" or "Resend" for every unused link; the old link stops working.
  - Expired, used and invalid links now show a clear screen with "Ask for a new link" or "Sign in", instead of a silent redirect.
- [x] **Onboarding wizard cut to 3 steps:**
  1. your account;
  2. your institution, with profile and workspace on one screen;
  3. invite your team (optional).

  The plan step is gone: the plan comes from the agreement and is set in platform admin. No payment details are asked for.
- [x] **Student sheet.**
  - "Download the student sheet" on each class's student page, with plain instructions.
  - The importer accepts Excel's UTF-8 files, semicolon or tab separators, and loose headers ("Email", "Full name").
  - A guide for school admins: `docs/sales/student-sheet-guide.md`.
- [x] **Join code for each class.** Educators turn it on, show the code or link, and can replace it or turn it off.
  - **Joining:** students go to `/join`, sign up or sign in, and enter the code.
  - **Limits:** the institution's seat limit is respected, and students removed from a class can't rejoin with the code.
- [x] **Database update applied** (30 Nov 2026): join codes and class curricula.
- [x] **Social sign-in turned off** (Google and Microsoft). Everyone is invited by email and uses email and password.
- [x] **Set-up guide** on every admin page (expanded on Overview): create a class, invite educators, add students, set a class's curriculum, students start practising. It disappears when all five are done.
- [x] **Empty screens:** every portal page with no data offers one next action.
- [ ] **Import check with 150 students.** Not run yet. Once Resend's domain is verified, run it with addresses that all forward to one inbox (for example 150 aliases on the catch-all below), so nothing goes to real people.
- [ ] **Wizard step 2,** the merged screen, not yet seen in a browser. Getting past step 1 needs a real verification email.
- [ ] **Emails. (You). Blocks launch.** No invitation can be sent until `medlabinteractive.com` is verified in Resend. Both parts below are free.
  1. **Sending (Resend, free plan: 3,000 emails a month, 100 a day).** Add the domain at resend.com/domains and add the DNS records it shows (SPF and DKIM, plus a DMARC record) wherever the domain's DNS is managed. Invitations send from `noreply@`, which needs no mailbox.
  2. **Receiving: one address, `hello@medlabinteractive.com`,** used everywhere on the site and in the documents. Forward it to your own Gmail for free with one of:
     - **Cloudflare Email Routing**: free and unlimited, if the domain's DNS is on Cloudflare. Turn on "catch-all", so any address at the domain reaches you.
     - **ImprovMX**: free plan for one domain, if the DNS stays where it is.

     To reply as hello@, add it in Gmail under "Send mail as", using Resend's SMTP details (free).
  3. **Test:** once Resend shows Verified, send one invite to a Gmail and one to an Outlook address, and check neither lands in spam.
  4. **Vercel:** set `INSTITUTION_REPLY_TO_EMAIL=hello@medlabinteractive.com` (it's already set locally).

### Phase 2: still to build
- [x] **Curriculum is chosen in the case library.** With a class selected, admins add or remove units and set or remove a plan; units show "In curriculum". The class Curriculum tab is a read-only summary with a link to the library.
- [x] **Free practice switch for each class** (on by default), on the class Curriculum tab. Off: students can open only their curriculum and assignments; other units show as locked, and opening one directly explains why.
- [x] **Assignments inside classes:** educators assign from the curriculum, schedule a plan, change deadlines, archive; each assignment shows every student's status. Overview shows "Due this week".
- [x] **Curriculum, free practice and join codes tested end to end** on the live database (11 checks) and in the browser. Fixed on the way: joining by code always failed, because it asked for a seat-limit column that doesn't exist.

## Phase 3: No unfinished screens
- [ ] **Remove "Coming soon":**
  - student Shop page: remove it, or hide it from navigation;
  - admin Settings page;
  - Practice and ECG page tiles that lead nowhere.

  The coming-soon X-ray units stay as they are; they're honest and labelled.
- [ ] **Student "More" page:** replace the placeholder content with real data, or remove those sections.
- [ ] **Clinical workup** (labs, exam, ordering tests): finish it, or change the copy to match what exists. Decide after looking at what's there.
- [ ] **Student billing:** for students in an institution, hide personal billing and upgrade prompts, because the school pays.
- [ ] **Click-through as each role**, in the browser, at desktop width and on a phone. Fix everything found.
  - **Student:** every ECG and X-ray unit, assignments, progress, the AI tutor.
  - **Educator:** library, assign, analytics, competency report (print view and CSV).
  - **Institution admin:** courses, students, faculty, settings, reports.
- [ ] **Support page:** a real contact email and a short help page.
- [ ] **Accessibility pass:** keyboard navigation, focus states, contrast, labels. The full VPAT comes later.

## Phase 4: Reliable
- [ ] **AI tutor:**
  - timeouts;
  - a retry, then a calm fallback message when the provider fails;
  - a per-student daily limit;
  - a monthly cost cap with an alert.
- [ ] **Error monitoring:** Sentry, free tier. **(You)** create the account and give Claude the DSN.
- [ ] **Uptime check** on the app and the marketing site, with an email alert. **(You)** create the account.
- [ ] **End-to-end tests (Playwright)** for:
  - the setup link through to an admin with a course;
  - the CSV import through to a student account;
  - an assignment through to a student completing it and faculty seeing the score;
  - switching an institution's access off.
- [ ] **Checks on every push:** type checks, unit tests and both builds, run in GitHub Actions.
- [ ] **Backups and logs.** Confirm Supabase daily backups are on. Check that row-level security covers every table holding student data.
- [ ] **Load check:** 150 students starting the same assignment within a few minutes.

## Phase 5: Ready to sell
- [ ] **Invoices.** An invoice template, plus a purchase-order process written down. **(You)** decide how you'll get paid: Stripe invoice, bank transfer, or both.
- [ ] **Pilot agreement.** One page covering the $2,500 semester pilot, what's included, and the credit toward an annual contract. **(You)** approve.
- [ ] **Sales kit:**
  - a one-page summary;
  - the Security page as a PDF;
  - a demo script;
  - the student sheet;
  - an onboarding checklist for the school.
- [ ] **Marketing site:**
  - a sitemap and robots file;
  - an attributions page (NIH ChestX-ray14);
  - a quality pass across every page.
- [ ] **Production check. (You)** confirm with Claude:
  - environment variables are set;
  - the production database has migrations applied;
  - the demo workspace works on the live domain.

**Launch is done when** a fake university runs through the six steps in "The goal" on production, with no help, and the end-to-end tests pass.

---

## After launch: the MedLab standard
Three pieces that work together, each simple enough to adopt anywhere. Free and public, so they spread; MedLab is where they're taught and measured.

1. **The MedLab Read.** A fixed seven-step way to read an ECG: rhythm, rate, axis, intervals, chambers, ischaemia, conclusion. A one-page card and a scoring rubric for each step. Every MedLab case already follows it. Publish it openly, so OSCEs, textbooks and other schools can cite it.
2. **MedLab Levels.** Four levels of ECG competence, each defined by what the reader can reliably identify and a pass mark:
   - Level 1: normal ECG, rate and rhythm;
   - Level 2: axis, intervals and blocks;
   - Level 3: ischaemia, infarction and common arrhythmias;
   - Level 4: acute and complex cases under time pressure.

   Each level has an assessed exam, built on exam mode (Phase 3). Students list "MedLab ECG Level 3"; schools can set a level as a graduation requirement.
3. **The MedLab Score.** One 0–100 number for each competency, scored with the Read's rubric, so it means the same thing at every school. Schools see where their cohort sits against an anonymised benchmark. The Levels are thresholds on this score.

Order: publish the Read first, since it costs nothing and everything else builds on it. Then the Score, from the data MedLab already collects. Then the Levels, once exam mode exists. Later, the same three for the chest X-ray.

## After launch: what makes MedLab hard to cancel
1. **Exam mode:** a different ECG for every student. Plan: `docs/plans/exam-mode.md`. This leads the demo once it exists.
2. **LMS integration (LTI 1.3).** Plan: `docs/plans/lms-integration.md`. Build it when a pilot school asks, starting with their LMS.
3. **Report a problem with an image,** with automatic hold for review. Plan: `docs/plans/image-reporting.md`.

## Radiology (runs alongside)
- [ ] Review more films, so the remaining units can launch: 3, 6, 7, 8, 10, 11 and 12. Pneumothorax, collapse, nodules and line placement especially.
- [ ] Get a second opinion on the 319 "unsure" films, from a volunteer clinician when one is found.
- [ ] Move the library to Cloudflare R2 once it grows.
- [ ] Source CC0 or CC BY images for unit 6 (mediastinum), nodule character and free gas.
- [ ] Delete the 42 GB of NIH archives from the Mac once the library is final.
- [ ] CT: a later, separate project.

## Open decisions (You)
- [ ] Rewrite git history to remove the old datasets (about 2.5 GB)? This needs a force-push.
- [ ] `medlab-edu-full-analytics-2026-02-26-2.pdf`: keep it out of git, or delete it?

## Done
- **Phase 1:**
  - commits pushed to `medlab2`;
  - both production builds pass;
  - old datasets removed from git;
  - ECG sheets fixed in size;
  - portal walkthrough done;
  - semester plans skip units that aren't live.
- **Marketing site:**
  - new landing hero;
  - RhythmLab;
  - Radiology section with real films;
  - Curriculum page rebuilt;
  - Security page.
- **Chest X-ray partial launch:** units 1, 2, 4, 5 and 9, from 137 reviewed NIH films.
- **Portal:**
  - case library;
  - semester plans;
  - competency report.
