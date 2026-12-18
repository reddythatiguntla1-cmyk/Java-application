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

Prices are always taken from the database when an order is placed. The product catalogue is seeded on first start.

## Tests

```bash
cd api-server
mvn test
```