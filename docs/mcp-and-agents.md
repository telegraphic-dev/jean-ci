# MCP Server & Agents Guide

`jean-ci` exposes a Streamable HTTP **Model Context Protocol (MCP `2026-07-28`)** server at `/mcp` (with `/api/mcp` alias), an official **Google Antigravity plugin**, and agent-first documentation (`llms.txt`, `llms-full.txt`, and per-page `.md` sources).

> Full protocol details are also available in [`mcp-server.md`](./mcp-server.md).

## Protocol & Discovery Endpoints

| Surface | Endpoint | Standard / Media Type |
| --- | --- | --- |
| Streamable HTTP MCP | `POST /mcp` (alias `/api/mcp`) | MCP `2026-07-28` (+ `2025-11-25` compat) |
| Protected Resource Metadata | `GET /.well-known/oauth-protected-resource/mcp` | RFC 9728 |
| Authorization Server Metadata | `GET /.well-known/oauth-authorization-server` | RFC 8414 |
| Dynamic Client Registration | `POST /oauth/register` | RFC 7591 + CIMD |
| OAuth Authorize / Token / Revoke | `/oauth/authorize`, `/oauth/token`, `/oauth/revoke` | OAuth 2.1 + PKCE `S256` |
| MCP Server Card | `GET /api/mcp/server-card` | SEP-2127 (`application/mcp-server-card+json`) |
| AI Catalog Discovery | `GET /.well-known/ai-catalog.json` | `application/ai-catalog+json` |

## Client Configuration

### Automatic OAuth 2.1 (Recommended — Claude, Cursor, VS Code, ChatGPT, Antigravity)

Add your `/mcp` URL with no manual tokens or custom headers. `jean-ci` automatically advertises RFC 9728/8414 discovery metadata, supports CIMD and DCR with PKCE `S256`, and reuses your existing GitHub admin OAuth login (`ADMIN_GITHUB_ID`):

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

### Static Bearer API Token (Headless / CI Scripts)

Create a token in `/admin` (stored hashed in `jean_ci_api_tokens`) or configure `PUBLIC_API_TOKEN` / `PUBLIC_API_TOKENS`:

```json
{
  "mcpServers": {
    "jean-ci": {
      "type": "http",
      "url": "https://jean-ci.example.com/mcp",
      "headers": {
        "Authorization": "Bearer ${JEAN_CI_API_TOKEN}"
      }
    }
  }
}
```

### Google Antigravity Plugin

```bash
agy plugin install https://github.com/telegraphic-dev/jean-ci
```

1. Enable `jean-ci` in **Customizations > Installed** (Antigravity App) or `/plugin` (Antigravity CLI).
2. Set `JEAN_CI_URL` (e.g. `https://jean-ci.example.com`, no trailing slash).
3. Complete the automatic OAuth 2.1 browser sign-in flow.

Bundled plugin components:
- **MCP Server (`jean-ci`)**: Streamable HTTP with 600s timeout and eagerly loaded `get_pr_reviews`, `get_review_check`, and `retrigger_pr_review`.
- **Skills**: `/triage-pr-review`, `/local-pr-review`, `/author-pr-check`.
- **Subagent**: `jean-ci-reviewer` (read-only PR review triage specialist).
- **Rule**: `rules/jean-ci-pr-checks.md` (glob-triggered on `.jean-ci/pr-checks/*.md`).

### MCPJam / MCP Inspector

```bash
npx -y @mcpjam/inspector@latest --url https://jean-ci.example.com/mcp
```

## Official MCP Extensions

| Extension | Identifier | Usage in jean-ci |
| --- | --- | --- |
| **MCP Apps** | `io.modelcontextprotocol/ui` | `get_pr_reviews` and `get_review_check` attach interactive `ui://jean-ci/review-inspector.html` views (verdicts, findings, diff preview, prompt, retrigger). |
| **MCP Tasks** | `io.modelcontextprotocol/tasks` | Long-running `retrigger_pr_review` and `run_local_review` return PostgreSQL-backed task handles (`resultType: "task"`) for `tasks/get` and `tasks/cancel`. |
| **Skills over MCP** | `io.modelcontextprotocol/skills` | Publishes verified Agent Skills (`skill://jean-ci/triage-pr-review/SKILL.md`, `skill://jean-ci/author-pr-check/SKILL.md`) with SHA-256 manifests. |
| **MCP Events** | `io.modelcontextprotocol/events` (SEP-3415) | Emits `pr_review.completed`, `pr_review.check_completed`, and `pr_review.approval_required` over Poll (`events/poll`) and signed HTTPS Webhook (`events/subscribe`). |
| **MCP Server Cards** | `ext-server-card` (SEP-2127) | Exposes `/.well-known/ai-catalog.json` and `/api/mcp/server-card` with CORS and ETag/`304` caching. |
| **MRTR Form Elicitation** | Core `2026-07-28` | Calling `override_pr_review` without `reason` returns `resultType: "input_required"` to collect explicit reason and confirmation. |

## MCP Tools Reference

### PR Reviews
- `list_open_prs` — List open PRs in review-enabled repos (`repo`, `status`, `staleOnly`).
- `list_pr_reviews` — Filter/paginate check runs (`repo`, `prNumber`, `status`, `conclusion`, `checkName`, `headSha`).
- `get_pr_reviews` — Full PR review rollup, tracking state, latest checks, and run history (MCP App UI).
- `get_review_check` — Deep inspection of a check run: findings summary, prompt, diff preview, override info, safe approval-wait indicator (MCP App UI).
- `retrigger_pr_review` — Retrigger all checks or specific `checkNames` on an open PR with optional `expectedHeadSha` guard (MCP Tasks).
- `override_pr_review` — Record a local Jean CI manual override to `PASS` on a failed completed check (MRTR Elicitation).
- `run_local_review` — Run `Code Review` + `.jean-ci/pr-checks/*.md` against a local unified diff before pushing (MCP Tasks).
- `list_pr_check_definitions` — Inspect global `Code Review` and `.jean-ci/pr-checks/*.md` prompts at a git ref with validation status.

### CI & Platform (OpenAPI Parity)
- `get_ci_stats` — Global health, open PRs, pending deployments, and scheduled task stats.
- `list_repos` / `get_repo` — Tracked repositories, settings, and activity counts.
- `list_pipelines` — Build → package → deploy pipeline runs.
- `list_deployments` — Coolify deployments for a repository.
- `list_events` — Recorded GitHub/Coolify webhook events.
- `list_tasks` — Scheduled task summaries or events (outputs redacted).

## Resources & Prompts

- **Resources**: `jean-ci://stats`, `jean-ci://repos`, `jean-ci://prs/open`, `jean-ci://checks/{checkId}`, `jean-ci://repos/{owner}/{repo}/prs/{prNumber}/reviews`, `ui://jean-ci/review-inspector.html`, `skill://jean-ci/...`.
- **Prompts**: `triage-pr-reviews`, `fix-review-findings`, `draft-pr-check-prompt` (with repo autocompletion).

## Security Boundary

Browser-session GitHub administrator controls for Hermes tool approvals (`POST /api/checks/{id}/approval`) are intentionally **not** exposed over MCP. When a check awaits approval, `get_review_check` returns `approvalStatus.waitingForApproval: true` and the `/checks/<id>` URL for a human admin.

## Agent-Friendly Documentation Endpoints

This documentation site is designed for direct agent ingestion:

- `llms.txt`: `./llms.txt` — Structured site index for LLMs
- `llms-full.txt`: `./llms-full.txt` — Single-fetch full documentation bundle
- `search-index.json`: `./search-index.json` — Machine-readable headings and summaries
- Per-page Markdown: Replace `.html` with `.md` on any doc page (advertised via `<link rel="alternate" type="text/markdown">`)
