---
title: Finding why a website platform read 2 billion database rows a day
summary: I was brought in when a multi-tenant platform for realtors' websites overloaded its database. I found where the reads came from, fixed them, and made sure the next jump gets noticed early.
year: 2026
order: 3
role: Performance, reliability and operations on a colleague's platform
stack:
  - Cloudflare Workers
  - D1 (SQLite)
  - Cloudflare analytics API
  - Vitest
  - GitHub Actions
facts:
  - Reads had grown from about 600M to 2B rows a day
  - The new alert would have fired weeks before the outage
  - Test suite cut from 10 minutes to about 80 seconds
diagram: reads
---

## The situation

The platform serves many realtors' websites from one Cloudflare Worker, with D1 as its database. A colleague designed and built most of it. I joined in November 2026 to work on performance, reliability and operations.

Database reads had grown from about 600 million rows a day in mid-October to about 2 billion by November 2, until production overloaded. Nothing had warned anyone while it grew.

## What I decided, and why

- **The alarm came before any fix.** I wanted to catch the next problem while it was small, and to see each fix land. An hourly check reads Cloudflare's analytics API and alerts at five times the 7-day hourly median, which catches a sudden jump. It also alerts past a fixed ceiling, about four times the busiest hour after the fix, which catches slow growth that drags the median up with it. Replayed against the history, it would have fired on October 14, weeks before the outage.
- **I ranked the queries by rows read and fixed the worst first.** Two queries on a 650 MB table took 4.2 seconds and 480 milliseconds. Redirect and page-password lookups read 8.4 million and 3.8 million rows a day. A media lookup read 4.2 million rows a day, and a listings-retirement query read 19,700 rows on every call.
- **Some counts are kept up to date instead of recomputed.** The admin site list read about 13 million rows a day from 170 page loads. I replaced it with counts that triggers update on each write. Writes do a little more work so that page loads read far less.
- **The safeguard checks the real queries.** The old one checked three hand-copied queries. A CI test now records the real queries on the hot paths, runs `EXPLAIN QUERY PLAN` on each, and fails the build on any full table scan, so that kind of query can't ship without someone noticing. Volume can still grow in other ways, which is why the alert stays.

## When things go wrong

- When D1 is overloaded, the API now returns 503 with Retry-After instead of a bare 500, so crawlers and API clients know to back off.
- A separate uptime probe, running as its own Worker, checks every minute and reports down, still down, recovered and slow.
- An open health endpoint wrote to storage and a queue on every call. I put a token on it.

## How it went

In the 142 hours after the fix, the alert stayed quiet. Along the way I cut the test suite from 10 minutes to about 80 seconds. Booting a fresh Workers runtime for every test file was 94% of the run, so I made each test worker reuse one runtime.

## What I'd add next

A budget of rows read per endpoint in the tests, so volume fails the build the way a table scan does, and an uptime probe outside Cloudflare, so the alarm doesn't go down with the thing it's watching.

What I'd tell another engineer: set the alarm before the fix. If you can't see the problem coming back, you haven't fixed it.
