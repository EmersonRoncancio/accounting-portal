# Vercel release validation and rollback

This procedure is deliberately non-destructive until an operator runs a Vercel command. `npm run release:validate` only prints the procedure. `npm run release:predeploy` runs local checks and never deploys or calls Vercel.

## Prerequisites

In Vercel, set production values for `DATABASE_URL`, Auth.js credentials, and these Sentry variables:

- `NEXT_PUBLIC_SENTRY_DSN`
- `SENTRY_AUTH_TOKEN`
- `SENTRY_ORG`
- `SENTRY_PROJECT`

`SENTRY_AUTH_TOKEN` is build-only and must never be exposed through `NEXT_PUBLIC_` variables. Sentry is disabled locally and in tests when the DSN is absent. Source maps upload only when all three Sentry build variables are present.

## Before deployment

Run the checks locally:

```bash
npm run release:predeploy
```

The checks are format, lint, unit tests, integration tests, serial E2E/visual tests, and production build, in that order. The serial E2E run avoids competing for the suite's shared database lock. Provision the local test database and Playwright Chromium as described in the README before running them.

If the release includes a database migration, deploy additive and backward-compatible schema changes before code that requires them. Do not roll back an application deployment across a destructive or irreversible migration; restore or forward-fix the database separately.

## Preview and promotion

After Vercel creates a preview deployment, verify the smoke health endpoint and the critical authenticated flow manually:

```bash
npm run release:validate -- --preview-url https://<preview-url>
vercel inspect <preview-url>
vercel promote <preview-url-or-deployment-id>
```

The health endpoint is `GET /api/health`; it only returns `{"status":"ok"}` and does not expose configuration or database state. Promotion is intentionally manual.

## Production post-check and rollback

After promotion, verify health, recent logs, and new Sentry issues for the promoted release:

```bash
npm run release:validate -- --production-url https://<production-url>
vercel logs <production-deployment-id>
vercel inspect <production-deployment-id>
```

If the post-check fails, roll back to the prior known-good deployment, then confirm its status and logs:

```bash
vercel rollback <production-deployment-id>
vercel rollback status
vercel logs <rolled-back-deployment-id>
```

Record the deployment IDs, preview result, Sentry result, and rollback decision in the release ticket.
