# jean-ci Documentation

> Automated pull request reviews, Model Context Protocol (`2026-07-28`) server, approval-aware Hermes checks, and GHCR-to-Coolify deployments for GitHub repositories and coding agents.

- **Repository**: https://github.com/telegraphic-dev/jean-ci
- **Docs site**: https://telegraphic-dev.github.io/jean-ci/
- **Version**: `0.13.0`
- **Agent index**: [`llms.txt`](./llms.txt) · [`llms-full.txt`](./llms-full.txt)

## Overview

`jean-ci` is a self-hosted GitHub App and webhook orchestrator built for teams and AI coding agents:

1. **Always-on Built-in PR Review** — Every PR in a review-enabled repository receives the baseline `jean-ci / Code Review` GitHub Check and a visible PR review comment.
2. **Additive Custom Checks** — Commit structured markdown prompts to `.jean-ci/pr-checks/*.md` for domain-specific rules (security, migration safety, tests & docs, OpenAPI parity). Custom checks never disable or replace the built-in review.
3. **Approval-Aware Hermes Reviews** — When a reviewer tool needs permission to inspect surrounding code or execute a command, the check stays in progress and links a GitHub admin to `/checks/<id>` for one-shot **Approve once** / **Deny**.
4. **MCP Server (`2026-07-28`) & Antigravity Plugin** — Streamable HTTP MCP server at `/mcp` with automatic OAuth 2.1 (PKCE, DCR, CIMD), MCP Apps UI, MCP Tasks, Skills over MCP, and MCP Events (`pr_review.completed`, `pr_review.check_completed`, `pr_review.approval_required`).
5. **Public REST API & Local Diff Reviews** — Token-protected `/api/public/v1/*` endpoints with OpenAPI spec at `/api/public/openapi.json` and pre-push local review via `POST /api/public/v1/local-review`.
6. **Registry-Driven Coolify Deployments & Smoke Tests** — React to GHCR `registry_package` events (and `workflow_run` fallbacks) via `.jean-ci/deployments.yml` (or legacy `.jean-ci/coolify.yml`), then run post-deployment smoke tests from `.jean-ci/smoke-tests/*.md`.

## Quick Install

### Docker Compose (Recommended)

```bash
make bootstrap
# Edit .env with your GitHub App and OpenClaw gateway credentials
make doctor
docker compose up -d --build
```

### Google Antigravity Plugin

```bash
agy plugin install https://github.com/telegraphic-dev/jean-ci
```

### Remote MCP Client (Automatic OAuth 2.1)

```json
{
  "mcpServers": {
    "jean-ci": {
      "type": "http",
      "url": "https://jean-ci.example.com/mcp"
    }
  }
}
```

## Architecture

```text
GitHub Webhook / GHCR / PR Comment (/review)
  -> jean-ci (Next.js App + PostgreSQL)
     -> OpenClaw Gateway / Hermes Runs (PR Checks & Smoke Tests)
     -> GitHub Checks API & PR Review Comments
     -> Coolify API (Deployments) & Paperclip (Issue Sync)

Coding Agents / IDEs (Antigravity, Claude, Cursor, VS Code)
  <-> jean-ci /mcp (Streamable HTTP, OAuth 2.1 / Bearer Token)
```

## Documentation Map

- [Quickstart](./quickstart.md) — Local Docker Compose & Node setup, defaults, first custom check, `/review` trigger.
- [GitHub App Checklist](./github-app-checklist.md) — Required repository permissions, webhook events, and CLI verification.
- [Prompt Handbook](./prompt-handbook.md) — Custom check schema, production principles, starter prompt library, E2E checks, and agent prompts.
- [Tool Approvals](./tool-approvals.md) — Hermes approval-aware PR reviews, 30-minute wait window, Restart review, and security boundaries.
- [MCP Server & Agents](./mcp-and-agents.md) — Streamable HTTP `/mcp`, OAuth 2.1, client configs, MCP extensions, tools, and Google Antigravity plugin.
- [Public API & Deployments](./api-and-deployments.md) — `/api/public/v1/*`, `local-review`, Coolify auto-deploy, post-deploy smoke tests, and Paperclip sync.
- [Gateway Security](./gateway-security.md) — Private proxy topology, dedicated tokens, device pairing recovery (`PAIRING_REQUIRED`), and safe rotation.
- [Troubleshooting](./troubleshooting.md) — Symptom-to-fix matrix for checks, prompts, gateway auth, `/review`, approvals, MCP OAuth, and deploys.
