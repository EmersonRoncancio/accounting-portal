This is a [Next.js](https://nextjs.org) personal finance planner backed by PostgreSQL through Drizzle ORM.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Local database and tests

Production is expected to use hosted Neon PostgreSQL. Docker is only for local/test infrastructure.

Required environment variables:

- `DATABASE_URL`: PostgreSQL connection string.
- `AUTH_SECRET`: Auth.js secret used to sign session data.
- `AUTH_GOOGLE_ID`: Google OAuth client ID.
- `AUTH_GOOGLE_SECRET`: Google OAuth client secret.
- `GEMINI_API_KEY`: optional Gemini key for the AI guidance route.

Google OAuth must allow the Auth.js callback URL for each environment, for example `http://localhost:3000/api/auth/callback/google` locally.

## Authentication

`/login` is the public sign-in page; all application pages require a session and redirect unauthenticated visitors there. Database-backed application sessions expire after 30 days and roll forward at most once per 24 hours during authenticated requests. This renews the application session only; it does not request or rotate Google OAuth refresh tokens.

The proxy excludes APIs, including `/api/ai-advice`, so Route Handlers and Server Actions remain the authoritative authentication and ownership boundary. The AI route continues to return `401` without a session.

```bash
docker compose up -d postgres
cp .env.test.example .env.local
npm run dev
```

Verification commands:

```bash
npm test
npm run test:integration
npm run db:test:prepare
npx playwright install chromium
npm run test:e2e
```

The integration and Playwright flows use `TEST_DATABASE_URL`/`DATABASE_URL`, defaulting to the Docker Postgres URL in `.env.test.example`.

## Legacy planner data

Older local planner rows may not have an authenticated `user_id`. The application intentionally filters finance reads and mutations by the signed-in user ID, so unowned legacy rows are not shown to any authenticated user. Assign or archive those rows explicitly before enforcing `user_id` as non-null in a future migration.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
