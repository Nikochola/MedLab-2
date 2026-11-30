# Report a problem with an image

## What it does
Every X-ray in MedLab gets a small **Report a problem** link. A student or educator who thinks a film is wrong says why. Once enough reports arrive, the film is pulled from rotation automatically until someone checks it.

## Flow
1. **Report.** Under each film: "Report a problem". One tap opens a short form with these reasons:
   - wrong diagnosis;
   - wrong side or location;
   - the marker is in the wrong place;
   - poor image quality;
   - other (free text).
2. **Hold.** A film is held (taken out of new cases and exams) when either of these happens:
   - one report comes from an educator;
   - three reports come from different students within 30 days.

   Students part-way through a case with that film can still finish it. A held film is never shown again until it's reviewed.
3. **Review queue.** An admin page (`/internal/image-reports`) lists held films with the reports, the reason and the current label. Each film can be:
   - **kept**, with the reports dismissed;
   - **relabelled**, by fixing the finding, location or marker;
   - **retired** for good.
4. **Close the loop.** When a reported film is fixed, the reporter gets a short note in the app: "Thanks — we corrected this film." That makes people more willing to report.

## Data
- **`xray_image_reports`:** id, image_id, user_id, role, reason, comment, created_at, status (open / dismissed / actioned).
- **`xray_images`:** add `status` (live / held / retired), `held_at`, `review_note`, and `label_version` so we know which label each attempt saw.
- Attempts on a film that was later relabelled are flagged in the student's history and left out of the competency report.

## Abuse
- One report per user per image.
- A per-user daily cap of 10 reports.
- Educator reports carry more weight than student reports.

## Build
About 3–4 days, alongside switching X-ray to real images (Radiology track, TODO.md).

## On the site
The Curriculum page's review line can add: "Anyone who spots a problem can report a film, and it's held until it's checked."
