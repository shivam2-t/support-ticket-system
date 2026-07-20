# AI Prompt History

Structured log of AI-assisted work on this repository. Each file groups interactions by phase.

## Files

| File | Use for |
|------|---------|
| [planning.md](./planning.md) | Requirements, scope, acceptance criteria, implementation plans |
| [design.md](./design.md) | Architecture, API contracts, data models, UI flows |
| [implementation.md](./implementation.md) | Feature and bug-fix coding sessions |
| [testing.md](./testing.md) | Test strategy, test authoring, test runs and results |
| [debugging.md](./debugging.md) | Investigation, root-cause analysis, fixes |
| [code-review.md](./code-review.md) | Reviews of local changes, findings, follow-ups |
| [documentation.md](./documentation.md) | README, setup notes, assessment deliverables |

## How to log an interaction

1. Open the file that best matches the phase of work.
2. Copy the **Interaction template** from that file (or from below).
3. Paste it at the **top** of the file, below the usage section, so the newest entry is first.
4. Fill in only what actually happened. Leave sections empty or write `None` when not applicable.
5. Do **not** backfill entries you did not perform. Do **not** invent prompts, commands, tests, or commits.

## Interaction template

```markdown
## Interaction — YYYY-MM-DD

### Date
YYYY-MM-DD

### Objective
[One or two sentences: what you wanted to accomplish.]

### Exact prompt
\`\`\`text
[Paste the prompt you sent to the AI, verbatim.]
\`\`\`

### AI response summary
[Brief summary of what the AI proposed or returned.]

### Accepted suggestions
- [Suggestion you accepted]
- [Or: None]

### Changes made by me
- [Manual edits, decisions, or follow-ups you made outside the AI diff]
- [Or: None]

### Rejected suggestions
- [Suggestion you declined]
- [Or: None]

### Reason for rejection
[Why rejected suggestions were not applied. Or: N/A]

### Files created or updated
- `path/to/file`
- [Or: None]

### Commands executed
- `[command]`
- [Or: None — list only commands you actually ran]

### Validation performed
- [e.g. manual UI check, test run, typecheck — only if you did it]
- [Or: None — do not claim validation you did not perform]

### Related Git commit
[Commit hash and message, or: Not committed / N/A]
```

## Rules

- **Accuracy:** Record real sessions only. Empty templates are intentional until you add entries.
- **Verbatim prompts:** Copy the exact text you sent; do not paraphrase.
- **Commands and validation:** List only what you ran or checked. If nothing was run, write `None`.
- **Commits:** Link a real commit when changes were committed; otherwise use `Not committed` or `N/A`.
- **One interaction per template block:** Split long threads into separate dated entries if objectives differ.

## Related documentation

Assessment and design artifacts live at the repository root (`requirements-analysis.md`, `api-contract.md`, etc.). This folder is for **prompt history**, not duplicate specs.
