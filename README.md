# Payment System API

A backend payment processing and double-entry ledger service built with NestJS, TypeScript, PostgreSQL, and Prisma ORM.

## Overview

This project implements core fintech backend patterns: atomic balance updates, immutable audit trails via double-entry bookkeeping, strict request idempotency, and deadlock prevention for concurrent transfers.

## Key Features

- **Accounts Management:** Create accounts in specific currencies and query current balances.
- **Financial Operations:** Support for `DEPOSIT`, `WITHDRAWAL`, and `TRANSFER` transactions.
- **Double-Entry Ledger:** Every transaction generates immutable `LedgerEntry` records (`+` / `-`) to guarantee an auditable balance history.
- **ACID Transactions & Atomicity:** All balance updates and ledger entries execute inside Prisma `$transaction` blocks with conditional balance checks (`gte`) to prevent overdrafts.
- **Strict Idempotency:** All mutation endpoints require an `Idempotency-Key` header. Request payloads are hashed with SHA-256: duplicate requests return the cached response, while reusing a key with a modified payload returns `409 Conflict`.
- **Deadlock Prevention:** Concurrent transfers deterministically sort account UUIDs before querying/updating rows, preventing circular lock dependencies (`A -> B` vs `B -> A`).
- **Precision Safety:** Monetary amounts are stored and calculated using `BigInt` to avoid floating-point rounding errors.
- **Paginated Ledger:** Retrieve account transaction history via `page` and `limit` query parameters.

## Tech Stack

| Category | Technologies |
| :--- | :--- |
| Runtime & Framework | Node.js, NestJS, TypeScript |
| Database & ORM | PostgreSQL, Prisma ORM |
| Validation | `class-validator`, `class-transformer` |
| Infrastructure | Docker, Docker Compose |

## Getting Started

### Prerequisites

- Node.js v18+
- Docker & Docker Compose

### Installation & Setup

1. Clone the repository:
   ```bash
   git clone [https://github.com/Maksimk9245/payment-system.git](https://github.com/Maksimk9245/payment-system.git)
   cd payment-system
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables by creating a `.env` file in the root directory:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/payment_system?schema=public"
   ```

4. Start PostgreSQL with Docker:
   ```bash
   docker-compose up -d
   ```

5. Run Prisma migrations:
   ```bash
   npx prisma migrate dev
   ```

6. Start the development server:
   ```bash
   npm run start:dev
   ```

## API Endpoints

Base URL: `/api/v1`

### Accounts

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/accounts` | Create a new account |
| `GET` | `/accounts/:id` | Get account details and balance |
| `GET` | `/accounts/:id/ledger?page=1&limit=20` | Get paginated transaction ledger |

### Transactions

All transaction endpoints require the `Idempotency-Key` HTTP header.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/transactions/deposit` | Deposit funds into an account |
| `POST` | `/transactions/withdraw` | Withdraw funds from an account |
| `POST` | `/transactions/transfer` | Transfer funds between two accounts |

## Project Structure

```text
src/
├── modules/
│   ├── accounts/          # Account creation, retrieval, paginated ledger
│   └── transactions/      # Deposit, withdraw, transfer, idempotency helper
├── prisma/                # PrismaService & database connection
└── main.ts                # Application bootstrap & global ValidationPipe
```

## Roadmap

- [x] Double-entry ledger & atomic balance updates
- [x] Strict idempotency (`Idempotency-Key` + SHA-256)
- [x] Paginated account ledger endpoint
- [x] Deadlock prevention in `transfer` via deterministic account ID sorting
- [ ] Unit and integration tests (Jest)