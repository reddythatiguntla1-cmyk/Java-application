# Java-application — Bamboo Bakery

A three-tier bakery ordering app that mirrors the architecture diagram:

```
Browser ──> bamboo-store (nginx, public :80)
               │  /api/* (APPLYN_PROXY)
               ▼
           api-server (Spring Boot, :8080, internal only)
               │  DATABASE_URL
               ▼
           db (PostgreSQL 17, :5432, internal only)
```

## Run with Docker

```bash
docker compose up --build
```

Open http://localhost. Optionally set `POSTGRES_PASSWORD` in a `.env` file (default `bakery`).

### Product admin page

Open http://localhost/#admin to add, edit, hide, or delete products. Writes need the
`ADMIN_TOKEN` environment variable (set it in `.env` or on the API service). If it is blank, admin writes are disabled (403).
Enter the same token in the admin page to unlock it. The storefront reaches the API through `API_HOST`/`API_PORT`
(bare hostname, default `api-server`/`8080`).

## Run locally (development)

Start PostgreSQL on `localhost:5432` with database `bakery`, user/password `bakery`, then:

```bash
cd api-server
mvn spring-boot:run
```

Serve the `frontend/` folder with any static server, or open `frontend/index.html`
(the API calls assume the `/api` path, so use the compose setup for the full experience).

## API

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/api/products` | List available products (optional `?category=`) |
| GET | `/api/products/{id}` | Get one product |
| POST | `/api/orders` | Place an order: `{customerName, customerPhone, items:[{productId, quantity}]}` |
| GET | `/api/orders` | List orders, newest first |
| GET | `/api/orders/{id}` | Get one order |
| GET | `/api/products/admin` | List all products, including hidden ones (requires `X-Admin-Token`) |
| POST | `/api/products` | Create a product (requires `X-Admin-Token`) |
| PUT | `/api/products/{id}` | Update a product (requires `X-Admin-Token`) |
| DELETE | `/api/products/{id}` | Delete a product (requires `X-Admin-Token`) |

Prices are always taken from the database when an order is placed. The product catalogue is seeded on first start.

## Tests

```bash
cd api-server
mvn test
```