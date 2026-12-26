---
title: Running Canada's national listing feed for brokerage websites
summary: I built and own the API that keeps a live copy of Canada's national real-estate feed and serves it to brokerage websites. It has run in production since 2023, through a move from AWS to Cloudflare.
year: 2023
order: 2
role: Built and owned end to end, from the first commit to running it in production
stack:
  - Node.js and Express
  - MongoDB Atlas Search
  - Cloudflare Workers, Containers and Durable Objects
  - AWS App Runner and S3
  - Docker
facts:
  - In production since 2023
  - Search across all of Canada cut from 56.5 s to 193 ms
  - 223,167 listings searchable nationwide
---

## The situation

Brokerage websites across Canada show listings, agents, offices and open houses from the national real-estate feed. They need that data fresh, fast to search and correct. The feed doesn't make that easy. It drops records and brings them back, it stores "not supplied" as zero, and it changes underneath you all day. I built the API that sits between the feed and the websites, and I've owned it since the first commit.

## What I decided, and why

- **Sync each kind of record as often as it changes.** Listings every 15 minutes, agents and offices hourly, open houses every three hours, and catalogue images overnight. That keeps the data fresh without hammering the source.
- **One job runner at a time, and clean shutdowns.** A lease in the database means only one instance ever runs the sync, so two runners can't double-write. On shutdown the runner stops scheduling, waits for running work to finish and releases the lease, so a deploy never leaves a job stuck halfway.
- **Deletes need proof.** The feed's replication list sometimes drops a listing and brings it back half an hour later. A listing is removed only when a direct lookup misses it, or after a six-hour hold. Deletion runs page through the full list, check the counts, and stop on a circuit breaker if a run would remove more than 20% of a table. There's a dry-run mode and 22 tests behind it.
- **Let websites sync incrementally.** A change feed gives each site its own cursor, keeps changes for 72 hours, and returns an explicit error when a cursor has expired, so a site that falls behind knows to reload instead of silently missing updates. A log of deleted listings lets sites remove what's gone.
- **Make search fast in the database.** I moved sorting into the search index and paged before the joins. Before that, five broad searches at once could take the API down with 502 errors.
- **Measure before moving.** Before the move from AWS App Runner to Cloudflare Containers, I benchmarked both every five minutes and compared p50 and p95 latency per day. Then I placed an instance near the database region to serve the API.

| Search | Listings matched | Before | After |
|---|---|---|---|
| Toronto | 17,804 | 1,958 ms | 210 ms |
| Ontario | 111,031 | 10.9 s | 164 ms |
| All of Canada | 223,167 | 56.5 s | 193 ms |

## Getting the answers right

The feed stores a missing square footage as 0, so a "1,500+ sq ft" search silently hid about 74,610 listings. I added an option to include listings with unknown values, which returns the exact total of 79,907. Date filters now reject a mismatched type with a clear error, where before a date string could be read as a price and return 84,000 results. When I rewrote the query layer, I checked that five legacy query shapes return byte-identical results.

## Running it

Email alerts fire when a job runs out of retries and again when it recovers, de-duplicated so one problem sends one message. A watchdog checks the container, and a status endpoint shows the last result of every job. I moved the catalogue image job so new listings reach Facebook around 7 AM instead of around noon.

## What it led to

Logging who called the API showed widget code and keys being copied onto sites that shouldn't have them. So I built a gateway in front of it that decides, request by request, whether a customer's site may use each capability. It treats browsers, servers and anonymous callers differently, supports per-customer API keys and rate limits, and keeps an audit trail of admin changes. I rolled it out in log-only mode first, seeded from the real caller logs, then issued API keys to server callers and approved the sites allowed to use it.
