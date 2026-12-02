# Troubleshooting

Fast diagnosis when PR checks, custom prompts, gateway auth, approvals, MCP OAuth, or Coolify deploys behave unexpectedly.

## Symptom → Cause → Fix Matrix

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| **No checks appear on the PR** | Missing GitHub App permissions, repo not included in installation scope, or PR reviews disabled for the repo in `/admin`. | Verify the [GitHub App Checklist](./github-app-checklist.md), check Recent Deliveries in GitHub App settings, and confirm PR reviews are enabled in `/admin`. |
| **Only `jean-ci / Code Review` appears** | No `.jean-ci/pr-checks/*.md` files exist on the PR head commit (or they live on a different branch). | This is normal when no custom prompts exist. Commit valid `.jean-ci/pr-checks/*.md` files to the PR branch. |
| **Custom check fails immediately with prompt error** | Missing required headings (`# Title`, `## Purpose`, `## Review Instructions`, `## Verdict Criteria`) or missing explicit `PASS`/`FAIL` rules. | Rewrite the file to match the [Prompt Handbook](./prompt-handbook.md) schema. Built-in Code Review is unaffected. |
| **Review reports execution failed or `PAIRING_REQUIRED`** | `OPENCLAW_GATEWAY_URL` unreachable, invalid `OPENCLAW_GATEWAY_TOKEN`, or unapproved gateway device pairing. | Test `$OPENCLAW_GATEWAY_URL/health` with the bearer token, or approve/rotate the device via `openclaw devices list` and `openclaw devices approve <requestId>`. See [Gateway Security](./gateway-security.md). |
| **`/review` comment does nothing** | `issue_comment` webhook event is not enabled on the GitHub App, or comment text does not match `/review`. | Enable `issue_comment` on the GitHub App and comment `/review`. |
| **Check stays in progress awaiting tool approval** | Hermes requested permission for a tool call and paused the live run for human admin review. | Open the `/checks/<id>` link in the PR comment as the configured `ADMIN_GITHUB_ID` and choose **Approve once** or **Deny**. See [Tool Approvals](./tool-approvals.md). |
| **MCP client gets `403 Forbidden` on `/mcp`** | Browser/cross-origin request sent an untrusted `Origin` header blocked by MCP Streamable HTTP DNS-rebinding rules. | Ensure `BASE_URL` matches your public origin or add trusted origins to `MCP_ALLOWED_ORIGINS`. CLI/SDK clients without an `Origin` header are always allowed. |
| **Coolify auto-deploy never triggers** | Missing `registry_package` / `workflow_run` webhooks, package name mismatch in `.jean-ci/deployments.yml`, or missing `Packages: Read` permission. | Verify webhook events, check package URL spelling (`ghcr.io/org/repo`), and inspect `/api/public/v1/events` or `/admin/events`. |

## Key Mental Model

- **Default vs. additive**: `jean-ci / Code Review` is always the baseline review. Files in `.jean-ci/pr-checks/*.md` are strictly additive — they never replace the default check.
- **Keep prompts narrow**: If a custom prompt gives noisy verdicts, narrow its scope to a single merge-blocking concern and make the `FAIL` criteria concrete.
- **Human-only approvals**: Tool approval actions are intentionally browser-session only and never exposed over MCP or public bearer tokens.
