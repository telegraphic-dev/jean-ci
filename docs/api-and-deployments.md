# Public REST API & Deployments

Use the token-protected Public REST API (`/api/public/v1/*`) for programmatic CI visibility and pre-push local diff reviews, and configure registry-driven Coolify deployments, post-deploy smoke tests, and Paperclip PR sync.

## Public REST API

- **OpenAPI specification**: `GET /api/public/openapi.json`
- **Versioned prefix**: `/api/public/v1/*`
- **Authentication**: `Authorization: Bearer <token>` (create in `/admin` or bootstrap via `PUBLIC_API_TOKEN` / `PUBLIC_API_TOKENS`)

### Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/public/openapi.json` | Machine-readable OpenAPI 3 specification |
| `GET` | `/api/public/v1/health` | Service health status |
| `POST` | `/api/public/v1/local-review` | Run `Code Review` + git-backed `.jean-ci/pr-checks/*.md` against a local unified diff |
| `GET` | `/api/public/v1/stats` | Global CI counters and health overview |
| `GET` | `/api/public/v1/repos` | List tracked repositories |
| `GET` | `/api/public/v1/repos/{owner}/{repo}` | Single repository details |
| `GET` | `/api/public/v1/repos/{owner}/{repo}/counts` | Per-repo activity counts |
| `GET` | `/api/public/v1/checks?page=1&limit=50&repo=owner/repo` | Paginated check runs (also under `/repos/{owner}/{repo}/checks`) |
| `GET` | `/api/public/v1/pipelines?page=1&limit=20&repo=owner/repo` | Build → package → deploy pipelines (also per-repo) |
| `GET` | `/api/public/v1/events?page=1&limit=50&eventType=workflow_run` | Recorded webhook events (also per-repo) |
| `GET` | `/api/public/v1/repos/{owner}/{repo}/deployments` | Repository deployment history |
| `GET` | `/api/public/v1/tasks?view=summary` | Scheduled task summaries or `view=events` (redacted outputs) |

### Local Diff Review (`POST /api/public/v1/local-review`)

Run `jean-ci` against uncommitted local changes before pushing a PR:

```bash
curl -X POST "$JEAN_CI_URL/api/public/v1/local-review" \
  -H "Authorization: Bearer $JEAN_CI_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d @- <<'JSON'
{
  "repo": "telegraphic-dev/jean-ci",
  "title": "Local diff review",
  "body": "Run jean-ci against my working tree",
  "headSha": "327049e",
  "diff": "diff --git a/file b/file\n...",
  "selectedChecks": ["api-openapi-parity"]
}
JSON
```

Key constraints:
- `repo` must be `owner/repo`; `headSha` or `ref` is required.
- Custom prompts are always loaded from git (`.jean-ci/pr-checks/*.md`) at `headSha`/`ref`, never from caller-supplied prompt text.
- `selectedChecks` filters only git-backed checks; the built-in `Code Review` always runs.
- Oversized request bodies are rejected with HTTP `400`.

## Coolify Auto-Deploy

`jean-ci` is buildpack-agnostic: GitHub Actions builds and pushes images to GHCR, and `jean-ci` reacts to `registry_package` webhooks (with default-branch `workflow_run` + `sha-<commit>` fallback verification) and triggers `POST /api/v1/applications/{uuid}/start` on Coolify.

### Preferred Config: `.jean-ci/deployments.yml`

```yaml
# jean-ci deployment config
deployments:
  - provider: coolify
    package: ghcr.io/your-org/your-repo
    coolify_app: your-coolify-app-uuid
    environment: production
```

### Review-Only / No-Op Mode

```yaml
deployments:
  - provider: noop
    package: ghcr.io/your-org/your-repo
    environment: review-only
```

Legacy `.jean-ci/coolify.yml` remains supported for backward compatibility. Before upgrading Coolify 4.0.0 → 4.4.7, consult [`coolify-4.4-migration-gate.md`](./coolify-4.4-migration-gate.md).

## Post-Deployment Smoke Tests

Add markdown test files in `.jean-ci/smoke-tests/*.md` to automatically verify deployments after Coolify reports success:

```markdown
# Post-Deployment Health Check

Verify the deployed application is healthy.

### Steps
1. Fetch {{APP_URL}}/api/health with web_fetch
2. Verify response contains "ok" or "healthy"
3. Run `curl -s {{APP_URL}}/api/health | jq .status`

### Verdict
- VERDICT: PASS if health endpoint returns success
- VERDICT: FAIL if endpoint is unreachable or returns error
```

Supported template variables: `{{APP_URL}}`, `{{OWNER}}`, `{{REPO}}`, `{{SHA}}`. Results appear as GitHub Checks on the deployed commit (`jean-ci / smoke-test: <name>`).

## Paperclip PR Sync

When `PAPERCLIP_API_URL` and `PAPERCLIP_API_KEY` are configured, merged PRs automatically mark linked Paperclip issues as `done`. Supported references in the PR title or body:

- `https://paperclip.../issues/<issue-uuid>`
- `https://paperclip.../<company>/issues/<issue-id>`
- `Paperclip issue: <issue-uuid>` or `Paperclip issue: THE-91`
- `<!-- paperclip-issue-id:<issue-uuid-or-id> -->`

PRs closed without merging do not trigger a Paperclip status update.
