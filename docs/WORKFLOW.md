# Agent workflow and token efficiency

## Tools

Git, Context7 and Playwright, or headless Brave through its debugging port when Playwright is not available. Do not install duplicate tools or overwrite global configuration. If a browser is missing, find an installed Chromium browser or ask the owner. Never ask the owner for passwords or administrator rights. Report failures honestly.

Official starting points: https://learn.chatgpt.com/docs/build-skills , https://github.com/microsoft/playwright-mcp and https://github.com/upstash/context7 .

## Reusable prompts

`AGENTS.md` names four project skills that are not in this repository. Until the owner decides what to do about them, use these descriptions as the procedure.

- `implement-phase`: resume from the current checkpoint, plan the next task and wait for approval.
- `code-review`: review the current diff against the specs, with no changes.
- `visual-review`: compare the current render with the approved direction. Report first, no edits.
- `session-handoff`: update actual progress, evidence and next action, with no feature changes.
- Bug: find the root cause, propose the smallest fix and the checks it needs, and wait for approval.
- Custom request: objective, relevant context, constraints, acceptance and boundaries. Do not repeat whole documents.

## Cycle

Read checkpoint → plan one task → owner approval → implement → relevant checks → report → owner review → checkpoint and local commit.

- Approval of a task covers that task and its checks only. Stop at its boundary.
- Commit each completed task locally, as the owner asked on 2026-12-17. Push only with separate explicit permission.
- Do not change global tools.
- The repository documents are the reference, so work can continue in a new conversation.
- If something unclear affects the product or scope, offer options. Otherwise state small, reversible assumptions.
- For a large change of look, agree on the direction with small stills or a clip before building it live.

## Efficiency

Read only the files that matter and keep plans short. Use Context7 selectively, limit browser rounds, and prefer repeatable fixtures and approved screenshots. Do not look up the same documentation twice or reorganize unrelated code.

After about two materially different failed attempts, or if a task balloons, stop. Summarize the root cause, evidence, options and a recommendation, and let the owner decide. Avoid promises about tokens. Record actual usage or time only when available, and never invent it. Do not track private media.

## Source of truth

AGENTS = workflow rules; specs = requirements; ROADMAP = proposals and unfinished work; PROGRESS = current actual status; DECISIONS = rationale; Git = implementation history and removed documents. If they contradict each other, tell the owner instead of assuming an old conversation or document wins. When the owner approves a scope change, update the relevant files. Keep global installations outside the repository and secrets out of source control.
