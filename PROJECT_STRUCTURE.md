# Proposal Automation Engine - Project Structure

## Complete Directory Tree

```
proposal-automation-engine/
│
├── 📄 README.md                    # Project overview and getting started
├── 📄 CONTRIBUTING.md              # Contribution guidelines
├── 📄 LICENSE                      # MIT License
├── 📄 PROJECT_STRUCTURE.md         # This file
│
├── 📦 package.json                 # Node.js dependencies
├── 📦 package-lock.json            # Locked dependency versions
│
├── ⚙️ tsconfig.json                # TypeScript configuration
├── ⚙️ jest.config.js               # Jest testing framework config
├── ⚙️ .eslintrc.json               # ESLint linting rules
├── ⚙️ .prettierrc                  # Code formatting rules
│
├── 🐳 Dockerfile                   # Container image definition
├── 🐳 docker-compose.yml           # Local development stack
│
├── .env.example                    # Environment variables template
├── .gitignore                      # Git ignore patterns
│
├── 📁 src/                         # Source code
│   │
│   ├── index.ts                    # Application entry point
│   │                               # - Server initialization
│   │                               # - Express app setup
│   │                               # - Route registration
│   │                               # - Error handling
│   │
│   ├── 📁 models/                  # Data models and type definitions
│   │   ├── proposal.ts             # Proposal-related types
│   │   │                           # - ProposalRequest interface
│   │   │                           # - ProposalResponse interface
│   │   │                           # - LineItem interface
│   │   │                           # - Customer interface
│   │   │
│   │   ├── discount.ts             # Discount-related types
│   │   │                           # - DiscountRule interface
│   │   │                           # - DiscountCalculationContext
│   │   │                           # - DiscountCalculationResult
│   │   │                           # - Custom error classes
│   │   │
│   │   └── error.ts                # Error handling types (future)
│   │
│   ├── 📁 services/                # Business logic layer
│   │   ├── discount-engine.ts      # 🎯 CORE: Discount calculation
│   │   │                           # - Rule evaluation
│   │   │                           # - Discount calculation
│   │   │                           # - Approval logic
│   │   │
│   │   ├── discount-engine.test.ts # Unit tests for discount engine
│   │   │                           # - 18+ test scenarios
│   │   │                           # - Volume-based tests
│   │   │                           # - Margin impact tests
│   │   │
│   │   ├── proposal-service.ts     # Proposal orchestration (future)
│   │   ├── document-service.ts     # Document generation (future)
│   │   └── approval-service.ts     # Approval workflow (future)
│   │
│   ├── 📁 utils/                   # Utility functions
│   │   ├── logger.ts               # Structured logging (Pino)
│   │   │                           # - JSON logging
│   │   │                           # - Log level configuration
│   │   │                           # - Pretty printing (dev mode)
│   │   │
│   │   ├── validators.ts           # Input validation (Joi)
│   │   │                           # - Proposal request validation
│   │   │                           # - Line item validation
│   │   │                           # - Customer validation
│   │   │
│   │   └── helpers.ts              # Common utility functions
│   │                               # - Calculation helpers
│   │                               # - ID generation
│   │                               # - Margin classification
│   │
│   ├── 📁 middleware/              # Express middleware (future)
│   │   ├── auth.ts                 # Authentication middleware
│   │   ├── error-handler.ts        # Error handling
│   │   └── logging.ts              # Request logging
│   │
│   ├── 📁 config/                  # Configuration management
│   │   └── index.ts                # Environment configuration
│   │                               # - Database config
│   │                               # - Google Drive settings
│   │                               # - Discount policy settings
│   │                               # - CRM integration settings
│   │
│   └── 📁 tests/                   # Additional test files (future)
│       ├── integration/
│       ├── fixtures/
│       └── mocks/
│
├── 📁 docs/                        # Documentation
│   ├── api.md                      # 📚 API Reference
│   │                               # - All endpoints documented
│   │                               # - Request/response examples
│   │                               # - Error codes
│   │
│   ├── architecture.md             # 🏗️ Architecture Guide
│   │                               # - System design
│   │                               # - Component overview
│   │                               # - Design patterns
│   │                               # - Tech stack justification
│   │
│   ├── discount-engine.md          # 📖 Discount Engine Guide
│   │                               # - Rule system explained
│   │                               # - Configuration guide
│   │                               # - Custom rule creation
│   │                               # - Testing strategies
│   │
│   ├── webhook-integration.md      # 🔗 Webhook Integration
│   │                               # - Bitrix24 setup
│   │                               # - Salesforce mapping
│   │                               # - HubSpot integration
│   │                               # - Security best practices
│   │
│   ├── google-drive-setup.md       # 🗂️ Google Drive Setup (future)
│   ├── testing.md                  # 🧪 Testing Guide (future)
│   └── deployment.md               # 🚀 Deployment Guide (future)
│
├── 📁 scripts/                     # Utility scripts
│   ├── init-db.sql                 # Database initialization
│   │                               # - Schema creation
│   │                               # - Indexes
│   │                               # - Default rules
│   │                               # - Triggers for updated_at
│   │
│   ├── seed-data.ts                # Test data seeding (future)
│   ├── migrate-discount-rules.ts   # Migration script (future)
│   └── backup-database.sh          # Database backup (future)
│
├── 📁 examples/                    # Usage examples
│   ├── proposals-rest.http         # HTTP request examples
│   ├── webhook-payloads.json       # Sample webhook data
│   └── nodejs-client.js            # Node.js client example
│
└── 📁 .github/                     # GitHub configuration (future)
    ├── workflows/
    │   ├── test.yml                # CI: Run tests
    │   ├── lint.yml                # CI: Linting
    │   └── deploy.yml              # CI: Deploy to production
    │
    └── ISSUE_TEMPLATE/
        ├── bug_report.md
        └── feature_request.md
```

## File Purposes

### Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | Project metadata, dependencies, scripts |
| `tsconfig.json` | TypeScript compiler options |
| `jest.config.js` | Test runner configuration |
| `.eslintrc.json` | Code linting rules |
| `.prettierrc` | Code formatting rules |
| `.env.example` | Environment variable template |
| `.gitignore` | Files to exclude from git |

### Docker Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage container build |
| `docker-compose.yml` | Development environment orchestration |

### Source Code

| Directory | Purpose |
|-----------|---------|
| `src/models/` | Type definitions and interfaces |
| `src/services/` | Business logic and algorithms |
| `src/utils/` | Reusable utility functions |
| `src/middleware/` | Express request/response middleware |
| `src/config/` | Application configuration |

### Documentation

| File | Audience |
|------|----------|
| `README.md` | Everyone - quick start and overview |
| `CONTRIBUTING.md` | Contributors - how to submit changes |
| `docs/api.md` | Integrators - API reference |
| `docs/architecture.md` | Developers - system design |
| `docs/discount-engine.md` | Developers - business logic |
| `docs/webhook-integration.md` | Integrators - CRM setup |

### Scripts

| File | Purpose |
|------|---------|
| `scripts/init-db.sql` | PostgreSQL schema initialization |
| `scripts/seed-data.ts` | Populate test data |
| `scripts/migrate-*.ts` | Database migrations |

## Lines of Code (Estimated)

```
Core Services:
  - discount-engine.ts        ~400 LOC
  - Subtotal Services:        ~400 LOC

API & Utils:
  - index.ts                  ~350 LOC
  - validators.ts             ~100 LOC
  - helpers.ts                ~100 LOC
  - Subtotal API:             ~550 LOC

Configuration:
  - config/index.ts           ~150 LOC

Models:
  - proposal.ts               ~60 LOC
  - discount.ts               ~80 LOC
  - Subtotal Models:          ~140 LOC

Tests:
  - discount-engine.test.ts   ~450 LOC

Documentation:
  - README.md                 ~400 LOC
  - docs/                     ~1500 LOC

Docker & Config:
  - Dockerfile                ~50 LOC
  - docker-compose.yml        ~80 LOC
  - tsconfig.json             ~40 LOC
  - Subtotal:                 ~170 LOC

TOTAL ESTIMATED: ~3,650 LOC (Production code)
                 ~2,500 LOC (Documentation)
```

## Module Dependencies

```
index.ts (Express Server)
├── config/index.ts
├── services/discount-engine.ts
│   ├── models/discount.ts
│   ├── models/proposal.ts
│   ├── utils/logger.ts
│   ├── utils/helpers.ts
│   └── utils/validators.ts
├── utils/validators.ts
├── utils/helpers.ts
└── utils/logger.ts

Test Files:
└── services/discount-engine.test.ts
    └── services/discount-engine.ts
```

## Development Workflow

### 1. **Setup Phase**
```
.env.example → .env
↓
npm install
↓
docker-compose up -d
```

### 2. **Development Phase**
```
npm run dev        # Watch mode development
```

### 3. **Testing Phase**
```
npm run test              # Run all tests
npm run test:coverage     # With coverage report
npm run test:watch       # Watch mode
```

### 4. **Quality Assurance**
```
npm run lint       # Check code style
npm run format     # Auto-format code
npm run type-check # TypeScript validation
```

### 5. **Build & Deploy Phase**
```
npm run build      # Compile TypeScript
npm start          # Run compiled version

# Or use Docker
npm run docker:build
npm run docker:up
```

## Key Statistics

- **Total Directories**: 10+
- **Total Files**: 25+
- **Documentation Files**: 8
- **Test Files**: 1 (with 18+ test cases)
- **Configuration Files**: 7
- **Source Files**: 10
- **Schema Files**: 1

## Future Structure (Roadmap)

```
additional planned directories:
  src/api/                    # API handlers/routes
  src/middleware/             # Express middleware
  src/jobs/                   # Background jobs
  src/integrations/           # External service clients
  tests/integration/          # Integration tests
  tests/fixtures/             # Test data
  examples/                   # Usage examples
  .github/workflows/          # CI/CD pipelines
```

---

Generated: 2024-01-15
Version: 0.1.0
