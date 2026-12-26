# danolaleye.com

Personal site of Daniel Olaleye. Astro, static output, deployed to Cloudflare Pages.

```sh
pnpm install
pnpm dev      # http://localhost:4321
pnpm build    # writes dist/
```

- Case studies: `src/content/work/*.md`
- Posts: `src/content/writing/*.md` (set `draft: true` to hide one; the Writing link appears once a post is published)
- Photo for the About page: `public/daniel.jpg` (shown only if the file exists)
- Design decisions: `DESIGN.md`

Requires Node 22.12 or newer (Astro 6). Deploy with `pnpm deploy` (Cloudflare Pages project `danolaleye`).
