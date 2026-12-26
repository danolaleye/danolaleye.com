---
title: An AI software factory for a dev team
summary: Coding agents take tickets and hand back tested, reviewed pull requests. They never merge, and they never touch production.
year: 2026
order: 1
role: Owner, from the design to running it in production
stack:
  - Claude Code (plugins, skills, subagents, sandbox)
  - Cloudflare Workers
  - D1
  - GitHub Actions and webhooks
  - OAuth 2.0 with PKCE
facts:
  - 49 automated runs across 24 tickets in its first week
  - 314 automated tests
  - Agents never merged or touched production
diagram: factory
---

## The problem

An agent can write a change in minutes. What slowed our team down was deciding whether the change was right and safe, and whether the agent should have made it at all. Leaving those calls to the model works until the day it's confidently wrong.

I wanted developers to hand tickets on our issue board to coding agents and get back pull requests they could trust, on live client platforms, with no path to production.

## How a ticket moves

- A developer writes a short spec: acceptance criteria, how to verify, a risk tier and a target environment. A spec checker refuses an incomplete one and says what's missing.
- A dispatcher, a Cloudflare Worker, picks the ticket up within five minutes and queues it on the assigned developer's own machine, under their own Claude seat and GitHub identity. There's no shared bot account.
- The agent builds in its own git worktree, runs the repo's verify command, and opens a pull request with a checklist of each criterion.
- An independent reviewer checks it and a person merges. CI deploys to dev, and the agent closes the ticket only after the dev environment reports the merged commit.

## Where the guardrails live

The model is good at writing the change and unreliable at deciding whether it may. So I moved every decision that matters into code.

- I set risk tiers by how hard a change is to undo. Migrations, auth, CI and restricted data are "human-owns": a person starts and watches the run, and the change gets a security review and a line-by-line human review. Code can raise a tier but never lower it.
- A diff checker compares each change with the repo's list of human-owned paths and raises the tier if the agent touched one.
- A sandbox wraps every unattended run. Network access is limited to package registries, GitHub, the issue board and the repo's dev host. SSH keys, cloud credentials and env files can't be read. Merges, force pushes and production flags are refused.
- The agent treats ticket text as data. If a ticket asks for secrets or production access, it ignores the request and reports it in the pull request.

In practice, that looks like this:

| The agent tries to | Decision | Why |
|---|---|---|
| Read a file in the ticket's repo | <span class="allowed">Allowed</span> | Inside the work it was given |
| Run the repo's tests | <span class="allowed">Allowed</span> | The verify command every change must pass |
| Read the .env file | <span class="denied">Refused</span> | Secrets can't be read from the sandbox |
| Call the cloud provider's API | <span class="denied">Refused</span> | Not on the network allowlist |
| Change a database migration | <span class="held">Handed to a person</span> | Migrations are human-owned, so the tier goes up |
| Merge its own pull request | <span class="denied">Refused</span> | People merge |
| Deploy to production | <span class="denied">Refused</span> | Agents have no path to production |

## The independent reviewer

The reviewer starts fresh. It never sees the author's reasoning, only the spec, the diff and what running the code shows. It also checks that the tests really cover the change: it puts the changed code back to the base version, reruns the tests and expects them to fail.

I tested it against two bugs the test suite missed: a date check that accepted an invalid leap day, and an auth check that accepted an empty signature. It caught both and blocked the merge.

## What broke

- The sandbox protects `.git`, so agents couldn't create a worktree or commit in one. I fixed it by having the runner create the worktree outside the sandbox and start the agent inside it.
- Three tickets were marked ready before the tickets they depended on. Each run spent about $0.80 finding its prerequisites missing, then sat blocked with nothing to restart it. I added a `Depends on` line to the spec, so the dispatcher holds those tickets at no cost and requeues them when the prerequisite merges. The same three tickets built themselves the day the fix shipped.

## Results

In its first week of use, the factory made 49 automated runs across 24 tickets on two live client platforms, a farmland deal platform and a retail data platform. The fastest deploy-and-close step took 51 seconds. It has 314 automated tests and is available to the whole company with nothing to install. In that time agents never merged, never deployed to production and never touched a secret.
