# Payment System API

A backend payment processing and double-entry ledger service built with NestJS, TypeScript, PostgreSQL, and Prisma ORM.

## Features

- **Accounts Management:** Create accounts in specific currencies and check current balances.
- **Financial Operations:** Support for `DEPOSIT`, `WITHDRAWAL`, and `TRANSFER` transactions.
- **Double-Entry Ledger:** Every transaction creates immutable `LedgerEntry` records (`+` / `-`) to ensure an auditable balance history.
- **ACID Transactions & Atomicity:** All balance updates and ledger writes run inside Prisma `$transaction` blocks with conditional balance checks (`gte`) to prevent overdrafts.
- **Strict Idempotency:** All mutation requests require an `Idempotency-Key` header. Request payloads are hashed with SHA-256: duplicate requests return the cached response, while reusing a key with a different payload returns `409 Conflict`.
- **Precision Safety:** Monetary amounts are stored and calculated using `BigInt` to avoid floating-point rounding errors.
- **Paginated Ledger:** Retrieve account transaction history with `page` and `limit` query parameters.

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