# Exam mode: a different ECG for every student

## What it is
Faculty build a timed, locked assessment. Every student gets their own ECGs from RhythmLab: the same diagnosis at the same difficulty, but a different tracing. Copying answers is pointless, and the question bank never leaks or goes stale. MedLab marks it automatically, and the results feed the competency report.

**Why universities buy it:** it moves MedLab from a practice tool into the course's formal assessment, which is a much harder thing to cancel at renewal. No image bank or textbook can do this, because their images are fixed.

## Scope

### Version 1 (ship this)
- **Formative and in-course summative exams.** Timed, one attempt each. Not high-stakes final exams; no full proctoring.
- **ECG questions only.** Radiology joins once the X-ray library is live. One image cannot be varied the way a generated tracing can, so radiology exams would draw from a pool of films instead.
- **Question types:**
  - Rhythm / diagnosis: pick from a list, or type (matched with `validateAnswer`).
  - Intervals: enter PR, QRS and QT, marked within a tolerance (for example ±20 ms).
  - Axis: pick a range.
  - "What do you do first?": a single-best-answer question tied to the diagnosis.
- **No AI tutor during the exam.** Feedback and the attending's explanation unlock after the exam closes, if the educator allows it.

### Later
- Radiology questions from the film pool.
- Accommodations (extra time per student).
- Lockdown-browser compatibility (Respondus, Safe Exam Browser).
- Exam templates shared across an institution.

## How faculty use it
1. **Create:** Assignments, then New exam. Choose the class, the time window, the duration and the number of questions.
2. **Build the blueprint**, which is the list of question slots. Each slot is a diagnosis (or "any from this unit"), a difficulty and a question type. Use a template ("ECG Fundamentals end-of-block, 10 questions"), or pick units from the curriculum.
3. **Preview** three sample versions to see how much the tracings vary.
4. **Publish.** Students see it in their assignments, locked until the window opens.
5. **Review results:**
   - a score for each student;
   - item analysis: % correct for each slot, the most common wrong answer, and how long students took;
   - a competency breakdown;
   - CSV export;
   - scores pushed to the LMS gradebook (see `lms-integration.md`).

## How students take it
- A focused exam screen: no navigation, the tutor hidden, a visible timer, answers saved as they go.
- One question at a time, with a 12-lead and a rhythm strip.
- Students can flag a question and move between questions until they submit.
- When time runs out, the exam submits itself.

## Technical design

### Variation without unfairness
- Each slot is a **target**: a diagnosis plus the parameters that define it. Example: complete heart block, ventricular rate 35–45, QRS under 120 ms.
- For each student and slot, generate with a **seed**: `hash(examId, studentId, slotIndex)`. The tracing is reproducible, so faculty can open exactly what a student saw, and a reload shows the same ECG.
- **Guard rails:** each target has bounds on rate, intervals and noise, so no version is harder than another. A validation step generates the tracing and checks the measured intervals fall inside the bounds; if not, it tries the next seed.
- The correct answer comes from the generation parameters, not from a human key. That is why marking can be automatic.

### Data model (new migration)
- **`exams`:** id, institution_id, course_id, title, instructions, opens_at, closes_at, duration_min, status (DRAFT / PUBLISHED / CLOSED), feedback_policy (NONE / AFTER_CLOSE), created_by.
- **`exam_slots`:** id, exam_id, position, question_type, target (jsonb: diagnosis, parameter bounds, unit_id), points.
- **`exam_sessions`:** one per student per exam. id, exam_id, user_id, seed, started_at, submitted_at, deadline_at, score, status.
- **`exam_responses`:** id, session_id, slot_id, generated_params (jsonb), answer (jsonb), is_correct, points_awarded, time_spent_sec, flagged.
- **Row-level security,** matching the assignment tables: students see only their own session. Educators see sessions in their classes.
- **Write-back on submit:** a summary row goes to `case_attempts` (or a reference to the session), so analytics and the competency report pick exams up with no new reporting code.

### Integrity
- The server owns the timer. `deadline_at` is set at start, and answers after it are rejected.
- The answer key never reaches the browser. Generation parameters are stored on the server, and the client only gets the waveform it needs to draw.
- One session per student, and starting is idempotent.
- An audit trail: start, submit, and focus-loss counts (shown to faculty as information only, never an automatic penalty).

### Where it plugs in
- **ECG rendering:** reuse `ECGDisplay` and `generateECGWaveform` from `@medlab/ecg`. Add a seeded variant so the same seed always produces the same tracing (the engine already uses random jitter).
- **Marking:** reuse `src/lib/answerValidation.ts` for typed diagnoses, and add interval and axis tolerance checks.
- **Faculty UI:** a new tab under `/institution/assignments`. Results reuse the analytics page's components.
- **Student UI:** a new route, `/exam/[examId]`, with the app shell's navigation hidden.

## Build order (about 3–4 weeks)
1. **Seeded generation** in `@medlab/ecg`, plus a validator for the bounds of each target. Unit-test it, because fairness depends on it.
2. The migration and server functions: create exam, start session, save response, submit, mark.
3. The student exam screen.
4. Faculty creation and blueprint builder, with templates for the existing semester plans.
5. Results: scores, item analysis, CSV, and write-back into the competency report.
6. Gradebook push through the LMS integration.
7. Pilot with one class. Then add it to the marketing site: a landing section, the curriculum page and the procurement FAQ.

## Open questions
- **Clinician sign-off on the target definitions.** For example: what parameter range still counts as "complete heart block" for a pre-clinical exam?
- **Pricing.** Include exam mode in all plans, or keep it for annual contracts? Recommendation: include it. It is the reason to sign.
- **Accessibility.** Screen-reader alternatives for ECG questions are a hard problem. Agree the approach before calling it summative.
