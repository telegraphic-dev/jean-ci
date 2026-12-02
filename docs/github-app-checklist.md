# GitHub App Checklist

When PR checks do not appear or `/review` comments are ignored, the root cause is almost always missing GitHub App permissions, missing webhook subscriptions, or installation scope. Use this checklist to verify your setup.

## Required Repository Permissions

| Permission | Access Level | Why jean-ci Needs It |
| --- | --- | --- |
| **Actions** | Read | Receive successful `workflow_run` completions and verify GHCR packages after builds finish. |
| **Checks** | Read & write | Create and update GitHub Check runs for built-in reviews, custom checks, and smoke tests. |
| **Contents** | Read | Fetch `.jean-ci/pr-checks/*.md`, `.jean-ci/smoke-tests/*.md`, and `.jean-ci/deployments.yml` (or `coolify.yml`). |
| **Pull requests** | Read & write | Read PR metadata/diffs, post PR reviews, and post Hermes approval-needed PR comments. |
| **Packages** | Read | Verify that a build workflow published the expected GHCR `sha-<commit>` container image. |
| **Metadata** | Read | Repository identity, installation scope, and basic repo metadata. |

## Required Webhook Events

Subscribe your GitHub App to these events:

```text
pull_request
pull_request_review
pull_request_review_comment
issue_comment
check_suite
installation
installation_repositories
registry_package
workflow_run
```

> **Common pitfall**: If `issue_comment` is missing, `/review` comments will silently do nothing. If `registry_package` and `workflow_run` are missing, Coolify auto-deploy will appear inactive even while PR reviews work normally.

## Required Environment Variables

```bash
# GitHub App
GITHUB_APP_ID=your_app_id
GITHUB_WEBHOOK_SECRET=your_webhook_secret
# Default Docker Compose setup expects the private key inline as base64
GITHUB_APP_PRIVATE_KEY_B64=base64_encoded_private_key

# GitHub OAuth (Admin Dashboard + MCP OAuth 2.1 sign-in)
GITHUB_CLIENT_ID=your_oauth_client_id
GITHUB_CLIENT_SECRET=your_oauth_client_secret
ADMIN_GITHUB_ID=your_github_user_id
SESSION_SECRET=replace-with-long-random-secret # at least 32 characters

# Public URL (exact externally visible origin)
BASE_URL=https://jean-ci.example.com
NEXT_PUBLIC_BASE_URL=https://jean-ci.example.com
```

## Verify Installation from CLI

Check GitHub App identity and webhook deliveries before debugging prompts:

```bash
gh api /app
```

Manual verification checklist:

- The GitHub App is installed on the target repository (not just the org with "selected repositories" excluding the repo).
- Every permission in the table above matches your App settings and was accepted on the installation.
- Webhook deliveries in **GitHub App → Advanced → Recent Deliveries** return HTTP `200` from your `BASE_URL/webhook` (or `/api/github/webhook`) endpoint.
- PR reviews are toggled **enabled** for the repository in the `/admin` dashboard.
