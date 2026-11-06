# Shiskin — Portfolio Platform (Tosif Sheraz)

A premium personal brand platform for **Tosif Sheraz** (known as "Shiskin") — entrepreneur, Founder & CEO of Core Elite Experts, and DevOps/Cloud engineer. One Next.js application delivers the public portfolio site, a built-in CMS dashboard (`#/admin`) for editing every section of the site without code, and a CI/CD pipeline (GitHub Actions + Vercel) that keeps deploys safe and repeatable. Live: [shiskin-portifilio.vercel.app](https://shiskin-portifilio.vercel.app).

## Tech stack

- **Framework:** Next.js 16 (App Router) + TypeScript 5
- **Styling:** Tailwind CSS 4 + shadcn/ui (New York) + Lucide icons, Framer Motion, next-themes (dark/light)
- **Database:** Prisma ORM + SQLite (see [`docs/deployment-ci.md`](docs/deployment-ci.md) for the production database plan)
- **Admin:** cookie-session auth (HMAC-signed), REST API under `/api/admin/**`, zod validation
- **CI/CD:** GitHub Actions (`lint → typecheck → prisma generate → build`) + Vercel (previews per branch, production from `main`)
- **Package manager (local):** bun

## Quickstart

```bash
bun install            # install dependencies
bun run db:generate    # generate the Prisma client
bun run db:push        # create the local SQLite database (db/custom.db)
bun prisma/seed.ts     # seed starter content (idempotent — safe to re-run)
bun run dev            # start the dev server
```

Then open <http://localhost:3000> for the site. The admin dashboard is at <http://localhost:3000/#/admin> — see docs/admin-guide.md for login instructions and the required security configuration.**.

## Scripts

| Script | What it does |
| --- | --- |
| `bun run dev` | Starts the dev server on port 3000 (logs to `dev.log`). |
| `bun run lint` | Runs ESLint across the project. |
| `bun run build` | Production build (`next build`, plus copying static assets for local standalone serving). |
| `bun run db:generate` | Generates the Prisma Client from `prisma/schema.prisma`. |
| `bun run db:push` | Syncs the Prisma schema to the database. |

## Project structure

```
src/app/                 App Router: page, layout, SEO (sitemap.ts, robots.ts), API routes
  api/admin/**           CMS admin API (login, collections, settings, messages, media)
  api/contact/           Public contact form endpoint
  api/media/[id]/        Serves uploaded media from the database
src/components/
  portfolio/             Public site sections (hero, about, projects, community, ...)
  admin/                 Admin dashboard UI (at #/admin)
src/lib/                 Data + helpers: portfolio.ts (static copy), cms.ts, auth.ts, db.ts
prisma/                  schema.prisma (CMS models) + seed.ts
docs/                    Guides for admins, Git beginners, and deployment
.github/workflows/       CI pipeline (lint, typecheck, prisma generate, build)
```

## Documentation

| Guide | Read it when… |
| --- | --- |
| [`docs/admin-guide.md`](docs/admin-guide.md) | You want to edit site content from the dashboard. |
| [`docs/git-guide.md`](docs/git-guide.md) | You (or a helper) are new to Git/GitHub and need the exact update workflow. |
| [`docs/deployment-ci.md`](docs/deployment-ci.md) | You are deploying to Vercel, touching CI, or deciding on the production database. |

## Content principles

> **No fabricated professional claims.** Every project, testimonial, metric, and credential on this site must be real and verifiable. Nothing is invented for looks — no fake clients, no invented numbers, no self-written testimonials. Drafts stay invisible until verified content is published.

## Environment variables

| Variable | Purpose | Where set |
| --- | --- | --- |
| `DATABASE_URL` | Database connection (local: `file:<absolute path>/db/custom.db`; production: hosted DB — see deployment docs). | `.env` locally; Vercel env vars in production. |
| `ADMIN_PASSWORD` | Password for the #/admin dashboard. Required; must contain at least 16 characters. No default password is provided. | `.env` locally; Vercel env vars in production. |
| `ADMIN_SESSION_SECRET` Required random secret of at least 32 characters used to sign admin session cookies. Keep it separate from ADMIN_PASSWORD.| `.env` locally; Vercel env vars in production. |
