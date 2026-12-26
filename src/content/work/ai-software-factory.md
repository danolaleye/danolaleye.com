---
title: An AI software factory for a dev team
summary: I designed and ran the system our developers use to hand tickets to coding agents and get reviewed pull requests back, with no path for an agent to reach production.
year: 2026
order: 1
role: Designed it, built it and runs it; available to the whole company
stack:
  - Claude Code (plugins, skills, subagents, sandbox)
  - Cloudflare Workers
  - D1
  - GitHub Actions and webhooks
  - OAuth 2.0 with PKCE
facts:
  - 49 automated runs across 24 tickets in its first week
  - 314 automated tests
  - No agent merged a pull request or deployed to production
diagram: factory
---

## The situation

A coding agent can write a change in minutes. Someone still has to decide whether the change is right, safe and allowed, and if you leave that call to the model, it works fine until the day the model is confidently wrong. The company wanted that speed on live client platforms without the risk.

## What I decided, and why

- **Use the issue board the team already had** as the control plane. It already held the tickets, projects and people. A developer portal would have duplicated all of that, and it still wouldn't write code.
- **Run each agent under the assigned developer's own Claude seat and GitHub identity.** There's no shared bot account, so every change traces back to a person.
- **Set oversight by how hard a change is to undo.** Migrations, auth, CI and restricted data always get a person and a security review. Code can raise a ticket's risk tier, and nothing can lower it.
- **Keep the decisions that matter out of the model wherever I could.** A spec checker decides whether a ticket is ready. A diff checker raises the tier when a change touches human-owned files. The sandbox limits what an agent can read and reach. The agent is also told to treat ticket text as data and report any ticket that asks for secrets or production access, but that's an instruction to the model, so the sandbox is what actually stops it.
- **Review with a fresh agent that tries to break the tests.** The reviewer never sees the author's reasoning. It puts the changed code back to the old version and expects the tests to fail, which proves they cover the change.
- **Poll the board every five minutes.** Listening for push events would have meant changing a system another developer owns. Polling needed nothing from anyone.
- **Close a ticket only once the deploy is proven.** The dev environment has to report the merged commit before the ticket closes.

In practice, that looks like this:

| The agent tries to | Decision | Why |
|---|---|---|
| Read a file in the ticket's repo | <span class="allowed">Allowed</span> | Inside the work it was given |
| Run the repo's tests | <span class="allowed">Allowed</span> | The verify command every change must pass |
| Read the .env file | <span class="denied">Refused</span> | The sandbox keeps secret files unreadable |
| Call the cloud provider's API | <span class="denied">Refused</span> | Not on the network allowlist |
| Change a database migration | <span class="held">Handed to a person</span> | Migrations are human-owned, so the tier goes up |
| Merge its own pull request | <span class="denied">Refused</span> | People merge |
| Deploy to production | <span class="denied">Refused</span> | The sandbox refuses production deploys |

## How it went

I wrote the full design first, with the phases, autonomy tiers, verification layers, risks and what to measure. Then I built the core and had it running in production within a week. In its first week it made 49 automated runs across 24 tickets on two live client platforms, a farmland deal platform and a retail data platform. The fastest deploy-and-close step took 51 seconds. It has 314 automated tests, and anyone in the company can use it with nothing to install. No agent merged a pull request or deployed to production.

I tested the reviewer against two bugs the test suite missed: a date check that accepted an invalid leap day, and an auth check that accepted an empty signature. It caught both and marked them as blocking.

Two things broke early. The sandbox protects git's own folder, so agents couldn't create a worktree inside it. The runner now creates the worktree first and starts the agent inside it. Tickets marked ready before the work they depended on would also fail and stall, so I added dependencies to the spec, and the dispatcher now holds those tickets until their prerequisites merge.

## Trade-offs and what's next

Our private repositories are on a GitHub plan without branch protection. For now the sandbox refuses merges, and any push to the main branch that didn't come from a merged pull request pauses the board and raises an alert. The next step is to enforce that on GitHub's side. After that I want to build the hidden test scenarios I've designed. The building agent never sees them, which is what would let the lowest-risk changes ship on verification alone.

What I'd tell another engineer: let the agent write the change, and let the system decide whether it's allowed to.
