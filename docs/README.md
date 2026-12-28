# ECHO documentation

Start with [PROGRESS.md](PROGRESS.md) for the current status, then [ROADMAP.md](ROADMAP.md) for the next proposal and unfinished work.

These documents describe the project as it is now. Finished plans, reports and earlier logs were removed on 2026-12-28. They are in Git at `4319ecb`. To read one, run `git show 4319ecb:docs/<file>`.

| Document | What it holds |
|---|---|
| [PROGRESS.md](PROGRESS.md) | Current status, checks and next action |
| [ROADMAP.md](ROADMAP.md) | The next proposal, unfinished work and a short list of finished work |
| [DECISIONS.md](DECISIONS.md) | Why things are the way they are |
| [VISION.md](VISION.md) | What ECHO is and is not |
| [LANDSCAPE_IDEAS.md](LANDSCAPE_IDEAS.md) | The owner's ideas for landscapes |
| [ART_DIRECTION.md](ART_DIRECTION.md) | How each landscape should look |
| [MOTION.md](MOTION.md) | What responds to what in the music |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Audio and rendering contracts |
| [VERIFICATION.md](VERIFICATION.md) | Checks to run and how |
| [EVALUATION.md](EVALUATION.md) | Result of the first proof of concept and known limits |
| [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) | What to check before publishing |
| [WORKFLOW.md](WORKFLOW.md) | How work is planned, approved and reported |

Pictures and clips:

- [evidence/](evidence/README.md): checks and previews of the current landscapes, plus Blender sources that must not be deleted.
- `videos/`: the moving previews in the main README.
- `images/`: still pictures of the landscapes.

## Keeping it short

- Keep PROGRESS about current work. When a version is replaced, remove its entry and evidence, and name the Git commit that still holds them.
- Link to evidence instead of copying it.
- After moving or deleting documents, run `node scripts/check-doc-links.ts` from the project root. It checks local links, but not web addresses or links to headings.
