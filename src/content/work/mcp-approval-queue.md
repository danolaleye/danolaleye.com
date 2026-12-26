---
title: Letting Claude manage staff training for a 52-store franchise
summary: An MCP server where AI can read what it needs, and every change it wants to make waits for an admin.
year: 2026
order: 2
role: Designed and built the server, the sign-in and the approval queue
stack:
  - MCP (Model Context Protocol)
  - Hono on Cloudflare Workers
  - D1
  - OAuth 2.0 with Clerk
facts:
  - 14 tools, 9 read and 4 write
  - Shipped in four days
  - Two bypasses found in review, both closed
diagram: mcp
---

## The ask

Head office at a 52-store retail franchise wanted to manage staff training by talking to Claude: "assign the probation quiz to the new staff at this store, due Friday." That puts an AI in front of a system every store uses daily. If the model misread a request, or someone slipped it a bad instruction, a wrong change could land before anyone noticed. So I settled on one rule early: reads are direct, and writes never touch the records on their own.

## What I built

I built an MCP server inside the platform's existing API, with 14 tools. Nine read: find stores and staff, list courses, results by course, person and franchisee, and who is overdue. Four write: create or edit a quiz, assign a course, and set its schedule. One reports who is signed in.

- AI clients like Claude and Claude Code sign in through OAuth 2.0 as an admin, and only admins can. Tokens must be issued for the MCP endpoint itself, failed sign-ins are rate limited, and every tool call writes an audit row with the AI client's name on it.
- Each write becomes a pending change with a plain-language summary. An admin approves or rejects it in the dashboard, and approval re-checks the change and applies it as that admin.

## Two ways around it

Security review found two holes, and closing them taught me the most.

- A crafted course title, with line breaks or invisible text-direction characters, could make the summary describe a different change from the one being approved. Summaries now escape titles and names and cap their length.
- If an admin edited a course after the AI proposed a change, approving the proposal would quietly overwrite the edit. That's a classic concurrency bug. I fixed it by making the write conditional on the course being unchanged since the proposal, with a test that lands a dashboard save between the approval's read and its write.

## Results

It shipped in four days as six tickets. I built five of them through the AI software factory, each reviewed by AI before a person merged it, and our front-end developer built the dashboard screen.

I verified it on staging through the real connector: proposed changes, rejected them, and checked that the audit log showed which AI client did what. The checks left nothing behind.

## What I'd tell another engineer

Start with the AI able to change nothing on its own, and put a person in front of every write. Then look hard at what that person actually sees, because the approval step is only as good as that screen. If the summary can lie, the human check is just for show.
