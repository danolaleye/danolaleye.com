# danolaleye.com

Daniel Olaleye's personal site (Astro, deployed with `pnpm run deploy`). Design decisions are in `DESIGN.md`.

## Writing posts and case studies

- Posts and case studies are normally drafted from Daniel's career workspace, where the voice check runs as a hook. Sessions started in this repo don't have that hook.
- If you change prose in `src/content/` from a session started here, run the `humanizer:humanizer` skill with Daniel's own words as the writing sample before finishing, and keep every fact and number unchanged.
- No client names, client code or client data, ever. Clients are described ("a 52-store retail franchise").
- No em dashes. Plain sentences in Daniel's voice. Nothing goes live without Daniel's approval.

## Checks before deploying

`pnpm test` and `pnpm build` must pass. Check new pages at phone width and in dark mode.
