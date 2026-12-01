# Data retention and deletion policy

> **Draft.** This is not legal advice. Check it against what we actually do before publishing it or sending it to a school.

This policy says how long MedLab keeps each kind of data, and how it is deleted.

## How long we keep data

| Data | Kept for | Then |
|---|---|---|
| Institution data: classes, memberships, assignments, attempts, scores, AI tutor conversations | As long as the institution's agreement is active | Deleted within 30 days of the agreement ending or a written request |
| Accounts of people invited by an institution | As long as they belong to an active institution | Deleted with the institution, unless they belong to another institution or pay for MedLab themselves |
| Individual student accounts and practice history | As long as the account is active | Deleted within 30 days of the student deleting their account |
| Pending invitations and setup links | Until used, revoked or expired | Removed with the institution |
| LMS and API credentials | Until disconnected | Revoked and deleted on disconnection or with the institution |
| Server and access logs | [30] days on the hosting provider | Rolled off automatically |
| Database backups | [7–30] days, on the provider's rolling schedule | Overwritten |
| Access requests from schools that never became customers | [12] months | Deleted |
| Invoices and payment records | As long as tax law requires, usually [5–7] years | Deleted |
| Anonymised, aggregate statistics | Indefinitely | They identify no person or institution |

## How deletion works
- **A whole institution.** A MedLab team member opens the institution in the platform admin, exports the data if the school wants a copy, and deletes it. The deletion removes:
  - every class, membership, assignment, attempt, invite, integration and API key;
  - the institution's audit log;
  - the institution itself.

  It also deletes people's accounts, except for anyone who belongs to another institution or pays for MedLab themselves. A deletion receipt (counts per table, who deleted it and when) is written to the server log, and we email a confirmation to the school.
- **A single student, at the institution's request.** We delete the student's account and practice history within 30 days. Removing a student from a class in the portal takes away their access, but doesn't delete their past attempts, so the class record stays complete.
- **A student's own account.** Deleted from the app, or by emailing hello@medlabinteractive.com.

## Exports
An institution administrator can download everything the institution holds at any time, from **Settings, then Export all data**. Faculty can export attempts and reports as CSV from the Reports page.

## Requests
Email **hello@medlabinteractive.com**. We confirm within [5] working days and complete deletions within 30 days.
