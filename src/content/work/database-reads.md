---
title: Finding why a website platform read 2 billion database rows a day
summary: Brought in when a multi-tenant platform for realtors' websites overloaded its database. Fixed the queries, then made sure it can't creep back.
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

## The problem

The platform serves many realtors' websites from one Cloudflare Worker, with D1 as its database. A colleague designed and built most of it. I joined in November 2026 to work on performance, reliability and operations.

Database reads had grown from about 600 million rows a day in mid-October to about 2 billion by November 2, until production overloaded. Nothing had warned anyone while it grew.

## A warning that fires early

I started with the alarm, so the next problem would be caught while it's small. An hourly check reads Cloudflare's analytics API and alerts when usage reaches five times the 7-day hourly median, or passes a fixed ceiling set at about four times the busiest hour after the fix.

Replayed against the history, it would have fired on October 14, weeks before the outage. In the 142 hours after the fix it stayed quiet.

## The queries

Then I went after the queries reading the most rows and fixed them one at a time:

- two queries on a 650 MB table that took 4.2 seconds and 480 milliseconds
- redirect and page-password lookups reading 8.4 million and 3.8 million rows a day
- a listings-retirement query reading 19,700 rows per call
- a media lookup reading 4.2 million rows a day
- the admin site list, reading about 13 million rows a day from 170 page loads, which I replaced with counts kept up to date by triggers

## Keeping it fixed

The old safeguard checked three hand-copied queries. I replaced it with a CI test that records the real queries on the hot paths, runs `EXPLAIN QUERY PLAN` on each, and fails the build on any table scan. A future query that would scan a whole table now fails in review, before it ships.

## Along the way

- The test suite went from 10 minutes to about 80 seconds. Booting a fresh Workers runtime for every test file was 94% of the run, so each test worker now reuses one runtime.
- When D1 is overloaded, the API now returns 503 with Retry-After instead of a bare 500, so clients back off.
- An external uptime probe, running as its own Worker, checks every minute and reports down, still down, recovered and slow.
- An open health endpoint that wrote to storage and a queue on every call now needs a token.
