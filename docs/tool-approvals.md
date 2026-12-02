# Tool Approvals During PR Reviews

When Hermes needs permission to inspect surrounding code or execute a tool during a PR review, `jean-ci` pauses the live run cleanly instead of bypassing approvals or failing blindly.

> For the full protocol specification, private browser API contracts, portable catalog projection details, and qualification test suites, see the deep reference: [`review-tool-approvals.md`](./review-tool-approvals.md).

## How Approval-Aware Reviews Work

1. **Check stays in progress** — When Hermes raises a native `pending_controls` tool request, the GitHub Check remains **in progress**.
2. **Deduplicated PR comment** — `jean-ci` posts a single deduplicated PR comment linking directly to the authenticated `/checks/<id>` detail page. The comment contains only the link, reviewed SHA, and waiting status — never the tool command or arguments.
3. **Human admin decision** — An authenticated GitHub administrator (`ADMIN_GITHUB_ID`) opens `/checks/<id>`, inspects the exact command/reason (and edit payload, if any), and selects **Approve once** or **Deny**.
4. **Live run resumes** — **Approve once** resumes the exact same live Hermes run (not a new review). No session-wide or permanent "always approve" bypass is granted.
5. **Bounded 30-minute wait window** — Approval wait time is excluded from the 9-minute execution budget for up to 30 minutes (`approvals.timeout: 1800`) per prompt/generation.
6. **Clean incomplete outcome on deny/expiry** — A denied, expired, or unconfirmed tool request marks execution incomplete rather than producing a speculative `PASS` or a spurious `REQUEST_CHANGES`. Earlier concrete blocking findings are preserved.

## Security Boundary (Human-Only Approval)

- Tool approval decisions (`POST /api/checks/{id}/approval`) require an authenticated **GitHub admin browser session cookie**, exact `Origin` matching `BASE_URL`, and JSON payload validation.
- **Intentionally NOT exposed over MCP or the public bearer-token API.** Over MCP, `get_review_check` returns only a safe read-only indicator (`approvalStatus.waitingForApproval: true`) and the `/checks/<id>` URL for a human administrator to open.
- Repository-scoped "Always approve" is intentionally disabled until a native authenticated full-invocation identity contract exists.

## Restarting an Expired Review

After a tool approval expires, an administrator can click **Restart review** (`POST /api/checks/{id}/restart`) on `/checks/<id>`:

- Verifies every original native run is terminal, the repository is enabled, and the PR is still open at the exact reviewed head SHA.
- Atomically reserves one new check run across concurrent clicks/retries without mutating the completed original.
- The new run still requires its own fresh tool approval if needed.

## Configuration Prerequisites

```bash
# Require Hermes Runs transport (fail closed if unavailable)
OPENCLAW_USE_WEBSOCKET=false
OPENCLAW_USE_RUNS=true
OPENCLAW_GATEWAY_URL=https://openclaw.internal.example.com/p/jean
OPENCLAW_GATEWAY_TOKEN=replace-with-gateway-token

# Required strong admin auth (SESSION_SECRET must be >= 32 chars) + exact public origin
ADMIN_GITHUB_ID=your_github_user_id
SESSION_SECRET=replace-with-long-random-secret
BASE_URL=https://jean-ci.example.com

# Optional: operator-configured Discord webhook (safe link only, no commands/mentions)
REVIEW_APPROVAL_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
```

On the Hermes Jean profile host, configure the 30-minute native approval timeout before deployment:

```bash
hermes --profile jean config set approvals.timeout 1800
```

## Verification Suites

```bash
npm test
npm run build
REVIEW_APPROVAL_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/jean_approval_test npm run test:approvals:integration
REVIEW_APPROVAL_TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/jean_approval_test npm run test:approvals:http
```
