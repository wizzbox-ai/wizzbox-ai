---
name: blog-post
description: Write and publish a post on the wizzbox.ai blog (wizzbox.ai/blog) - turn notes or a draft into a post in the site's design from blog/_template, add it to the blog front page, check it on desktop, tablet and phone, and publish by pushing main. Use when asked to "write a blog post", "publish this on our blog", "add a post", or to turn a write-up into a wizzbox.ai blog entry.
---

# Write and publish a wizzbox.ai blog post

Read `.claude/rules/site.md` first (type, header, animation rules). The first post,
`blog/pi-not-just-ai/`, is the worked example of every building block.

## 1. Write the text
- Lead with the idea in plain words; one section per point, each with an `<h2 id>`.
- Every product claim must be true today. Check it against the app (`~/Wizzbox/wizzbox2/wizzbox2`): the feature
  exists and its Platform Setting is on by default (`backend/shared/src/flags/feature-flags.ts`). Say "may" or
  drop it when unsure. Research claims get a source link, or careful wording ("studies have reported").
- Brand is "WizzBox". No internal names (flags, queues, code names) on the page.

## 2. Build the page
1. Copy `blog/_template/` to `blog/<slug>/` (lower-case words joined by dashes).
2. Replace every TODO. Building blocks (all styled by `blog/assets/blog.css`):
   `<h2 id>` sections (they fill the contents list), `<aside class="note">` margin notes (short),
   `<div class="how wide">` "How WizzBox does it" panels (2 to 4 points), `<div class="split wide">`
   comparisons, `<div class="pull wide">` a big quote.
3. Hero art: `<div class="brain-art art">` reuses the brain graph. For a new picture, add a still image to
   `blog/assets/` and use `<img class="art" src="..." alt="">`; anything animated follows the animation rules.
4. `blog/index.html`: put the new post in the `lead-post` block (text left, art right), add its row at the top
   of the "All posts" table, update the post count.
5. Leave the header and footer exactly as copied.

## 3. Check
- Preview: `python3 -m http.server 8091` in the repo root (run it in the background), then open
  `http://localhost:8091/blog/<slug>/`. Absolute paths (`/blog/...`) need the server; a file:// open breaks them.
- `node _tools/check-site.mjs` must pass (header match, no sideways scroll, no errors, idle cost).
- Look at screenshots at 1440, 1024 and 390 px wide: the hero, a "How WizzBox does it" panel, the contents
  list (sticky chip bar on tablet and phone) and the margin notes.

## 4. Publish
- Show the person the page and get their go-ahead before pushing: a push to `main` is live within minutes.
- Commit only the post's files and `blog/index.html` (plus any asset), push `main`, then wait for the Pages
  build: `gh api repos/wizzbox-ai/wizzbox-ai/pages/builds/latest --jq '.status + " " + .commit[0:7]'`
  until it says `built <your sha>`.
- Check live: `https://wizzbox.ai/blog/<slug>/` returns 200, the dots draw, no script errors.
