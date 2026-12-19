---
paths:
  - "index.html"
  - "blog/**"
  - "pitch/**"
  - "welcome/**"
  - "_tools/**"
---
# wizzbox.ai site: design, header and performance rules

Applies to any change to a page, stylesheet or script of this site. GitHub Pages serves `main` as is
(Jekyll, no build step): a push to `main` is a publish. Check before pushing: `node _tools/check-site.mjs`.

## Type
- No all-caps styling (`text-transform: uppercase`) and no monospace font anywhere, including pitch decks and
  SVG text. Labels are sentence case in the sans font (Hanken Grotesk); acronyms (CBSE, ICSE, LCM) stay capitals.
- A label that was capitals or monospace needs to be larger in sentence case: small labels about 13-14px,
  section kickers about 16px. Look at the page next to its body text before calling a size done.
- Blog: headings in the sans font, bold; reading text in Fraunces at weight 300 (400 reads too heavy on navy).
- Brand is "WizzBox", never "WizzBox.AI" on a page.

## One header on every page
- Header markup: `<header class="site-header">` with the wordmark link and `.hdr-links` (Blog, Private pilot).
  On blog pages the Blog button carries `aria-current="page"`. Copy it from `index.html`; never invent a variant.
- The header rules live twice, by choice (no shared include): `index.html` (search "site header") and
  `blog/assets/blog.css` ("site header"). Change both together; the check script compares them.
- Same position on every page: 1080px container with `clamp(28px, 5.5vw, 60px)` side padding, wordmark 46px from
  the top. Only a post's body (`.wrap.post-layout`) is wider, 1320px, for the contents list and margin notes.
- Footer text is the same on every page: "© year WizzBox" | "Blog · Questions? dev@wizzbox.ai".

## Colour behind the page
- Keep `body`'s background navy on navy pages. iOS 26 Safari ignores `theme-color` and tints the status bar from
  the body's background colour, and every browser shows that colour when the page is pulled past its top.

## Animation must be cheap (measure it: the check script fails above 5 ms/s idle)
- Animate only `transform` and `opacity` on plain HTML elements. Keyframes without percentage offsets inside
  the transform (centre an element with margins, not `translate(-50%,-50%)` in the animation).
- Never animate inside an SVG shown with `<img>`, or SVG children per frame: the whole picture is redrawn every
  frame (measured 60 ms/s for the brain art). The brain art is a still line SVG plus HTML dots (`brain-art.js`).
- No `IntersectionObserver` on a page with a running animation: it forces a full frame update on every tick
  (measured 35 ms/s). Use a passive scroll listener throttled to one read per frame (`blog/assets/blog.js`).
- Measure with Chrome's `Performance.getMetrics` (TaskDuration over a few idle seconds), not by eye. Respect
  `prefers-reduced-motion`.

## Known gaps
- The site has no favicon (`/favicon.ico` is 404); the check script ignores that request.
- `pitch/WizzBox-AI-School-Pitch.pdf` predates the type change and its name says "WizzBox-AI"; re-export it
  from the deck when the deck is next touched.

## Tools
- `_tools/check-site.mjs`: the pre-push check (source rules, header match, phone/tablet/desktop layout, idle cost).
- `_tools/brain-graph.mjs [seed]`: redraws the brain art; seed 23 is the published picture.
- New blog post: the skill in `.claude/skills/blog-post/SKILL.md`.
