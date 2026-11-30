# LMS integration: Canvas, Moodle, Blackboard, Brightspace

## Where it stands today
- The portal's Integrations page can connect a **Canvas or Moodle** course with an access token. It then syncs the roster **one way**: LMS students are invited into the mapped MedLab class.
- Tokens are stored encrypted with AES-256-GCM (`src/server/institution/growth.ts`).
- **Missing:**
  - students opening MedLab from inside the LMS;
  - scores flowing back to the LMS gradebook;
  - Blackboard and Brightspace (D2L);
  - a setup that IT departments accept. Personal access tokens are tied to one staff member's account and expire. IT will push back on them.

## What universities expect
**LTI 1.3 with LTI Advantage.** It is the standard every major LMS supports, and IT teams recognise it. It has three parts:

| Part | What it does | Why it matters |
|---|---|---|
| **LTI 1.3 launch** | Students and faculty click a MedLab link inside their LMS course and arrive already signed in, in the right class | No separate accounts or invites; this removes most onboarding friction |
| **Names and Role Provisioning Services (NRPS)** | MedLab reads the course roster and roles from the LMS | Replaces today's token-based roster sync |
| **Assignment and Grade Services (AGS)** | MedLab creates gradebook columns and posts scores back | Exam and assignment scores land in the official gradebook automatically |

Deep Linking (LTI 1.3) also lets faculty pick a MedLab unit or exam from inside the LMS and drop it into their course as an assignment.

## Plan

### Phase 1: LTI 1.3 launch and roster (about 2 weeks)
1. **Tool registration:** an admin page in the portal shows MedLab's client details (issuer, JWKS URL, login URL, redirect URL) for the university's LMS admin to paste in. MedLab stores the platform's issuer, client ID, deployment ID, JWKS URL and auth endpoints.
2. **Launch flow:**
   - OIDC login initiation, then `/api/lti/launch`;
   - validate the id_token against the platform's JWKS (signature, nonce, expiry, deployment ID);
   - map the LTI user to a MedLab user (create one if they're new) and the LTI context to a MedLab course, using the existing `courses` and `course_memberships` tables;
   - map LTI roles: Instructor becomes Educator, Learner becomes Student, Administrator becomes Institution admin.
3. **Roster through NRPS:** pull the members on launch and nightly. Keep the token-based Canvas/Moodle sync only as a fallback for schools that cannot do LTI.
4. **Security:** signing keys rotated, nonces stored to stop replays, and the launch audit-logged in `institution_audit_events`.

### Phase 2: grades back to the LMS (about 1 week)
1. **Deep Linking:** faculty choose a MedLab assignment, unit or exam from inside the LMS. MedLab returns a resource link with a line item, and the gradebook column appears.
2. **Score passback through AGS:** when a student finishes an assignment or submits an exam, post the score to the line item. Retry with backoff, show the status for each score in the portal, and let faculty resend.
3. **Mapping:** percentage scores by default. Exams post their points total.

### Phase 3: certify and document (about 1 week, alongside Phase 2)
1. Test against **Canvas, Moodle, Blackboard Learn Ultra and D2L Brightspace**. All four offer free developer or sandbox instances.
2. Apply for the 1EdTech LTI Advantage certification. Many procurement checklists ask for it.
3. Write setup guides for each LMS (one page each, with screenshots), and add LTI 1.3 to the Security page's procurement list.

## Data model changes
- **New `lti_platforms`:** institution_id, issuer, client_id, deployment_ids, auth_login_url, auth_token_url, jwks_url, status.
- **New `lti_contexts`:** platform_id, context_id, course_id, line_items (jsonb).
- **New `lti_users`:** platform_id, lti_sub, user_id.
- **New `lti_grade_posts`:** for the retry queue and status. Fields: line_item, user, score, status, last_error.
- Keep `institution_integrations` for the token-based fallback.

## Libraries
Use a maintained LTI 1.3 library for the token and JWKS handling instead of writing it from scratch, for example `ltijs` or `ims-lti`. Check that it is maintained and works on Vercel serverless before choosing; if it does not, implement the core flow with `jose`. It is about 300 lines.

## Done when
A faculty member in a Canvas sandbox adds a MedLab exam through Deep Linking, a student launches it from Canvas without signing in, finishes it, and the score shows up in the Canvas gradebook. The same works in Moodle.

## Marketing once it's live
- Landing page: "Works inside Canvas, Moodle, Blackboard and Brightspace".
- Security page: add "LTI 1.3 / LTI Advantage" to the procurement list as ready.
- The procurement FAQ.
