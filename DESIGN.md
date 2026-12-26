# Design notes

## Brief

Personal site for Daniel Olaleye, senior software engineer in Ottawa. Positioning: builds AI agent systems and makes them safe to run. Audience: hiring managers and engineers at companies putting agents into production. The site's job: in one screen, show what he does and that he's done it for real; then let a reader go deep on two case studies.

## The one memorable thing

The home page opens with a **decision log**: a short run of agent actions and what the guardrails decided (allowed, held for approval, denied, applied). It is the subject itself, not a decoration. Everything else is quiet.

## Tokens

| Name | Light | Dark | Use |
|---|---|---|---|
| paper | #F3F5F6 | #1A1F25 | page background (cool, not cream) |
| ink | #18212B | #E4E8EC | text, links, headings |
| muted | #586371 | #9BA6B2 | secondary text, captions |
| rule | #D3D9DF | #323A44 | table lines, underlines |
| allowed | #2C6A4D | #73C29C | decision: allowed / applied |
| held | #8F620E | #E2B35A | decision: held for approval |
| denied | #A1372E | #EF8C82 | decision: denied |

Colour means one thing on this site: a decision. Links are ink with an underline, never coloured.

## Type

- **Public Sans** (variable) for everything. An institutional, plain face, close to signage and public forms. It suits work about rules and accountability, and it isn't the default dev-site Inter or Geist.
- **IBM Plex Mono** only inside the decision log, because it is literally a log. Nowhere else: no mono labels.
- Scale (1.25): 0.8 / 1 / 1.25 / 1.563 / 1.953 / 2.441 / 3.052 rem. Body 1.0625rem, line height 1.6. Headline weight 620, tracking -0.02em.
- Sentence case everywhere. No all-caps labels, no eyebrows above headings.

## Layout

Single column, left aligned, measure about 40rem for prose. The log is allowed wider (about 52rem). Generous top space; header is name left, nav right.

```
Daniel Olaleye                         Work  Writing  About

I build AI agent systems and
make them safe to run.

coding agent    read  src/routes/orders.ts          allowed
coding agent    read  .env                          denied     secrets are unreadable
assistant       assign course to store 14           held       waits for an admin
...

Intro paragraph (3 sentences)

Selected work            (two rows, title + one line + year)
Things I run             (two rows)
Contact line
```

## Motion

One moment: on page load the log rows arrive one after another, like entries landing. Nothing else animates. With reduced motion, all rows are shown at once. Without JavaScript nothing is lost (CSS only).

## Avoided on purpose

Cream background with terracotta, dark page with neon accent, card grids, gradient washes, all-caps eyebrows, mono meta labels, middle-dot meta strings, arrows appended to links, numbered section markers, fade-up on every section.

## Revision 2 (2026-12-25)

First version was a single narrow column with a plain table; on wide screens a third of the width was empty, and nothing carried the page. Looked at Brittany Chiang, Lee Robinson, Linear, Rauno Freiberg, Emil Kowalski and Josh Comeau. Changes:
- Full-width split layout: identity, the positioning line (Newsreader serif) and nav pinned on the left; content scrolls on the right. Stacks on phones.
- The decision log became a dark console panel with a live feed: a request arrives every 2.6 s, shows "checking", then gets its decision. Pauses on hover and in background tabs; static for reduced motion.
- Each case study has a drawn diagram (factory flow with production blocked; MCP reads vs writes through the approval queue) and three proof facts.
- Experience timeline added to the home page for recruiters.

## Revision 3 (2026-12-25): a little more life, still quiet

- **Inspection light.** A faint dot grid and soft glow follow the pointer, like a lamp over a blueprint. Desktop with a mouse or trackpad only; off with reduced motion. (Prompted by Brittany Chiang's cursor spotlight, reworked to fit the subject.)
- **Diagrams run once on scroll.** In the factory, a ticket lights each step, the blocked line to production flashes red as it passes the agent, and Dev ends green. In the MCP diagram, a read goes straight to the records, then a write holds amber at the approval queue before it reaches them. Static without JavaScript or with reduced motion.

## Revision 4 (2026-12-25): solid, less "AI startup"

Daniel liked the layout but flagged the dark console as generic AI-site styling (terminal panel, pill badges, dot legend, ticking feed). Changes:
- Console removed from the home page. Its idea moved to the factory case study as a static table in the site's own type (what the agent tries, the decision, why).
- The right column now opens with three paragraphs about the work, as Brittany Chiang's does.
- The name is the headline, bold sans; title under it; the positioning line is a short muted subtitle. The serif display face is gone.
- Diagrams sit between hairlines instead of in floating rounded cards.

## Revision 5 (2026-12-26): closing the gap with the leaders

- Share images per page (`public/og/`, rendered by `scripts/og.sh` from `scripts/og-template.html`).
- Sitemap, RSS feed, robots pointing at the sitemap.
- Home nav follows the reader (Work, Experience). Rows respond to hover. Cross-page view transitions (CSS only, off with reduced motion).
- "Now" line and a resume PDF (no phone number) linked from the home page and the sidebar.
- Third case study: the database-read rescue, with its own diagram.
- Guardrail playground: a real, tested policy engine (`src/lib/policy.ts`, 14 tests) with a form in the site's own style. Planned: swap in the Go gateway's engine compiled to WebAssembly in Phase 2.

## Revision 6 (2026-12-26): the blog

- Post pages: title, standfirst (the summary), date and reading time; styles for headings, lists, quotes, inline code, code blocks (Shiki, VS Code Dark+ in both site themes), images with captions, tables and rules; a closing note with photo and email; earlier and later post links; RSS.
- Writing index grouped by year, with date, summary and reading time.
- Dates are calendar days formatted in UTC so they never slip a day.
- `pnpm og` renders a share image for every case study and published post; `pnpm run deploy` runs it first.
- To publish a post: add `src/content/writing/<slug>.md` with title, summary, published and `draft: false`, then `pnpm run deploy`.

## Revision 7 (2026-12-26): rhythm and landmarks

- Fixed: on phones the diagrams widened the whole column (grid item min-width); they now scroll inside their frame, with a fade on the right edge.
- One featured project (the factory, with its diagram); the other case studies are compact entries. Diagrams for those live on their own pages.
- The playground moved up, straight after the work.
- The "Now" line moved to the sidebar; edit `src/lib/now.ts` monthly.
- Section headings are stronger: ink, larger, with a rule under them, and no doubled line beneath.
- Home detection fixed, so the Work and Experience links follow the scroll on the home page.

## Playground engine: from TypeScript to the gateway's Go engine (planned, week 19)

Today the playground runs `src/lib/policy.ts`, a tested TypeScript engine that mirrors the rules of the AI software factory and the MCP approval queue. In week 19 of the plan it switches to the real policy engine from the gateway project (Go), compiled to WebAssembly.

**How it works**
- **Engine.** The gateway's `policy/` package: request in (agent, tool, arguments), decision out (outcome, deciding rule, reason, trace). No network, storage or server code, so it can run anywhere.
- **Wrapper.** `cmd/wasm` in the gateway repo exposes one JavaScript function, `decide(actor, request)`, returning JSON.
- **Build.** TinyGo to WebAssembly, a few hundred KB (standard Go would be 2–3 MB). The gateway's CI builds it on every change and publishes the `.wasm` as a release asset.
- **On this site.** The build copies the `.wasm` and TinyGo's `wasm_exec.js` into `public/engine/`. `Playground.astro` loads them only when the playground nears the viewport, then routes decisions to Go.
- **Parsing.** The text box keeps its TypeScript tokenizer: it turns "read .env" into a structured request. Only the decision comes from Go.
- **Fallback.** `policy.ts` answers until the engine loads, and if WebAssembly is unavailable. The page never breaks.
- **Parity.** A shared `cases.json` (request, expected outcome and rule, including every example on the page) runs in the gateway's Go tests and in this repo's Vitest suite. A disagreement fails the build in whichever repo changed.
- **Copy.** The note under the playground becomes "the policy engine from my gateway, running in your browser", linking to the Go package.

**Checks before it ships**
- The network tab shows the `.wasm` loading and decisions coming from it.
- All shared cases pass in both repos.
- With WebAssembly disabled, the playground still answers (TypeScript fallback).
- Lighthouse performance stays at 95 or above (the engine loads late, so it shouldn't affect first paint).

## Topics on writing

- Posts carry `tags` from a fixed list in `src/lib/posts.ts` (`TOPICS`): AI agents, security, performance, reliability, Go. Add a topic there and in the schema before using it.
- Each post shows its topics under the title, linking to `/writing/topics/<topic>`. Topic pages exist from the first post.
- The topic filter on the Writing page appears by itself once there are `FILTER_AT` (6) posts across more than one topic.
- Pagination only if the archive reaches the hundreds.

## Taglines (2026-12-26)

Posts can have a `tagline`: one line in Daniel's voice, shown under the title, in post lists, on the share image and in RSS (idea from Dan Abramov's overreacted.io). Lists fall back to the summary when there's no tagline.

## Illustrations in posts (MDX)

Posts can be `.mdx` and use these components from `src/components/post/`:
- `<Figure caption="…">` wraps any diagram (for example `<FlowMcp />` or a new SVG), with the hairline frame used on case studies. Scrolls sideways on phones.
- `<Compare before="…" after="…">` with `<div slot="before">` and `<div slot="after">`: two code blocks or two texts side by side, stacked on phones.
- `<TryIt actor="coding-agent|admin-assistant" request="…" note="…" />` runs the site's policy engine on one request at build time and shows the decision inline. Real engine output.
- `<Aside>` for a short side note.

Code in posts is simplified and labelled as such. Never paste client code.

## Diagram connectors and animation safety (2026-12-26)

- Branching connectors are elbows with rounded corners, and arrowheads are drawn as small triangles placed exactly at the box edge (no SVG markers on bends, which tilted).
- The run-through starts when a quarter of a diagram is visible (phones only ever show about 59% of a scrolled diagram, so the old 60% threshold could leave lines hidden).
- Seven seconds after a run-through starts, a `done` class forces every line and arrowhead visible, whatever the animation did.

## Search (2026-12-26)

- Structured data (`src/lib/seo.ts`): Person and WebSite on the home page, ProfilePage on About, BlogPosting on posts, Article on case studies. The 404 page is `noindex`.
- Posts and case studies are `og:type` article with published time; every page has author and site name.
- The sitemap carries each post's `updated` (or `published`) date. Set `updated:` in a post's front matter when it changes meaningfully.
- `pnpm run deploy` ends by pinging IndexNow (Bing and others) with every sitemap URL; the key file is in `public/`. Google uses Search Console instead.

## The 404 page (2026-12-26)

"This page doesn't exist, and my agent refused to make one up." It shows the address the visitor asked for, then what one of Daniel's coding agents would do with it: look it up (not found), guess the closest page (refused: agents don't guess), write a new page (refused: making things up isn't on the allowlist), ask a person (handed to you). Then "Your call": links to the work, the playground, writing and About. The steps land one after another once; static with reduced motion. Marked noindex.

## Security headers and the playground engine (2026-12-26, after the standards review)

- `public/_headers`: HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, COOP. `scripts/csp.mjs` runs after every build and writes the Content-Security-Policy: scripts limited to the site's own files plus the SHA-256 hash of each inline script in the built pages; styles allow inline (code highlighting and diagram timing use style attributes). Verified with zero violations on a preview deployment.
- `/.well-known/security.txt` (RFC 9116).
- Playground engine: stays inside the worktree (no absolute paths, `~` or `..`), case-insensitive secret and human-owned paths with a wider secret list, every host in a network command checked, branch pushes allowed but never main or force, merges through the API refused, escaping by Unicode category with cuts on whole characters, and held summaries as labelled fields. 23 tests.
