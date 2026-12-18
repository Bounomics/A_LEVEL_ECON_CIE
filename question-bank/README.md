# Bounomics · Economics 9708 question bank

Open **index.html** in a browser with the entire folder intact. The bank uses local files. No installation, API key, remote fonts or AI service is required. If local HTML is restricted, run `python -m http.server 8000 --bind 127.0.0.1` in this folder and open `http://127.0.0.1:8000/`.

## Embed on a site

Upload this folder, including images, to a static HTTPS host that permits framing by your site. Replace the example address below with the hosted address. GitHub repository pages display source files and cannot serve as the iframe address. Check distribution rights for the Cambridge questions before making the site public.

```html
<iframe
  title="Bounomics Economics question bank"
  src="https://example.org/question-bank/index.html"
  width="100%" height="980"
  style="border:0;display:block"
  allowfullscreen>
</iframe>
```

For a lesson, append `?level=AS&topic=1.1` or `?level=A2&topic=7.1`. Use `?mode=worked` for questions with explanations. Students can change the initial filters. Online embedding requires the host, while the downloaded folder works offline.

## Coverage and scoring

- 1,890 exam references from 2021–2025. Topic assignments follow the two repository indexes. Variants retain their original question numbers.
- 1,884 scorable answers from the matching Cambridge mark schemes. The archive contains removed questions 22 and 30 from 9708/11 June 2023 and discounted questions 4, 6 and 8 from 9708/12 June 2024 and 2 from 9708/14 June 2025.
- Written batch 1 covers all 41 scored questions in 1.1 and 7.1. Other questions show “Explanation pending”. Some worked answers include slider diagrams. These explanations are independent teaching notes.
- Choose A–D, then check. Revealing without choosing does not affect the score. The score uses the latest checked attempt per question across topics. Saves and attempts stay in browser storage when available. Clearing site data clears progress. Some embedded browsers restrict storage. This is a revision tool with client-side answers, unsuitable for secure assessment.

## Add explanations

Add a property to `worked` in **explanations.js** for each new solution. For example, the key for `9708_s22_qp_11_Q03` is `s221103` (session, variant, two-digit question). Use plain text and escape embedded quotes. The worked filter updates automatically. Diagrams live in `diagram()` in **app.js**.
