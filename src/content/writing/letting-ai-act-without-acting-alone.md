---
title: Letting AI act without letting it act alone
tagline: Reads are direct. Writes wait for a person.
summary: What I learned putting an AI in front of a system 52 stores use every day. Let it read, make every write wait for a person, and look hard at what that person sees.
published: 2026-12-26
draft: false
tags: [ai-agents, security]
---

Head office at a 52-store retail franchise wanted to manage staff training by talking to Claude. They wanted to type something like "assign the probation quiz to the new staff at this store, due Friday" and have it happen.

That worried me. It meant an AI writing to a live system that 52 stores use. If the model misread a request, or someone slipped it a bad instruction, a wrong change could land before anyone noticed.

## One rule, settled early

Reads are direct, and writes never touch the records on their own.

I built it as an MCP server inside the platform's existing API, with 14 tools. Nine of them read: find stores and staff, list courses, see results, see who's overdue. They answer straight away. Four of them write: create or edit a quiz, assign a course, set its schedule. Those don't change anything. Each one creates a pending change with a plain-language summary, and an admin approves or rejects it in the dashboard. Approving re-checks the change and applies it as that admin.

AI clients sign in through OAuth as an admin, and only admins can. Tokens have to be issued for the MCP endpoint itself, failed sign-ins are rate limited, and every tool call writes an audit row with the AI client's name on it.

It took four days and six tickets. Before it shipped, security review found two ways around it.

## The two holes

The first was a race. The AI proposes a change, an admin edits the course in the dashboard, then someone approves the old proposal and wipes out the edit. I could picture it as soon as I read it. That's a classic concurrency bug. I fixed it by making the write conditional on the course being unchanged since the proposal, with a test that lands a dashboard save between the approval's read and its write.

The crafted title surprised me more. It went after the part I was counting on. The whole design rested on a person reading the summary before anything changed, and that summary included text the AI wrote, like a course title. With quotes, line breaks or invisible text-direction characters, a crafted title could make the summary describe a different change from the one being approved. The admin would approve something they never saw.

Summaries now escape titles and names, so quotes, line breaks and invisible characters show up as what they are, and they're capped in length. There's a small version of this on my [home page](/#guardrails): pick the admin assistant, try the `edit_quiz` example, and look at what the admin is shown.

Both holes were closed before it shipped. I checked it on staging through the real connector by proposing changes and rejecting them, and the audit log showed which AI client did what.

## What I'd tell another engineer

Start with the AI able to change nothing on its own, and put a person in front of every write. Then look hard at what that person actually sees, because the approval step is only as good as that screen. If the summary can lie, the human check is just for show.

And log every call under the AI client's name, so later you can tell which one did what.

## What I'd do differently

I'd build both fixes into the first ticket. I built the approval queue first, and the security reviews found the two holes after that. Each one came from trusting something between the proposal and the approval: the title the AI wrote, and the course staying the same until someone clicked approve.

Next time I'd treat both as untrusted from day one, without waiting for a review to point it out.
