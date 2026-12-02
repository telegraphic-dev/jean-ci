# Gateway Security

Keep the OpenClaw / Hermes gateway private, scoped to a dedicated identity, and easy to rotate.

## Recommended Connection Shape

```bash
OPENCLAW_GATEWAY_URL=https://openclaw.internal.example.com
OPENCLAW_GATEWAY_TOKEN=replace-me
OPENCLAW_AGENT_ID=qa
```

Keep the gateway behind a private network or internal reverse proxy rather than exposing it directly to the public internet. `jean-ci` only needs HTTP access (or WebSocket RPC when enabled) to the internal endpoint plus a dedicated bearer token.

## Least-Privilege Habits

- **Mint a dedicated identity/token** for `jean-ci` — never reuse a personal human operator token.
- **Store secrets in env vars or secret managers** — never commit tokens into docs, `.jean-ci/` prompts, or repo configs.
- **Prefer private network routing** — bind the gateway internally or terminate behind an authenticated private proxy.
- **Do not confuse app `/api/health` with gateway auth** — verify the gateway endpoint directly during setup and rotation.

## Device Pairing & Auth Recovery

When the gateway returns structured auth recovery codes (`AUTH_TOKEN_MISMATCH`, `AUTH_DEVICE_TOKEN_MISMATCH`, or `PAIRING_REQUIRED`), `jean-ci` surfaces actionable guidance in logs and check errors.

### Recovering from `PAIRING_REQUIRED`

If logs or PR checks show `PAIRING_REQUIRED`, the gateway is waiting for explicit approval of the `jean-ci` device:

```bash
# 1. List pending device requests and note requestId + deviceId
openclaw devices list

# 2. Approve the pending jean-ci device
openclaw devices approve <requestId>

# 3. Verify approval
openclaw devices list
```

If approval alone does not resolve token drift, rotate the device credential with explicit operator scopes:

```bash
openclaw devices rotate \
  --device <deviceId> \
  --role operator \
  --scope operator.read \
  --scope operator.write \
  --scope operator.admin
```

You can also inspect requested gateway scopes and revoke the cached stored device token directly in the `/admin` dashboard so `jean-ci` requests a fresh token on the next action.

## Safe Token Rotation Workflow

1. Create a new dedicated gateway token.
2. Deploy `jean-ci` with the new `OPENCLAW_GATEWAY_TOKEN`.
3. Verify gateway reachability and run one sample `/review` check.
4. Revoke the previous token only after the new review succeeds.

```bash
curl -s -H "Authorization: Bearer $OPENCLAW_GATEWAY_TOKEN" "$OPENCLAW_GATEWAY_URL/health"
```
