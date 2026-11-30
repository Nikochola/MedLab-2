# Data Processing Agreement

> **Draft template.** This is not legal advice. Fill in everything in [square brackets] before you send it. If a school's legal team sends its own DPA, read it against this one: the facts in Schedules 2 and 3 must stay true.

This Data Processing Agreement ("DPA") forms part of the agreement for the MedLab service (the "Agreement") between:

- **[Institution legal name]**, of [address] (the "Institution"); and
- **[MedLab legal entity name]**, of [registered address] ("MedLab").

## 1. Roles
1.1 The Institution is the **controller** of the personal data that it, its staff and its students provide to MedLab, or generate in MedLab, through the Institution's workspace ("Institution Data").

1.2 MedLab is the **processor** of Institution Data. MedLab processes it only to provide the service described in the Agreement, and on the Institution's documented instructions. The Agreement and this DPA are those instructions.

1.3 For institutions subject to FERPA, MedLab acts as a "school official" with a legitimate educational interest under 34 CFR § 99.31(a)(1). MedLab is under the Institution's direct control with respect to the use and maintenance of education records.

## 2. What MedLab will do
2.1 Process Institution Data only as described in Schedule 1, and never for advertising, for profiling unrelated to the service, or for sale.

2.2 Not use Institution Data to train artificial intelligence models, and not allow any sub-processor to do so.

2.3 Make sure everyone at MedLab with access to Institution Data is bound by confidentiality. Production access is limited to named team members who need it to run or support the service.

2.4 Apply the security measures in Schedule 2.

2.5 Help the Institution respond to requests from individuals exercising their rights (access, correction, deletion, export), within [10] working days of a request.

2.6 Tell the Institution without undue delay, and in any case within **72 hours**, after becoming aware of a personal data breach affecting Institution Data. MedLab will give the information the Institution reasonably needs to meet its own obligations.

2.7 Give the Institution the information it reasonably needs to show compliance with this DPA, including by answering a reasonable security questionnaire once a year.

## 3. Sub-processors
3.1 The Institution authorises the sub-processors listed in Schedule 3.

3.2 MedLab will give at least **30 days' notice** of a new sub-processor, by email to the Institution's administrator. If the Institution objects on reasonable data-protection grounds, the parties will discuss it in good faith. If they can't resolve it, the Institution may end the Agreement and receive a pro-rata refund of prepaid fees.

3.3 MedLab imposes data-protection terms on each sub-processor that are at least as protective as this DPA, and remains responsible for their performance.

## 4. International transfers
Where Institution Data is transferred out of the EEA, UK or Switzerland to a country without an adequacy decision, the parties rely on the European Commission's Standard Contractual Clauses (Module 2 or 3, as applicable) and the UK Addendum. These are incorporated by reference.

## 5. Return and deletion
5.1 At any time, the Institution's administrator can download a full export of Institution Data from the portal (Settings, then "Export all data").

5.2 When the Agreement ends, or on the Institution's written request, MedLab will delete Institution Data within **30 days**, and confirm the deletion in writing. This covers:
- classes, memberships, assignments, attempts, invites and integration credentials;
- the accounts of people who belong to no other institution and have no paid plan of their own.

5.3 Encrypted backups are overwritten on the provider's rolling schedule, within [7–30] days of deletion. MedLab will not restore deleted Institution Data except to recover from a disaster, and will delete it again if that happens.

5.4 MedLab may keep anonymised, aggregate statistics that cannot identify an individual or the Institution.

## 6. Liability and term
This DPA lasts as long as MedLab processes Institution Data. The liability provisions of the Agreement apply to this DPA. If this DPA and the Agreement conflict on data protection, this DPA wins.

## Signatures

| | Institution | MedLab |
|---|---|---|
| Name | | |
| Title | | |
| Date | | |
| Signature | | |

---

## Schedule 1: Processing details

| | |
|---|---|
| **Purpose** | Providing clinical reasoning practice, assessment and faculty reporting to the Institution's students and staff |
| **Data subjects** | The Institution's students, educators and administrators |
| **Personal data** | Name, email address, institution role, class membership; case attempts, answers, scores, time spent and AI tutor conversations; sign-in records and server logs |
| **Special category data** | None intended. Cases are fictional; students should not enter real patient information. |
| **Duration** | The term of the Agreement, plus up to 30 days for deletion |

## Schedule 2: Security measures
- **Encryption:** TLS 1.2 or later in transit. The database and backups are encrypted at rest (AES-256) by the infrastructure provider.
- **Isolation:** each institution's data is separated with row-level security in the database. Every query from the portal is scoped to the signed-in user's institution and role.
- **Access by role:**
  - students see only their own work;
  - educators see only their classes;
  - administrators see only their institution.
- **AI tutor:** every request to the AI provider is stripped of names, email addresses, identifiers and URLs before it leaves MedLab. The provider (Groq) doesn't retain API inputs by default or train on them.
- **Secrets:** LMS and API credentials are stored encrypted (AES-256-GCM). API keys are stored only as hashes.
- **Authentication:** passwords are hashed by the authentication provider. Setup and invitation links expire and work once.
- **Backups:** daily, managed by the database provider.
- **Abuse protection:** public forms are rate-limited.
- **Staff access:** limited to named team members, through accounts protected by multi-factor authentication.

## Schedule 3: Sub-processors

| Sub-processor | Purpose | Data | Location |
|---|---|---|---|
| Supabase | Database, authentication, file storage | Account details, coursework, scores | [Region of the Supabase project] |
| Vercel | Hosting the MedLab apps and teaching images | Requests in transit, server logs | United States / global edge |
| Groq | AI tutor replies, from open models | Case content and the student's answer, with identifiers removed; not retained or used for training | United States |
| Resend | Invitation and account email | Name and email address | United States |
| Dodo Payments | Payments from individual students who pay for themselves (not used for institution accounts) | Billing details of those students only | [Location] |
