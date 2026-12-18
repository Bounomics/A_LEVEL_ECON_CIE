# Bounomics AS Economics — local assessment prototype

A separate, original assessment interface using the **existing** repository assets. No original files are changed. Do not upload this folder to GitHub Pages as a working tester: it requires the Node server. No new answer-key file or student record is committed.

## Try the preview

1. Download/clone this repository on the prototype branch (including the existing question bank).
2. Install Node.js 20 or newer, if needed.
3. In the repository root run:

    ```sh
    node assessment-prototype/server.mjs
    ```

4. Open **http://127.0.0.1:8080**. Choose a fictional Demo A, B or C, select topics and start a test. For example Unit 2.4 is preselected; Individual syllabus topics, year, session and retry filters are supported.
5. Revision mode marks each checked answer immediately and locks it. Exam practice allows 90 seconds per question (prototype default; change as needed), delays feedback until submission, scores omissions as incorrect and submits when the timer expires.
6. Inspect My revision guide and Teacher dashboard after a test; switch demo profiles to simulate a class. Export demo aggregates as CSV. Results live in server memory and reset on restart.

Run `node assessment-prototype/smoke-test.mjs` while a fresh server is running; it creates demo attempts. The tests intentionally use only fictional profiles. `BANK_ROOT` can point to the existing repository root and `PORT` can override 8080.

## Inventory verified against main

- 930 separately cropped Paper 1 PNGs, 2021–2025, May/June and Oct/Nov. All 930 AS IDs in `question-bank/data.js` match a filename in `PAPER_1_MCQ_IMAGES/<session>/`.
- 924 scorable AS questions, six unscored (excluded from tests).
- 29 numbered subtopics, plus Mixed revision and Supplement. Mixed revision is opt-in; Supplement is deliberately excluded.
- 32 Paper 1 PDF mark schemes in `MS` across the ten session folders; every indexed paper has a corresponding mark scheme filename. One additional mark scheme is not represented by an image paper.
- `AS_PAPER_1_MCQ_BY_UNIT/Question index.csv` and its README document the existing revised teaching-order classification. It is reused instead of guessing topics from the question number.
- `question-bank/data.js` already combines exam ID, session, variant, question number, topic, answer and PDF location. The existing README states the keys were matched to official schemes; the prototype has not independently re-marked each PDF.
- Existing `question-bank/explanations.js` contains partial worked solutions, not comprehensive explanations.
- Counts describe the observed repository snapshot and will update at server startup from data.js. The smoke test pins the verified snapshot counts.

## Security boundary: local preview only

This server binds exclusively to 127.0.0.1. It has no real authentication and the three demo profiles are deliberately selectable. The demo teacher screen is not an access-controlled teacher role. There is no real pupil data collection, durable database, public hosting or production claim. The server exposes only named frontend assets, image routes and API endpoints; it does not serve data.js. Individual attempts are scoped to random HttpOnly SameSite demo session cookies. The API returns no answer before a revision check or completed test. It keeps exam timing and scoring server-side. It is not proctoring software.

**Important:** the existing repository is public and the existing client-side bank already includes answer keys. Students can independently retrieve those keys, view mark schemes, or search exam references. Therefore even server-side grading cannot make this existing bank a closed-book assessment. Do not use real student names, emails or grades here. Do not use this for secure summative tests. Do not make this server publicly reachable.

## Production design (not provisioned)

Use school-approved hosting and identity provider (Google Workspace or Microsoft Entra school accounts), an authenticated backend and school-approved database. Keep the question library/answer key outside the public frontend and confirm permission to distribute copyrighted Cambridge examination material, including already-public resources. Schools should determine data residency, retention, access, consent/notice, deletion and vendor review requirements before adopting this.

Suggested schema:

| Table | Purpose / access |
|---|---|
| profiles | identity-provider ID, role; no self-service role elevation |
| classes, class_members | class/teacher association, enrolled learners |
| questions | ID, primary topic, prerequisites, year/session/variant, approved image object reference; authorized reads |
| answer_keys | answer and verified explanation; grading service only |
| assignments | teacher-owned class, question selection, deadline, feedback policy |
| attempts | student ID, assignment ID, started/expiry timestamps, state |
| responses | unique attempt + question, selected choice; write via validated server |
| results | immutable submitted score, per-topic breakdown; owner/assigned teacher read |
| audit_events | access/change logs, retention controlled by school |

Authorization: sign-in validates issuer/audience and school membership; backend checks ownership/class membership each request. Teachers only see enrolled classes; learners only see their own attempts/results. Database row-level policies enforce the same boundaries. The grading service handles answer checks, deadline enforcement and atomic/idempotent submissions. Do not accept scores from clients. A timed exam should release feedback only according to assignment policy (possibly after class deadline), not expose keys while active. Protect media with authorized or signed requests if needed. Use HTTPS, CSRF protection, rate limits, backups, secure cookies, audit logs and explicit retention/deletion. Test role isolation with two teachers/two classes and multiple students before onboarding.

## Metadata and decisions still needed

- Validate primary classification and prerequisite concepts at individual-question level; current numbering follows existing teaching order but there is no explicit prerequisite list or reviewed-through unit field. Mixed revision must not be assigned early.
- Verify every answer against official PDF (existing index mapping was reused, not recomputed), and visually confirm every crop; inventory checks do not prove image quality.
- Difficulty, detailed distractor explanations and direct lesson links are not consistently available. Add reviewed metadata in restricted backend.
- Decide course/class roster, assignment and feedback rules, actual timing, accommodations, assessment availability, school-approved SSO and backend/provider, retention, and allowed use of Cambridge assets.
- Replace demo in-memory storage with durable authorized storage, add actual teacher assignments, and test accessibility of question images (review accessible text/diagrams).
- Existing public answer keys undermine test security; any private assessment bank should use material not publicly answerable and be separately permissioned. Merely removing keys from a current branch does not remove Git history or existing copies.
