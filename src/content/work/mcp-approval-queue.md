---
title: Letting Claude manage staff training for a 52-store franchise
summary: I designed how head office manages staff training through Claude. The AI reads what it needs, and every change it wants to make waits for an admin.
year: 2026
order: 3
role: Designed and built the server, the sign-in and the approval queue
stack:
  - MCP (Model Context Protocol)
  - Hono on Cloudflare Workers
  - D1
  - OAuth 2.0 with Clerk
facts:
  - Head office of a 52-store franchise manages training through Claude
  - Every change the AI proposes waits for an admin
  - Two bypasses found in security review and closed before launch
diagram: mcp
---

## The situation

Head office at a 52-store retail franchise wanted to manage staff training by talking to Claude: "assign the probation quiz to the new staff at this store, due Friday." That puts an AI in front of a system every store uses daily. If the model misread a request, or picked up a bad instruction from something it read, a wrong change could land before anyone noticed.

## What I decided, and why

- **Reads are direct, and writes are proposals.** Nine tools read: stores, staff, courses, results and who is overdue. Four write: create or edit a quiz, assign a course, set its schedule. None of the four changes anything. Each one creates a pending change with a plain-language summary, and an admin approves or rejects it in the dashboard. Approval re-checks the change and applies it as that admin.
- **Build it inside the platform's existing API.** The AI works against the same records as the dashboard, and I didn't have a second service to secure.
- **Only admins can connect.** AI clients sign in through OAuth 2.0. Tokens have to be issued for the MCP endpoint itself, failed sign-ins are rate limited, and every tool call writes an audit row naming the admin and the AI client they signed in through.
- **Ship it in small pieces.** Six tickets, five of them built through the AI software factory and reviewed by AI before a person merged them. Our front-end developer built the dashboard screen.

## What the review found

Before it shipped, the security review in my factory pipeline found two ways around the approval step.

- A crafted course title, with line breaks or invisible text-direction characters, could make the summary describe a different change from the one being approved. Summaries now escape titles and names and cap their length.
- If an admin edited a course after the AI proposed a change, approving the proposal would quietly overwrite the edit. I fixed it by making the write conditional on the course being unchanged since the proposal, with a test that lands a dashboard save between the approval's read and its write.

## How it went

It shipped in four days. I verified it on staging through the real connector: I proposed changes, rejected them, and checked that the audit log showed which AI client did what. The checks left nothing behind.

## Trade-offs and what's next

A signed-in AI client carries the admin's role today, and the approval queue is what keeps it from changing anything on its own. The next step is narrower permissions per tool, so a client that only needs to read can't propose changes at all.

What I'd tell another engineer: start with the AI able to change nothing on its own, and put a person in front of every write. Then look hard at what that person actually sees, because the approval step is only as good as that screen. If the summary can lie, the human check is just for show.
