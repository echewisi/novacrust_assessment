# Wallet Service

A simple wallet service built with NestJS for the backend take-home test.

## Tech Stack

- **Framework**: NestJS v11
- **Language**: TypeScript
- **Storage**: In-memory (Map-based)
- **Validation**: class-validator
- **Testing**: Jest

## Features

- ✅ Create wallet (with USD currency)
- ✅ Fund wallet with positive amounts
- ✅ Transfer between wallets with balance validation
- ✅ Fetch wallet details with transaction history
- ✅ Request validation and meaningful error responses
- ✅ Idempotency support for fund/transfer operations
- ✅ Unit tests

## Setup Instructions

### Prerequisites

- Node.js >= 18
- npm >= 8

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run start:dev

# The API will be available at http://localhost:3000
```

### Running Tests

```bash
# Run unit tests
npm run test

# Run tests with coverage
npm run test:cov
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/wallets` | Create a new wallet |
| `GET` | `/wallets` | Get all wallets |
| `GET` | `/wallets/:id` | Get wallet details with transaction history |
| `POST` | `/wallets/:id/fund` | Fund a wallet |
| `POST` | `/wallets/transfer` | Transfer between wallets |

### Request/Response Examples

#### Create Wallet
```bash
POST /wallets
Content-Type: application/json

{}
```
Response:
```json
{
  "id": "uuid",
  "currency": "USD",
  "balance": 0,
  "createdAt": "2025-01-01T00:00:00.000Z",
  "updatedAt": "2025-01-01T00:00:00.000Z"
}
```

#### Fund Wallet
```bash
POST /wallets/:id/fund
Content-Type: application/json

{
  "amount": 100,
  "idempotencyKey": "optional-unique-key"
}
```
Response:
```json
{
  "wallet": { "id": "...", "balance": 100, ... },
  "transaction": { "id": "...", "type": "FUND", "amount": 100, ... }
}
```

#### Transfer Between Wallets
```bash
POST /wallets/transfer
Content-Type: application/json

{
  "fromWalletId": "uuid1",
  "toWalletId": "uuid2",
  "amount": 50,
  "idempotencyKey": "optional-unique-key"
}
```
Response:
```json
{
  "fromWallet": { "balance": 50, ... },
  "toWallet": { "balance": 50, ... },
  "transactions": [...]
}
```

#### Get Wallet Details
```bash
GET /wallets/:id
```
Response:
```json
{
  "wallet": { "id": "...", "balance": 100, ... },
  "transactions": [
    { "type": "FUND", "amount": 100, ... },
    { "type": "TRANSFER_OUT", "amount": 50, ... }
  ]
}
```

## Error Responses

### Validation Error (400)
```json
{
  "statusCode": 400,
  "message": ["amount must be a positive number"],
  "error": "Bad Request"
}
```

### Wallet Not Found (404)
```json
{
  "statusCode": 404,
  "message": "Wallet with ID xxx not found"
}
```

### Insufficient Balance (400)
```json
{
  "statusCode": 400,
  "error": "Insufficient Balance",
  "message": "Wallet xxx has insufficient balance. Requested: 100, Available: 50"
}
```

## Assumptions

1. **Single Currency**: Only USD is supported (as per requirements)
2. **In-Memory Storage**: Data is lost on server restart (appropriate for assessment)
3. **No Authentication**: No user authentication is implemented
4. **Idempotency Keys**: Short-term storage, no TTL cleanup implemented
5. **Transaction Types**: FUND, TRANSFER_IN, TRANSFER_OUT
6. **Precision**: Using JavaScript number type (sufficient for demo purposes)

## Scaling Notes for Production

### Database
- Replace in-memory storage with PostgreSQL for ACID compliance
- Use proper decimal types for monetary values (e.g., `DECIMAL(19,4)`)
- Implement database transactions for transfer operations

### Idempotency
- Store idempotency keys in Redis with TTL (e.g., 24 hours)
- Use distributed locks for concurrent operations

### Concurrency
- Implement optimistic locking with version fields
- Use database-level locking for balance updates
- Consider CQRS pattern for read-heavy workloads

### Architecture
- Add message queue (RabbitMQ/Kafka) for async transaction processing
- Implement event sourcing for complete audit trail
- Add circuit breaker pattern for external service calls

### Security
- Add JWT authentication and authorization
- Rate limiting on API endpoints
- Input sanitization and audit logging
- Encrypt sensitive data at rest

### Monitoring
- Add health checks and readiness probes
- Implement distributed tracing (Jaeger/Zipkin)
- Set up metrics (Prometheus/Grafana)
- Centralized logging (ELK stack)

## Project Structure

```
src/
├── main.ts                     # Application entry point
├── app.module.ts               # Root module
├── wallet/
│   ├── wallet.module.ts        # Wallet module
│   ├── wallet.controller.ts    # REST endpoints
│   ├── wallet.service.ts       # Business logic
│   ├── wallet.service.spec.ts  # Unit tests
│   ├── wallet.controller.spec.ts
│   ├── dto/
│   │   ├── create-wallet.dto.ts
│   │   ├── fund-wallet.dto.ts
│   │   └── transfer.dto.ts
│   ├── entities/
│   │   ├── wallet.entity.ts
│   │   └── transaction.entity.ts
│   └── exceptions/
│       └── insufficient-balance.exception.ts
```

## License

UNLICENSED
