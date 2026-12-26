---
title: The data platform behind a 52-store retail franchise
summary: I designed, built and run the backend that pulls a franchise's point-of-sale, online store and loyalty data into one place. Head office and franchisees run the business on its dashboard, alerts and analytics, and store staff take their training through it.
year: 2026
order: 2
role: Designed, built and own the backend, from the data model to production operations
stack:
  - TypeScript and Hono on Cloudflare Workers
  - D1 (SQLite), KV and R2
  - Scheduled jobs and service bindings
  - Clerk, JWT and scoped API keys
  - Vitest
facts:
  - 52 stores, about 1.2M orders and 418k customers in one database
  - About 290 API endpoints and more than 900 tests
  - Basket alerts cut from 76 to 11 across 28 stores by grouping them per location
---

## The situation

A retail franchise runs on three systems that don't talk to each other: the point-of-sale in every store, the online store, and the loyalty program. Head office needed one picture of sales, staff and stock across 52 stores, and franchisees needed the same picture for their own stores and nobody else's. Store staff needed alerts and training on top. I own the backend that makes that one picture: about 290 endpoints, about 35 scheduled jobs, the alerts and the analytics. A front-end developer builds the dashboard on top of my API.

## What I decided, and why

- **Move to SQL.** Most questions the business asks are relational: orders by store, by staff member, by day. I moved the platform from MongoDB to D1 so the database does the joins. Migration, audit and verify scripts made sure nothing was lost, and then I removed the Mongo layer entirely. Median latency for purchase orders went from 9,699 ms to 344 ms, and products from 1,204 ms to 120 ms.
- **Syncs resume instead of restarting.** Vendor APIs rate limit, and long runs get cut off before they finish. Every long job keeps a checkpoint, works in bounded chunks and stops before its deadline. The inventory sweep runs per shop, and a weekly pull of every customer that never finished became a daily sweep of 8,000 that picks up where it left off.
- **Repair drift on a schedule.** Syncs miss things, so a reconcile compares counts with the point-of-sale every day over the last 45 days and every week over the last 12 months, and re-syncs wherever they differ. Daily jobs also pick up new stores and switch off anything archived at the source.
- **One lock for a shared credential.** The point-of-sale vendor rotates its refresh token on every refresh, so two jobs refreshing at once can lose it. A lock in the database (an atomic update with a nonce and an expiry) lets one job refresh at a time, the new token is saved before it's used, and a job that finds its token rejected recovers instead of stopping. A cached access token cut rotations from dozens a day to a few.
- **Monitor the data as well as the servers.** Three layers: a staleness check per kind of data (sales within 6 hours, purchase orders 9, customers 30), a heartbeat from outside the sync, and a job-outcome table that alerts on two failures in a row or on silence. It's seeded, so a job that was killed outright still shows up.
- **Authorization lives in shared guards, so new routes inherit it.** Franchisees only ever see their own stores' orders, customers and inventory, and unknown roles fail closed. When head office decided operations staff shouldn't see revenue, I enforced it with one response guard across every route. It strips revenue and anything derived from it, and refuses sorting by revenue, because a ranking gives the numbers away even with them removed. Every new route gets the guard without anyone having to add it.

## Numbers people can trust

These figures drive staff ratings and franchise decisions, so correctness got the same attention as speed. Sales are reported on each store's own local day, the way the point-of-sale counts them. Staff are tied to the stores where they actually sell, through a many-to-many table, because 17% of staff work at more than one store. Ratings depend on linking each sale to a customer, so I improved phone matching from 79.5% to 83.2%.

## How it went

I've owned the platform since April 2026, and it now has more than 900 tests across 110 files. Grouping basket alerts per location cut 76 alerts across 28 stores to 11, and limiting them to the top 50 sellers cut the rows that can raise an alert from about 10,400 to about 1,075. The [MCP approval queue](/work/mcp-approval-queue) that lets head office manage training through Claude is built on this platform.

## Trade-offs

SQLite at the edge is fast and cheap, but it has limits you design around. D1 caps a query at 100 bound parameters, so long lists go through a chunked helper. When the heavy metric scans started competing with the syncs, I paced them into 15-day slices, made the inventory sync skip unchanged rows (about 70,000 fewer writes per run), and made the token store back off instead of failing.

I kept the identity provider and made franchisee sign-in right from the first login. Invitations go out from the API with the person's role and stores attached, so their first session already knows who they are, and a daily reconcile repairs any drift between the database and the identity provider. Moving would have meant one to two weeks of changes across the API and the dashboard.
