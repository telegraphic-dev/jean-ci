# Prompt Handbook

Write custom `.jean-ci/pr-checks/*.md` checks that stay narrow, deterministic, and easy to trust across every PR.

## Required Prompt Schema

Every custom check file in `.jean-ci/pr-checks/*.md` must include a top-level title, `## Purpose`, `## Review Instructions`, and `## Verdict Criteria` with explicit **PASS** and **FAIL** conditions:

```markdown
# Prompt Title

## Purpose
One short paragraph explaining what this check protects.

## Review Instructions
Concrete things to inspect in the PR diff.
Tell the reviewer what counts as a merge-blocking issue and to reference changed file paths.

## Verdict Criteria
- **FAIL** when ...
- **PASS** when ...
```

Malformed custom prompts fail fast with a validation error instead of producing ambiguous LLM verdicts. The always-on built-in `jean-ci / Code Review` continues running independently.

## Production Principles

1. **One concern per prompt** — Focus each file on a single domain such as `security`, `migration-safety`, `api-openapi-parity`, or `tests-and-docs`. Do not re-describe "review the whole PR"; the built-in review already does that.
2. **Fail only for merge blockers** — Failing on style nits or optional cleanups trains engineers to ignore checks.
3. **Ground findings in changed paths** — Instruct the reviewer to cite concrete files and lines in the PR diff.
4. **State PASS and FAIL explicitly** — Crisp binary criteria prevent flaky or verbose verdicts.

## Starter Prompt Library

Ready-to-copy starter prompts (also stored in `docs/prompt-library/`):

### `.jean-ci/pr-checks/security.md`

```markdown
# Security Review

## Purpose
Catch merge-blocking security regressions in the PR diff.

## Review Instructions
Check the changed code for:
- exposed secrets or credentials
- missing authz/authn checks
- unsafe input handling
- XSS, SSRF, SQL injection, command injection, path traversal
- unsafe deserialization or insecure redirects

Call out only blocking issues. Reference the relevant code path or file when possible.

## Verdict Criteria
- **FAIL** if the diff introduces a real security vulnerability or exposes a secret.
- **PASS** if no blocking security issues are present in the diff.
```

### `.jean-ci/pr-checks/migration-safety.md`

```markdown
# Migration Safety

## Purpose
Catch rollout risks for changes that alter persistent data, contracts, or deploy sequencing.

## Review Instructions
Review the diff for:
- schema or data model changes
- renamed/removed config keys or environment variables
- API contract changes that need compatibility planning
- deploy ordering problems or missing backfill/migration steps

Fail only when the change is unsafe to merge without an explicit migration path.

## Verdict Criteria
- **FAIL** if the PR introduces a breaking migration or rollout hazard without a safe plan.
- **PASS** if no migration risk exists, or the migration path is explicit and safe.
```

### `.jean-ci/pr-checks/tests-and-docs.md`

```markdown
# Tests and Docs Coverage

## Purpose
Ensure behavior-changing PRs ship with enough validation and user-facing documentation.

## Review Instructions
Review the diff for feature or behavior changes and check whether the PR includes:
- test coverage for the changed behavior, or a clear reason why tests are not applicable
- documentation or README updates when setup, usage, or operator workflows changed
- migration notes when rollout steps are required

Do not fail for tiny refactors that do not change behavior.

## Verdict Criteria
- **FAIL** if the PR changes user-visible or operator-visible behavior without required tests or docs.
- **PASS** if tests/docs are sufficient for the scope of the change.
```

## Browser-Based E2E Checks

Set `OPENCLAW_USE_RESPONSES=true` to route reviews through `/v1/responses` (full agent with tools) instead of `/v1/chat/completions`. Requires `gateway.http.endpoints.responses.enabled: true` on the OpenClaw gateway.

```markdown
# E2E Dashboard Check

## Purpose
Verify the deployed dashboard renders cleanly in Chromium via Playwright CLI.

## Review Instructions
Use the `exec` tool to run:
`npx playwright screenshot --browser chromium 'https://your-app.com' /tmp/screenshot.png`
Verify exit code 0 and optionally verify key page content.

## Verdict Criteria
- **FAIL** if the Playwright command exits non-zero or the page fails to render.
- **PASS** if the screenshot succeeds and expected content loads.
```

## Copy-Paste Agent Authoring Prompts

### Ask an agent to add a migration-safety check

```text
Add a jean-ci custom PR review check to this repository.

Requirements:
- Do not change or disable the built-in default `jean-ci / Code Review`.
- Add a new additive file at `.jean-ci/pr-checks/migration-safety.md`.
- Use the standard jean-ci prompt structure with `# Title`, `## Purpose`, `## Review Instructions`, and `## Verdict Criteria`.
- Scope the prompt to schema, data migration, rollout sequencing, backfill safety, and rollback safety.
- Fail only for merge-blocking migration risks.
- Commit the change and include a short PR note that custom checks are additive to the default review.
```

### Ask an agent to add tests-and-docs coverage

```text
Add an additive jean-ci PR check at `.jean-ci/pr-checks/tests-and-docs.md`.

Rules:
- Keep the built-in `jean-ci / Code Review` as the always-on default review.
- Check for missing tests or missing user-facing docs only when genuinely required by the diff.
- Do not fail for small internal refactors that do not change behavior.
- Use the structured jean-ci prompt format and open a PR on a fresh branch.
```

## Validating Checks Locally Before Pushing

If you have the [MCP Server](./mcp-and-agents.md) or [Public REST API](./api-and-deployments.md) connected, validate prompt syntax via `list_pr_check_definitions` and test against your local git diff via `run_local_review` (or `POST /api/public/v1/local-review`).
