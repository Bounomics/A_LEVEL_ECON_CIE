# Bounomics · Economics 9708 question bank

Open **index.html** in a browser with the entire folder intact. The bank uses local files. No installation, API key, remote fonts or AI service is required. If local HTML is restricted, run `python -m http.server 8000 --bind 127.0.0.1` in this folder and open `http://127.0.0.1:8000/`.

## Embed on a site

Upload this folder, including images, to a static HTTPS host that permits framing by your site. Replace the example address below with the hosted address. GitHub repository pages display source files and cannot serve as the iframe address. Check distribution rights for the Cambridge questions before making the site public.

```html
<iframe
  title="Bounomics Economics question bank"
  src="https://bounomics.github.io/A_LEVEL_ECON_CIE/question-bank/practice.html"
  width="100%" height="980"
  style="border:0;display:block"
  allowfullscreen>
</iframe>
```

For a lesson, append `?level=AS&topic=1.1` or `?level=A2&topic=7.1`. Use `?mode=worked` for questions with explanations. Students can change the initial filters. Online embedding requires the host, while the downloaded folder works offline.

## Coverage and scoring

- 1,890 exam references from 2021–2025. Topic assignments follow the two repository indexes. Variants retain their original question numbers.
- 1,884 scorable answers from the matching Cambridge mark schemes. The archive contains removed questions 22 and 30 from 9708/11 June 2023 and discounted questions 4, 6 and 8 from 9708/12 June 2024 and 2 from 9708/14 June 2025.
- All 1,884 scored questions have offline worked solutions. The six unscored archive items have no official answer. Competition review opens the solution automatically for missed questions. Students can expand it for correct answers too. The 37 scored questions in 1.1 and 7.1 also have separate explanations for each option. These are independent teaching notes.
- Two published keys appear inconsistent with the printed figures. November 2023 Paper 13 Q24 gives A although the printed exchange ratio is ½ Y per X. November 2025 Paper 13 Q17 gives B although the figures imply $316bn (C). The explanations flag both and scores retain the published keys.
- Choose A–D, then check. Revealing without choosing does not affect the score. The retry filter uses the latest checked attempt per question. Saves and attempts stay in browser storage when available. Clearing site data clears progress. Some embedded browsers restrict storage. This is a revision tool with client-side answers, unsuitable for secure assessment.

## Revised PDFs

Use the [iframe snippet](embed.html) for GitHub Pages. Run `python build_embed.py` after updating the bank to refresh practice.html and its asset versions. For a different host, use its absolute HTTPS address. To start with supply elasticity use `?level=AS&topic=2.3`. The bank displays PDF pages and sequence numbers and includes Mixed revision and Supplement filters. Unscored questions only appear in Archive.

Run `python sync_topics.py` after changing the two PDF indexes. This rebuilds the topic and page assignments without changing answer keys or worked solutions.

## Add explanations

Add a property to `worked` in **explanations.js** for each new solution. For example, the key for `9708_s22_qp_11_Q03` is `s221103` (session, variant, two-digit question). Use plain text and escape embedded quotes. The worked filter updates automatically. Run `node check_explanations.cjs` to check coverage and refresh [coverage.csv](coverage.csv). Diagrams live in `diagram()` in **diagrams.js**.

## Competition

Open [competition.html](competition.html) or select **Enter competition** from the practice bank. You can preselect a test with `?test=AS`, `?test=A2` or `?test=Complete`. Quick tests use `?test=AS_10` and `?test=A2_10`, each with a separate leaderboard and ten randomly selected distinct subsections. Full mode selects one scored question per numbered subsection (29 AS, 24 A2, 53 complete). All answers must be selected. After submitting, review each answer and open worked explanations where available. The stopwatch counts up. The top 20 nicknames are ranked by highest score, then by fastest time in whole seconds. Exact ties share a place. Each nickname keeps its highest scoring attempt (fastest on a tie) per mode. Earlier untimed records are excluded. Class time runs from server issue to receipt of answers, so network delay can make it slightly longer than the browser clock.

```html
<iframe title="Economics challenge" src="https://bounomics.github.io/A_LEVEL_ECON_CIE/question-bank/competition.html" width="100%" height="1050" style="display:block;border:0;background:white"></iframe>
```

### Connect a Google Sheet

1. Create a private spreadsheet at https://sheets.new. Select **Extensions → Apps Script**.
2. Replace the example contents of Code.gs with the entire [generated Code.gs](leaderboard/Code.gs). Save. Select **setup**, click **Run** and authorise it in your Google account. Check for the **MCQ Scores** tab.
3. Choose **Deploy → New deployment → Web app**. Execute as yourself and choose **Anyone** for access if your school permits public web apps. Deploy and copy the web app URL ending in `/exec`. Keep the spreadsheet private.
4. Set `endpoint` at the top of competition.js to that public URL in quotes. Run `python build_embed.py` and publish the updated files. Open the competition in two browsers. Both should show **Class** and display the same scores after refreshing. Leave the endpoint empty for browser-only rankings.
5. To upgrade an existing deployment for timers, replace Code.gs, run setup again to add the Seconds column, then deploy a new version under Manage deployments. If the question pools change, regenerate the files, replace the script with the updated Code.gs, and deploy a new version under **Manage deployments**. Use `node leaderboard/test.cjs` for local checks with simulated Google services.

Use unique aliases only. Scores and nicknames can be viewed by anyone with the web app address. The private spreadsheet stores the date, test, alias, marks, total, attempt ID and elapsed seconds. Clear the data rows below the heading to restart all rankings. Public access allows repeat attempts and impersonation. This is for informal revision, since the practice bank also contains the answer key. Google quotas apply. Finish in one sitting. Reloading loses progress and Google can evict cached attempts before six hours.

## Three paper-group tabs and printable test builders

The main navigation contains three tabs in order: **Papers 1 & 3**, **Papers 2 & 4**, and **Competition**.

- Papers 1 & 3: [MCQ review](practice.html) and [Build printable test](mcq-builder.html) are two tools within the first tab. The builder uses only the 1,884 scorable MCQs and their original question images; the six unscored archive entries remain in MCQ review. All 1,860 imported MCQ references were matched without changing the existing review or competition classifications, answer keys, or attempt storage. Choose the classification filter to compare the original review topics with the new imported labels.
- Papers 2 & 4: [Written question builder](test-builder.html) contains only the 688 unique written prompts (three duplicate mark-scheme notes were excluded). It does not load the MCQ bank or MCQ metadata. Each written question prompt links directly to its exact mark-scheme PDF page, including in teacher copies; student prints have plain question text and no mark-scheme links.
- Competition: [Competition](competition.html) is the third tab. Competition logic and leaderboards are unchanged.

The two printable test baskets are independent and kept in browser session storage where available.

Select questions, reorder them in the basket, then print a student paper or a teacher copy from the preview. The teacher copy includes the existing official MCQ keys and links to the relevant mark schemes. The student paper does not include keys or mark-scheme links. Imported written prompts are extracted from mark schemes; compare them with the original question paper and attach necessary source material (especially for data-response questions) before using the test. No secure online assessment or additional student tracking is introduced.

Embed the written-question page separately using:

```html
<iframe title="Economics Papers 2 and 4" src="https://bounomics.github.io/A_LEVEL_ECON_CIE/question-bank/test-builder.html" width="100%" height="1050" style="display:block;border:0" allowfullscreen></iframe>
```


## My progress — private browser checklist

The review bank and both test builders show an expandable progress dashboard with counts and completion per syllabus topic for the selected level. MCQs update automatically when an answer is checked; revealing an answer without choosing does not count. Successful competition submissions also record those MCQ attempts locally. The latest checked answer determines Correct or Incorrect. The six unscored archive questions do not count towards progress. The existing saved-question and attempt records under `bounomics-v1` are retained.

For Papers 2 & 4, use the **My progress** dropdown on each question (Not attempted, Attempted, Self-marked). Opening the mark scheme does not mark a question as attempted. Use the progress filter to find questions still needing practice or self-marking.

Progress uses browser local storage, and is not sent to a teacher dashboard or new service. Shared computers share the same browser profile; use separate profiles or separate devices where appropriate. Clearing browser data or browsing in a private/restricted session may lose progress. Export a JSON backup from either dashboard; it includes both paper groups and saved MCQs. Import merges records, preferring the newer timestamp where available (existing local records win when the age is unknown). No account or server is required for this checklist. The existing competition leaderboard is unchanged.
