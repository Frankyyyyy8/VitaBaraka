# VitaBaraka Backend

The API and administration platform for **VitaBaraka**, a modern supplement storefront. It combines a typed REST API with a server-rendered admin studio for managing products, categories, inventory, orders, members, and reviews.

## Highlights

- JWT authentication with member and administrator authorization
- Supplement catalog with search, filters, sorting, and pagination
- Category, inventory, order, member, and review management
- Protected EJS admin studio with operational dashboards
- Image uploads, validation, centralized errors, and structured services
- MongoDB persistence through Mongoose

## Technology

Node.js, Express, TypeScript, MongoDB, Mongoose, EJS, JWT, bcrypt, Multer, CORS, and Morgan.

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm
- A local or hosted MongoDB database

### Installation

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

The API runs at `http://localhost:3013/api` by default. The admin studio is available at `http://localhost:3013/admin/login`.

## Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | HTTP server port | `3013` |
| `MONGO_URL` | MongoDB connection string | Local VitaBaraka database |
| `JWT_SECRET` | Secret used to sign authentication tokens | Required |
| `JWT_EXPIRES_IN` | Authentication token lifetime | `7d` |
| `CLIENT_URL` | Browser origin allowed by CORS | `http://localhost:3000` |
| `NODE_ENV` | Application environment | `development` |

Keep real credentials in `.env`. That file is intentionally excluded from Git.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server with automatic reload |
| `npm run seed` | Seed the database with portfolio-ready sample data |
| `npm run build` | Compile TypeScript into `dist` |
| `npm start` | Run the compiled production server |

## API overview

All client endpoints are namespaced under `/api`.

| Area | Capabilities |
| --- | --- |
| Authentication | Sign up, sign in, sign out, and profile management |
| Supplements | Browse, search, filter, sort, paginate, create, update, and deactivate |
| Categories | Browse and administer product groupings |
| Orders | Secure server-priced checkout, order history, fulfillment, cancellation, and stock restoration |
| Reviews | Product feedback and administrator moderation |
| Members | Profile access and administrator member controls |

Supplement queries support `search`, `category`, `minPrice`, `maxPrice`, `halal`, `sort`, `page`, and `limit`.

## Architecture

```text
Request → Router → Middleware → Controller → Service → Mongoose model → MongoDB
```

```text
src/
├── controllers/    HTTP request and response coordination
├── libs/           Configuration, errors, enums, types, and utilities
├── middleware/     Authentication and centralized error handling
├── models/         Domain and persistence services
├── routes/         REST endpoint definitions
├── schema/         Mongoose schemas and models
├── seeds/          Development data seeding
├── views/admin/    Server-rendered administration interface
├── router.ts       Public and member API composition
└── router-admin.ts Admin studio composition
```

## Engineering decisions

- **Server-authoritative checkout:** the API reloads product prices and stock instead of trusting totals submitted by the browser.
- **Order snapshots:** item names, images, quantities, and prices are preserved so historical orders do not change when the catalog changes.
- **Independent admin session:** administrators use a scoped HTTP-only cookie, separate from customer authentication.
- **Reversible catalog removal:** supplements are deactivated rather than permanently deleted, preserving order and review relationships.
- **Thin controllers:** request handling stays separate from domain rules and database operations, making each layer easier to reason about.

## Portfolio scope

This repository implements the application layer and a local development workflow. Cash on delivery is the currently supported checkout method; card and wallet payments remain disabled until a regionally available provider can be integrated. Automated test coverage and hosted deployment are the main planned production-hardening steps.

## Admin studio

The protected admin interface provides catalog editing, category management, inventory visibility, order fulfillment, member controls, review moderation, journal publishing, and dashboard analytics. Administrator accounts are intentionally not exposed through public signup; promote a trusted existing member directly in MongoDB.

## Security notes

- Passwords are hashed before storage.
- Protected routes validate signed JWTs and enforce role access.
- Product deletion is implemented as reversible deactivation.
- Order item names and prices are snapshotted at checkout.
- Secrets, uploads, dependencies, and compiled output are excluded from Git.

## Related project

The React storefront lives in [VitaBaraka Frontend](https://github.com/Frankyyyyy8/VitaBaraka-frontend).

## License

This project is provided as a portfolio project.
