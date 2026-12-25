# Electronics Fundamentals

A learning-focused electronics education app built with React, TypeScript, and TanStack Start.

## Development

You need Node.js and npm installed.

```sh
git clone <this-repository-url>
cd <repository-name>
npm install
npm run dev
```

## Build

```sh
npm run build
```

## Administrator panel and usage data

The `/admin` panel is restricted on the server to `ahmethaktanaygunes@gmail.com`.
TEVİT-marked accounts save lesson progress and submitted quiz responses for the
administrator. Other visitors are measured using a tab-scoped anonymous session
ID; their records contain visit time, approximate active duration, and country,
but no account ID or page history. IP addresses are not stored in these analytics
records. Country is taken from Cloudflare's country header when available, and
anonymous session records are pruned after 90 days. Student progress is deleted
with its account.

Apply pending database migrations before deploying:

```sh
npm run db:migrate
```

## Stack

- TanStack Start
- TypeScript
- React
- Tailwind CSS
