# jean-ci Documentation

> Self-hosted GitHub CI server for automated pull request reviews, additive repo-specific checks, GHCR-to-Coolify deployments, and post-deployment smoke tests.

- **Repository**: https://github.com/telegraphic-dev/jean-ci
- **Docs site**: https://telegraphic-dev.github.io/jean-ci/
- **Version**: `0.13.0`
- **Plain-text / LLM index**: [`llms.txt`](./llms.txt) · [`llms-full.txt`](./llms-full.txt)

## Overview

`jean-ci` is a self-hosted GitHub App and webhook orchestrator built around two core workflows:

1. **Automated Pull Request Reviews** — Every PR in a review-enabled repository receives the always-on baseline `jean-ci / Code Review` GitHub Check and a visible PR review comment. Commit structured Markdown prompts to `.jean-ci/pr-checks/*.md` for additive domain-specific checks (security, migration safety, tests & docs, API parity, browser E2E checks) without replacing the built-in review.
2. **GHCR-to-Coolify Deployments & Post-Deploy Smoke Tests** — React to GHCR container publishes (`registry_package` + default-branch `workflow_run` fallback) via `.jean-ci/deployments.yml` (or legacy `.jean-ci/coolify.yml`) to trigger buildpack-agnostic Coolify deployments, then verify live releases with `.jean-ci/smoke-tests/*.md`.
3. **Admin Dashboard & Tool Approval Safety** — Manage enabled repositories, edit the global default review prompt, inspect webhook events in `/admin`, and handle one-shot human **Approve once** / **Deny** reviewer tool decisions at `/checks/<id>`.
4. **Programmatic Integrations** — Query checks, pipelines, and deployments or run pre-push `local-review` diffs over the token-protected Public REST API (`/api/public/v1/*`, OpenAPI at `/api/public/openapi.json`), sync merged PRs to Paperclip, or connect IDEs and coding agents over Streamable HTTP `/mcp`.

## Quick Setup

### 1. Start the server (Docker Compose)

```bash
make bootstrap
# Edit .env with your GitHub App and OpenClaw gateway credentials
make doctor
docker compose up -d --build
curl -s http://localhost:3000/api/health
```

### 2. Add a custom PR check (`.jean-ci/pr-checks/security.md`)

```markdown
# Security Review

## Purpose
Catch merge-blocking security regressions in the PR diff.

## Review Instructions
Check changed code for exposed secrets, missing authz/authn checks, injection risk, and path traversal.
Only fail for blocking issues and cite the changed file path.

## Verdict Criteria
- **FAIL** if the diff introduces a real security vulnerability or exposes a secret.
- **PASS** if no blocking security issues are present in the diff.
```

### 3. Configure Coolify auto-deploy (`.jean-ci/deployments.yml`)

```yaml
deployments:
  - provider: coolify
    package: ghcr.io/your-org/your-repo
    coolify_app: your-coolify-app-uuid
    environment: production
```

## Architecture

```text
GitHub Events (PR open/sync/ready, /review, GHCR registry_package, workflow_run)
  -> jean-ci Server (Next.js + PostgreSQL)
     -> OpenClaw / Hermes (Built-in Code Review, .jean-ci/pr-checks/*.md, .jean-ci/smoke-tests/*.md)
     -> Coolify API (Buildpack-agnostic container deployments)
     -> GitHub Checks API, PR Review Comments, /admin, REST API (/api/public/v1/*), /mcp
```

## Documentation Map

- [Quickstart](./quickstart.md) — Docker Compose & Node setup, built-in vs. additive defaults, first custom check, and `/review` triggers.
- [GitHub App Checklist](./github-app-checklist.md) — Required repository permissions, webhook events, env vars, and CLI verification.
- [Prompt Handbook](./prompt-handbook.md) — Required custom check schema, starter prompt library, Playwright E2E checks, and authoring examples.
- [Deployments & Public API](./api-and-deployments.md) — Coolify auto-deploy (`.jean-ci/deployments.yml`), post-deployment smoke tests, Paperclip PR sync, REST API (`/api/public/v1/*`), and `local-review`.
- [Tool Approvals](./tool-approvals.md) — Approval-aware Hermes PR reviews, human-only `/checks/<id>` security boundary, 30-minute wait window, and Restart review.
- [Gateway Security](./gateway-security.md) — Private proxy topology, dedicated gateway tokens, device pairing recovery (`PAIRING_REQUIRED`), and safe rotation.
- [MCP & Coding Agents](./mcp-and-agents.md) — Connect Claude, Cursor, VS Code, or Antigravity over Streamable HTTP `/mcp` with OAuth 2.1.
- [Troubleshooting](./troubleshooting.md) — Symptom-to-fix matrix for checks, prompts, gateway auth, `/review`, approvals, and deploys.
