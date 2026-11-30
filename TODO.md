# MedLab: what's left

## Do first
1. Commit what's done and push to `medlab2`. That covers the restructure, RhythmLab, the crash fix, the new landing hero, Radiology on the landing page, the Curriculum rebuild and the Security page.
2. Run the portal walkthrough: seed a demo school, browse the case library, assign a case, apply a semester plan, then open the competency report and check its print view and CSV.
3. Get the X-ray library to the clinician (see Radiology below).
4. Start exam mode. It's the feature that makes MedLab hard to cancel.

## Housekeeping
- [x] Update `LAUNCH_PLAN.md`. It still lists `/institutions`, `/educators`, `/pricing` and `/cases` as built, but the restructure removed them.
- [x] Run a full production build of both apps.
- [x] Remove the old datasets from git (`chest_xray/`, `chest_ct_scan/`, about 18,600 files). They stay in git history; rewriting history is a separate decision.

## Radiology (chest X-ray)
The code is mostly built but switched off. What's missing is real images. Spec: `docs/xray-image-library-spec.md`.
- [x] Find a source the licence allows for commercial use: NIH ChestX-ray14, with credit.
- [x] Write the script that selects candidates: `scripts/xray-library/build_review_queue.py`. It picks 618 across 13 findings.
- [x] Finish the NIH download (in progress) and build the review page (`nih_chest_xray/review/review.html`).
- [x] First-pass review of all 618 candidates: 137 approved, 319 unsure, 162 rejected (`nih_chest_xray/review/first_pass.csv`).
- [ ] Report-a-problem button on every film, with automatic hold for review. Plan: `docs/plans/image-reporting.md`.
- [ ] Second opinion on the "unsure" pile, from a volunteer clinician when one is found.
- [ ] Move the library from `apps/web/public/xray/library` (4.5 MB, served behind login) to Cloudflare R2 once it grows.
- [x] Switch the generator from painted-on findings to picking a real image for the condition. Units draw from `apps/web/src/lib/xray/library.json`.
- [x] Bring back the X-ray pages and units, and add the NIH credit under every image.
- [ ] Add an attributions page.
- [x] Swap the landing page placeholders for real approved films.
- [x] **Partial launch (live now):** units 1, 2, 4, 5 (effusion only) and 9, from 137 reviewed films.
- [ ] **Still to launch:** units 3, 6, 7, 8, 10, 11 and 12. They need more reviewed films (pneumothorax, collapse, nodules and line placement especially).
- [ ] **Deferred until suitable CC0 or CC BY images are found:**
  - unit 6 (mediastinum);
  - benign versus suspicious nodules;
  - free gas under the diaphragm.
- [ ] CT: a separate, later project.
- [ ] Delete the 42 GB of NIH archives from the Mac once the library is final.

## Exam mode (new): a different ECG for every student
Plan: `docs/plans/exam-mode.md`
- [ ] Seeded ECG generation in `@medlab/ecg`, plus a check that every generated version falls inside its target's bounds.
- [ ] Database tables: exams, question slots, student sessions, responses.
- [ ] The student exam screen: timed, locked, saves as students go, no AI tutor.
- [ ] Faculty exam builder with templates.
- [ ] Results: scores, item analysis, CSV, and the competency report.
- [ ] A clinician signs off on what each exam target allows.

## LMS integration (LTI 1.3)
Plan: `docs/plans/lms-integration.md`
- [ ] Students and faculty launch MedLab from inside the LMS, already signed in (LTI 1.3).
- [ ] The class list syncs from the LMS automatically (NRPS). The token-based sync stays only as a fallback.
- [ ] Faculty add MedLab units and exams from inside the LMS (Deep Linking).
- [ ] Scores go back to the LMS gradebook (AGS).
- [ ] Tested on Canvas, Moodle, Blackboard and Brightspace, with a setup guide for each.
- [ ] 1EdTech LTI Advantage certification.

## From request to students practising
- [ ] Request access: send the requester an auto-reply, alert us for each new request, and validate input with rate limiting.
- [ ] Approve or reject a request in one click from the admin page.
- [ ] Resend or extend expired setup links.
- [ ] Cut the onboarding wizard from 6 steps to 3.
- [ ] Clear screens for setup links that have expired or were already used.
- [ ] Bulk invite from a CSV upload.
- [ ] A join code for each course.
- [ ] An invite status table.
- [ ] A "getting started" checklist for school admins.
- [ ] Better empty screens.
- [ ] Invoice or purchase-order billing, since universities rarely pay by card.

## Portal pages
- [ ] Reports: add a date range and a course filter.
- [ ] Support: a real contact email and a link to help docs.
- [ ] Enterprise and Integrations: show only what works today.

## Product
- [ ] Clinical workup (labs, exam, ordering tests): finish it, or change the marketing copy to match what exists.
- [ ] Make the AI tutor reliable, with cost limits and a fallback when the provider fails.
- [ ] Remove the "Coming soon" placeholders.
- [ ] Replace the mock data on the student "More" page.
- [x] ECG sheets: keep them at a fixed size so they don't resize or squish when the window or container changes size.

## Marketing site
- [x] Security page (`/security`), with a link in the header and footer.
- [x] Curriculum page rebuilt.
- [x] Radiology on the landing page, with real reviewed films and the NIH credit.
- [x] Curriculum page shows each unit as a pool of cases (unlimited tracings, or N reviewed films), not "10 min simulation".
- [ ] **Make the promises on the site true, or soften them:**
  - Data Processing Agreement ready;
  - FERPA/GDPR statement;
  - security questionnaire returned in 5 working days;
  - vulnerability reports answered in 2 working days;
  - deletion within 30 days, including a whole institution;
  - Gemini on the paid tier, so student work isn't used for training;
  - the AI tutor receives no names or emails (check what the code actually sends);
  - CSV exports cover everything;
  - every unit clinician-reviewed.
- [ ] Add exam mode and LMS integration to the landing page, the Curriculum page and the Security page's procurement list, once each one works.
- [ ] Sitemap and robots file.
- [ ] Anonymised proof of results, once real numbers exist.
- [ ] Quality pass across all pages.

## What university buyers need
- [ ] A data processing agreement.
- [x] A list of the services that handle student data. It's on the Security page.
- [ ] A data retention and deletion policy.
- [ ] A FERPA/GDPR statement.
- [ ] An accessibility audit, plus the compliance document buyers ask for (a VPAT).
- [ ] Finish SSO, or say plainly that it's available on request.
- [ ] A sales kit.

## Engineering
- [ ] Automated end-to-end tests of the main flows.
- [ ] Type checks and tests on every pull request.
- [ ] Error monitoring and an uptime check.
- [x] Remove the database dump files committed to the repo, after checking them for real user data. (Only an empty schema dump was committed; no user data.)

## Implementation plan

The order:
1. Ship what exists.
2. Let a school start without us.
3. Build the two features that make MedLab hard to cancel: exam mode and LMS grades.
4. Clear procurement.
5. Grow the content.

Durations are rough estimates for one developer. Radiology runs alongside the rest, because its slow part is the clinician's review, not code.

### Phase 1: Ship what's done (2–3 days) — done 30 Nov 2026
1. ~~Commit in small, logical commits and push to `medlab2`.~~ Done.
2. ~~Run a production build of both apps and fix what breaks.~~ Done.
3. ~~Run the portal walkthrough and fix what it turns up.~~ Done.
4. ~~Remove the old datasets and database dumps from git.~~ Done.
5. ~~Update `LAUNCH_PLAN.md`.~~ Done.
6. ~~Fix ECG sheet sizing: draw each sheet at a fixed size and scale it as a whole, as the RhythmLab hero monitor already does.~~ Done.

### Phase 2: A school can start without us (1–2 weeks)
1. Request access: auto-reply, an internal alert, validation and rate limiting.
2. One-click approve or reject, plus resending expired setup links.
3. A 3-step onboarding wizard, with clear screens for expired or already-used links.
4. Inviting people: a CSV upload, a join code for each course, and an invite status table.
5. First run: a "getting started" checklist and empty screens that each offer one clear action.
6. Invoice or purchase-order billing. Sending invoices by hand is fine to start with.

Done when a new school can go from request to students completing an assigned case without help from us.

### Radiology track (runs from now, alongside Phases 2–4)
1. **This week:**
   - finish the download;
   - build the review page;
   - get it to the clinician.
2. **While the clinician reviews** (1–2 weeks of their sessions):
   - switch the generator to real images;
   - set up storage in R2;
   - build the attributions page.
3. **When about 225 images are approved:**
   - upload them;
   - turn X-ray back on for units 1–5 and 7–12;
   - swap the landing page placeholders.
4. **Later:**
   - source images for unit 6, nodule character and free gas;
   - CT.

### Phase 3: Exam mode (3–4 weeks)
1. Seeded ECG generation and the bounds check for each target, with unit tests.
2. Tables and server functions: create, start, save, submit, mark.
3. The student exam screen.
4. The faculty exam builder, with templates based on the semester plans.
5. Results, item analysis, CSV, and write-back into the competency report.
6. Pilot with one class, then put it on the marketing site.

Done when a class sits a 10-question ECG exam, each student gets different tracings, and faculty see marked results and item analysis.

### Phase 4: LMS integration (3–4 weeks, can overlap the end of Phase 3)
1. LTI 1.3 launch and LMS roster sync (NRPS), with role mapping and audit logging.
2. Deep Linking, and scores back to the gradebook (AGS), with retries and a status for each score.
3. Test on Canvas, Moodle, Blackboard and Brightspace, and write a setup guide for each.
4. Apply for LTI Advantage certification. Add it to the Security page.

Done when an exam added in Canvas is launched by a student without signing in, and the score lands in the Canvas gradebook.

### Phase 5: Clear procurement (1 week, alongside Phase 3)
1. A data processing agreement template, and a retention and deletion policy, including a tool to delete a whole institution.
2. A FERPA/GDPR statement, worded carefully.
3. Confirm Gemini is on the paid tier, and check what the AI tutor is sent.
4. Decide on SSO: finish it, or mark it "on request" everywhere.
5. Portal pages: the report date range and course filter, a real support contact, and only working features on the Enterprise and Integrations pages.
6. Export the Security page as a PDF for buyers.

Done when we can answer a university's security questionnaire from documents we already have, and every promise on the site is true.

### Phase 6: Make it reliable (1 week)
1. End-to-end tests for the main flows: request access to first course, invite to analytics, exam start to marked result, LMS launch to grade, and an institution's access being switched off.
2. Type checks and tests on every pull request.
3. Error monitoring and an uptime check.
4. AI tutor: rate limits, cost limits and a fallback when the provider fails.

### Phase 7: Sell (ongoing, starting after Phase 2)
1. The sales kit: a one-page summary, the pilot offer, the security PDF and a demo script. The demo should lead with exam mode once it exists.
2. A marketing quality pass, plus a sitemap and robots file.
3. Start pilots. Once there are real results, add anonymised outcome numbers to the site.

### Phase 8: Grow the product (after the first pilots)
1. Clinical workup: finish it, or change the marketing copy to match what exists.
2. Remove the "Coming soon" placeholders and the mock data on the student "More" page.
3. Radiology in exam mode, drawing from the film pool.
4. An accessibility audit and the VPAT document, before larger contracts.
5. CT.
