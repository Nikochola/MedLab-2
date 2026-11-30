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
- [ ] **(You) Make sure these addresses receive mail:** support@, privacy@, security@, sales@, legal@, access@ and priority@ at getmedlab.com.

## Phase 2: Onboard a signed school
Most of this already exists. The work is checking it end to end and closing the gaps.

- [ ] **Request alert.** Email us whenever someone submits a request (`app/api/institution/request-access`). Rate limiting is already in place.
- [ ] **Approval.** Check the approval flow from `/internal/institution-requests` to the setup link. Add "resend" and "extend" for expired links.
- [ ] **Setup links.** Clear screens for expired and already-used links, saying what happened and who to contact.
- [ ] **Onboarding wizard.** Click through it as a new admin. Cut or merge any step that isn't needed.
- [ ] **Student sheet.**
  - A downloadable template (CSV and Google Sheets) that matches the importer's columns: `student_email`, `student_name`, `educator_name`, `educator_email`.
  - A short guide to filling it in.
  - A download link next to "CSV import".
- [ ] **Import check.** Import 150 students. Confirm the invites send, the import doesn't time out, and errors are clear.
- [ ] **Join code for each course.** A fallback for students the sheet missed.
- [ ] **Sign in with Google and with Microsoft,** limited to the school's own email domain. This answers most SSO questions. **(You)** create the two sign-in apps, in Google Cloud and in Azure. SAML stays "on request", set up per school with its IT team.
- [ ] **Onboarding wizard billing:** the wizard asks for card details. Make invoice or purchase order the default for institutions, and remove the card fields if nothing uses them.
- [ ] **Getting-started checklist** on the admin overview:
  - create a course;
  - invite faculty;
  - import students;
  - assign the first unit.
- [ ] **Empty screens.** Every portal page with no data offers one clear next action.
- [ ] **Emails. (You)** Verify the sending domain in Resend: SPF, DKIM and DMARC for `getmedlab.com`. Then send a test invite to Gmail and to Outlook, and check it doesn't land in spam.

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
