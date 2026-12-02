# Quickstart

Get from zero to your first automated `jean-ci` pull request review in under 10 minutes.

## 1. Start jean-ci

### Option A: Docker Compose (Recommended)

The stock easy-setup flow requires only Bash and Docker Compose. It starts `app` on `http://localhost:3000` and an internal `postgres` service.

```bash
make bootstrap
# Edit .env and replace required GitHub App + OpenClaw placeholders
make doctor
docker compose up -d --build
```

`make bootstrap` creates `.env`, generates local secrets, and syncs a URL-encoded `DATABASE_URL` from `POSTGRES_*`. `make doctor` verifies Docker/Compose and fails until placeholder GitHub/OpenClaw values are replaced with real credentials.

### Option B: Local Node.js

```bash
cp .env.example .env
npm ci
npm run build
npm run start
```

### Verify Health

```bash
curl -s http://localhost:3000/api/health
```

Expected response:

```json
{"ok":true}
```

## 2. Understand Default vs. Additive Checks

- **Always-on default review**: As soon as PR review is enabled for a repository, `jean-ci / Code Review` runs automatically — even if no `.jean-ci/pr-checks/` directory exists. It also posts the visible PR review comment.
- **Additive custom checks**: Files in `.jean-ci/pr-checks/*.md` add extra GitHub Checks. They **never** disable, hide, or replace the built-in `Code Review`.
- **Fail-fast validation**: Custom prompts are validated structurally before hitting the LLM so malformed prompts fail fast with an actionable error while the built-in review keeps running.

## 3. Add Your First Custom Check

Create `.jean-ci/pr-checks/security.md` in your repository:

```bash
mkdir -p .jean-ci/pr-checks
cat > .jean-ci/pr-checks/security.md <<'EOF'
# Security Review

## Purpose
Catch merge-blocking security regressions before they land.

## Review Instructions
Review the PR diff for exposed secrets, missing authorization checks, unsafe input handling, injection risk, path traversal, and broken trust boundaries.
Reference the changed code paths when you find a blocking issue.
Only fail for real merge-blocking problems.

## Verdict Criteria
- **FAIL** when the diff introduces a real vulnerability, exposes secrets, or removes a required authorization or validation guard.
- **PASS** when no merge-blocking security issues are present in the diff.
EOF
```

Commit and push the prompt on your PR branch:

```bash
git add .jean-ci/pr-checks/security.md
git commit -m "chore: add jean-ci security review"
```

## 4. Trigger and Verify a Review

`jean-ci` runs automatically on PR `opened`, `reopened`, `synchronize`, `ready_for_review`, and explicit `/review` issue comments.

```bash
gh pr comment <pr-number> --body "/review"
```

Expected GitHub PR output:

- `jean-ci / Code Review` check (always-on baseline)
- `jean-ci / security.md` check (additive repo check)
- A visible PR review comment posted by the built-in Code Review

## 5. Copy-Paste Agent Setup Prompt

Paste this prompt into OpenClaw, Antigravity, Claude Code, or Cursor to bootstrap `jean-ci` checks in a repository:

```text
Set up jean-ci PR reviews in this repository.

Requirements:
- Keep the built-in default `jean-ci / Code Review` enabled and untouched.
- Add one additive custom check at `.jean-ci/pr-checks/security.md`.
- Use the structured jean-ci prompt format with `# Title`, `## Purpose`, `## Review Instructions`, and `## Verdict Criteria` (explicit PASS and FAIL conditions).
- Make the custom check fail only for merge-blocking security issues.
- Commit the changes on a fresh branch and open a PR.
- In the PR summary, state that `.jean-ci/pr-checks/*` is additive and does not replace the built-in review.
```

## Next Steps

- Verify permissions in the [GitHub App Checklist](./github-app-checklist.md)
- Write sharp rules with the [Prompt Handbook](./prompt-handbook.md)
- Connect coding agents via the [MCP Server & Agents Guide](./mcp-and-agents.md)
