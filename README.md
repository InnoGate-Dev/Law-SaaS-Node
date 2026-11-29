# Law-SaaS-Node

Law-SaaS-Node is a Next.js SaaS starter for law firms and legal teams. It includes authentication, subscription billing, a dashboard, team management, and a PostgreSQL-backed data layer.

**Tech stack:** Next.js 15 · React 19 · TypeScript · Tailwind CSS · PostgreSQL · Drizzle ORM · Stripe · Firebase · Resend

## Features

- Authentication with JWT session cookies
- Stripe checkout and customer billing portal
- Subscription and plan management
- User, team, and organization management
- Owner and member role-based access
- Protected dashboard routes
- Database migrations and seed scripts
- Email delivery support
- Activity logging
- Docker-ready deployment
- Responsive shadcn/ui interface

## Requirements

- Node.js 18 or later
- pnpm
- PostgreSQL
- Stripe account
- Firebase project
- Email provider account

## Installation

```bash
git clone https://github.com/InnoGate-Dev/Law-SaaS-Node.git
cd Law-SaaS-Node
pnpm install
```

Create your local environment file:

```bash
cp .env.example .env
```

Configure the required database, authentication, Stripe, Firebase, and email values in `.env`.

## Database

Generate and apply database migrations:

```bash
pnpm db:generate
pnpm db:migrate
```

Seed the database:

```bash
pnpm db:seed
```

Open Drizzle Studio:

```bash
pnpm db:studio
```

## Development

Start the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production

Build and run the application:

```bash
pnpm build
pnpm start
```

## Docker

Build and start the application with Docker Compose:

```bash
docker compose up --build
```

Review `docker-compose.yml` before starting to confirm ports and environment variables.

## Stripe

Create a Stripe webhook endpoint in the Stripe dashboard. Send events to:

```text
https://your-domain.com/api/stripe/webhook
```

For local testing:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the Next.js development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Run the production server |
| `pnpm db:setup` | Set up the database |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply database migrations |
| `pnpm db:seed` | Seed initial data |
| `pnpm db:studio` | Open Drizzle Studio |

## Project Structure

```text
app/          Next.js routes, pages, and API endpoints
components/   Reusable React components
lib/          Database, authentication, and service utilities
public/       Static assets
```

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
