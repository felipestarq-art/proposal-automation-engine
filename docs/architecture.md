# Proposal Automation Engine - Architecture

## Overview

The Proposal Automation Engine is built following clean architecture principles with clear separation of concerns. The system processes CRM proposals, evaluates discount rules, and generates documents.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        External CRM Systems                         │
│           (Bitrix24, Salesforce, HubSpot, custom webhooks)          │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                        HTTP/REST
                             │
                ┌────────────▼─────────────┐
                │   API Gateway Layer      │
                │  - Input Validation      │
                │  - Authentication        │
                │  - Rate Limiting         │
                └────────────┬─────────────┘
                             │
        ┌────────────────────┼─────────────────────┐
        │                    │                     │
   ┌────▼────────┐   ┌──────▼────────┐   ┌────────▼────────┐
   │   Proposal   │   │   Discount    │   │  Configuration  │
   │  Validator   │   │    Engine     │   │   & Rules Mgmt  │
   │              │   │               │   │                 │
   │ - JSON Schema│   │ - Rule Eval   │   │ - Policy Config │
   │ - Type Check │   │ - Calculation │   │ - Rule Registry │
   │ - Business   │   │ - Approval    │   │ - Tier Settings │
   │   Rules      │   │   Decision    │   │                 │
   └──────┬───────┘   └──────┬────────┘   └────────┬────────┘
          │                  │                     │
          └──────────────────┼─────────────────────┘
                             │
                ┌────────────▼──────────────────────┐
                │    Document Generation Layer      │
                │                                   │
                │ - Google Drive API Integration   │
                │ - Template Processing            │
                │ - PDF Export                     │
                │ - Metadata Injection             │
                └────────────┬──────────────────────┘
                             │
        ┌────────────────────┼─────────────────────┐
        │                    │                     │
   ┌────▼────────┐   ┌──────▼────────┐   ┌────────▼────────┐
   │ PostgreSQL  │   │   Redis Cache │   │   Audit Logs    │
   │ Database    │   │   (Optional)   │   │                 │
   │             │   │                │   │ - Decisions     │
   │ - Proposals │   │ - Rule Cache   │   │ - Approvals     │
   │ - Rules     │   │ - Config Cache │   │ - Changes       │
   │ - Approvals │   │                │   │ - User Actions  │
   │ - Customers │   └────────────────┘   │                 │
   └─────────────┘                        └─────────────────┘
```

## Directory Structure

```
proposal-automation-engine/
├── src/
│   ├── api/                    # API Controllers/Handlers
│   │   └── handlers.ts         # Endpoint handlers (future)
│   ├── services/               # Business Logic Layer
│   │   ├── discount-engine.ts  # Core discount calculation
│   │   ├── proposal-service.ts # Proposal orchestration (future)
│   │   └── document-service.ts # Document generation (future)
│   ├── models/                 # Data Models & Types
│   │   ├── proposal.ts         # Proposal entities
│   │   ├── discount.ts         # Discount/rule entities
│   │   └── error.ts            # Custom error classes
│   ├── utils/                  # Utilities & Helpers
│   │   ├── logger.ts           # Logging configuration
│   │   ├── validators.ts       # Input validation
│   │   └── helpers.ts          # Calculation helpers
│   ├── middleware/             # Express middleware (future)
│   ├── config/                 # Configuration Management
│   │   └── index.ts            # Environment config
│   ├── index.ts                # Application entry point
│   └── tests/                  # Test files (colocated)
├── docs/                       # Documentation
│   ├── api.md                  # API Reference
│   ├── architecture.md         # This file
│   ├── discount-engine.md      # Rules engine guide
│   └── webhook-integration.md  # CRM integration
├── scripts/                    # Utility scripts
│   ├── init-db.sql            # Database initialization
│   └── seed-data.ts           # Test data seeding
├── Dockerfile                  # Container image
├── docker-compose.yml         # Local development stack
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
├── jest.config.js             # Test configuration
├── .eslintrc.json             # Linting rules
├── .prettierrc                # Code formatting
├── .env.example               # Environment template
├── .gitignore                 # Git ignore rules
├── README.md                  # Project overview
├── LICENSE                    # MIT License
└── CONTRIBUTING.md            # Contribution guide
```

## Key Components

### 1. **Discount Engine** (`src/services/discount-engine.ts`)

The heart of the system responsible for:
- Evaluating discount rules based on multiple conditions
- Calculating final discount percentages
- Determining approval requirements
- Classifying margin impact

**Key Classes:**
- `DiscountEngine` - Main orchestrator
- `DiscountRule` - Rule definition
- `DiscountCalculationContext` - Evaluation context

**Evaluation Flow:**
1. Build evaluation context from proposal
2. Filter applicable rules based on conditions
3. Calculate aggregate discount from applicable rules
4. Compare with user-requested discount
5. Apply policy maximums
6. Determine approval requirements
7. Classify margin impact

### 2. **Validators** (`src/utils/validators.ts`)

Input validation using Joi schema:
- `validateProposalRequest` - Full proposal validation
- `validateDiscount` - Discount range validation
- `validateMargin` - Margin requirement validation

### 3. **Configuration** (`src/config/index.ts`)

Centralized configuration management:
- Environment variable parsing
- Type-safe config object
- Discount policy settings
- Feature flags
- CRM credentials

## Design Patterns

### 1. **Dependency Injection**
Configuration and services are passed to components rather than globally imported:
```typescript
const engine = new DiscountEngine(config.discountPolicy);
```

### 2. **Error Handling**
Custom error classes for domain-specific errors:
```typescript
class DiscountValidationError extends Error
class InsufficientMarginError extends Error
```

### 3. **Stratified Logging**
Structured JSON logging at key decision points:
```typescript
logger.info('Discount evaluated', {
  proposalId,
  finalDiscount,
  marginImpact,
  rulesApplied: count
});
```

### 4. **Immutable Context**
Evaluation context is read-only, preventing side effects:
```typescript
private buildContext(request: ProposalRequest): DiscountCalculationContext
```

## Data Flow

### Creating a Proposal

```
1. CRM sends proposal via webhook
   └─> POST /api/proposals/create
       ├─> Validate input against schema
       ├─> Build evaluation context
       ├─> Load discount engine
       ├─> Evaluate all rules
       ├─> Calculate final discount
       ├─> Classify margin impact
       ├─> Determine approval need
       ├─> Store proposal in database
       ├─> Generate document (async)
       └─> Return response with proposal details

2. Database stores complete audit trail
   └─> proposals table
   └─> proposal_items table
   └─> audit_logs table
```

## Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Runtime | Node.js 18+ | Async-first, fast event loop |
| Language | TypeScript | Type safety, excellent DX |
| Framework | Express.js | Lightweight, widely adopted |
| Validation | Joi | Powerful schema validation |
| Logging | Pino | Structured JSON logging |
| Database | PostgreSQL | ACID guarantees, JSON support |
| Testing | Jest | Comprehensive testing framework |
| Containerization | Docker | Reproducible deployments |
| HTTP Client | Axios | Reliable HTTP requests |

## Scalability Considerations

### Horizontal Scaling
- Stateless API servers (no sessions)
- PostgreSQL connection pooling
- Optional Redis caching layer
- Database replicas for read scaling

### Performance Optimizations
- Rule evaluation caching
- Database query optimization via indexes
- Async document generation
- Batch proposal processing

### Monitoring & Observability
- Structured JSON logging
- Optional Sentry integration
- Optional Datadog APM
- Database query logs
- API request tracing

## Security

### Input Validation
- JSON Schema validation via Joi
- Type checking at runtime
- Sanitization of user input

### Authentication & Authorization
- API key authentication
- JWT support (future)
- Role-based access control (future)

### Data Protection
- Encryption for sensitive fields (future)
- Secrets management
- Database credential rotation
- HTTPS enforcement (reverse proxy)

### Audit Trail
- Complete proposal history
- Approval tracking
- Change logs
- User action logging

## Testing Strategy

### Unit Tests
- Discount calculation logic
- Validation functions
- Helper utilities

### Integration Tests
- End-to-end API flow
- Database operations
- External service mocks

### Test Coverage
- Minimum 80% line coverage
- 100% coverage for critical paths
- Scenario-based tests

**Running Tests:**
```bash
npm run test              # Run all tests
npm run test:coverage    # Generate coverage report
npm run test:watch      # Watch mode
```

## Deployment Architecture

```
┌──────────────────────────────────────────────┐
│         Container Orchestration              │
│        (Kubernetes, Docker Swarm, etc)       │
└──────────┬───────────────────────────────────┘
           │
    ┌──────▼──────────────────────┐
    │   Proposal Automation       │
    │   Engine Instances (Scaled) │
    │                             │
    │  pod: pae-api-1             │
    │  pod: pae-api-2             │
    │  pod: pae-api-3             │
    └──────┬──────────────────────┘
           │
    ┌──────▼──────────────────────┐
    │   PostgreSQL Cluster         │
    │   (Primary + Replicas)      │
    │                             │
    │   Primary: R/W              │
    │   Replica1: Read-only       │
    │   Replica2: Read-only       │
    └─────────────────────────────┘
```

## Future Enhancements

- [ ] Web dashboard for proposal management
- [ ] Multi-tenant support
- [ ] Machine learning for discount recommendations
- [ ] Real-time WebSocket updates
- [ ] Advanced approval workflows
- [ ] Multi-language document templates
- [ ] Revenue recognition tracking
- [ ] Integration marketplace

---

For more details, see the [API Documentation](./api.md) and [Discount Engine Guide](./discount-engine.md).
