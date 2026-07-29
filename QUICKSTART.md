# ⚡ Quick Start Guide

Get up and running with the Proposal Automation Engine in 5 minutes.

## Prerequisites

- Docker 20.10+ and Docker Compose 2.0+ (recommended)
- OR Node.js 18+ and PostgreSQL 14+ (for local development)
- curl or Postman (for testing)

## Option 1: Using Docker (Recommended)

### 1. Clone & Setup

```bash
git clone https://github.com/seu-usuario/proposal-automation-engine.git
cd proposal-automation-engine

# Copy environment template
cp .env.example .env
```

### 2. Configure Environment

Edit `.env` with your settings:

```bash
# Essential settings
PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# Database
DATABASE_URL=postgresql://pae_user:pae_password@db:5432/pae_db

# Discount Policy
DEFAULT_DISCOUNT_MARGIN=15
MAX_DISCOUNT_MARGIN=30
ADMIN_APPROVAL_THRESHOLD=20

# API Key
API_KEY=your-secure-key-here
```

### 3. Start Services

```bash
# Start all services (API + PostgreSQL)
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f api
```

### 4. Test the API

```bash
# Health check
curl http://localhost:3000/health

# Create a proposal
curl -X POST http://localhost:3000/api/proposals/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-secure-key-here" \
  -d '{
    "crmId": "deal_001",
    "customer": {
      "id": "cust_001",
      "name": "Test Company",
      "segment": "medium",
      "region": "northeast"
    },
    "items": [
      {
        "productId": "prod_001",
        "description": "Service",
        "quantity": 1,
        "unitPrice": 5000,
        "category": "services"
      }
    ],
    "requestedDiscountPercent": 10
  }'
```

✅ **Done!** The API is running.

---

## Option 2: Local Development

### 1. Prerequisites

```bash
# Install Node.js 18+
node --version  # Should be v18.0.0 or higher

# Install PostgreSQL 14+
psql --version
```

### 2. Clone & Install

```bash
git clone https://github.com/seu-usuario/proposal-automation-engine.git
cd proposal-automation-engine

# Install dependencies
npm install

# Copy and edit environment
cp .env.example .env
nano .env  # Edit with your database URL
```

### 3. Initialize Database

```bash
# Create database and schema
npm run db:migrate

# Test connection
npm run db:test-connection
```

### 4. Run Development Server

```bash
npm run dev

# Output should show:
# 🚀 Proposal Automation Engine started
# port: 3000
# environment: development
```

### 5. Test (same as Docker option)

```bash
curl http://localhost:3000/health
```

---

## Running Tests

```bash
# All tests
npm run test

# With coverage report
npm run test:coverage

# Watch mode (for development)
npm run test:watch
```

**Expected output:**
```
 PASS  src/services/discount-engine.test.ts
  DiscountEngine
    ✓ should calculate no discount for zero requested discount
    ✓ should apply requested discount when within limits
    ✓ should apply tier 1 discount for orders 51-100
    ...
```

---

## Code Quality Checks

```bash
# Linting
npm run lint

# Auto-fix issues
npm run lint:fix

# Format code
npm run format

# Type checking
npm run type-check
```

---

## Common Tasks

### Create a Proposal

**Using cURL:**
```bash
curl -X POST http://localhost:3000/api/proposals/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-api-key" \
  -d @- << 'EOF'
{
  "crmId": "deal_12345",
  "customer": {
    "id": "cust_001",
    "name": "Your Customer",
    "segment": "large",
    "region": "northeast"
  },
  "items": [
    {
      "productId": "prod_001",
      "description": "Your Product",
      "quantity": 1,
      "unitPrice": 10000,
      "category": "services"
    }
  ],
  "requestedDiscountPercent": 5
}
EOF
```

**Using Node.js:**
```bash
node examples/client-example.js
```

### Get Discount Rules

```bash
curl http://localhost:3000/api/rules \
  -H "Authorization: Bearer your-api-key"
```

### Get Configuration

```bash
curl http://localhost:3000/api/config
```

---

## Troubleshooting

### API won't start

```bash
# Check logs
docker-compose logs api

# Common issues:
# 1. Port 3000 already in use
#    → Change PORT in .env
# 2. Database connection failed
#    → Check DATABASE_URL in .env
#    → Ensure PostgreSQL is running
```

### Tests fail

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
npm run test
```

### Database errors

```bash
# Reinitialize database
npm run db:migrate

# Check connection
npm run db:test-connection
```

### Permission denied

```bash
# If on Linux/Mac
chmod +x scripts/*.sh
```

---

## Project Structure

```
proposal-automation-engine/
├── src/
│   ├── index.ts              # Main app
│   ├── services/             # Business logic
│   ├── models/               # Type definitions
│   ├── utils/                # Utilities
│   └── config/               # Configuration
├── docs/                     # Documentation
├── examples/                 # Usage examples
├── scripts/                  # Database scripts
├── Dockerfile                # Container config
├── docker-compose.yml        # Services
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
└── jest.config.js            # Test config
```

---

## Environment Variables

### Required
- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 3000)
- `API_KEY` - API authentication key

### Optional
- `LOG_LEVEL` - debug, info, warn, error (default: info)
- `NODE_ENV` - development, production (default: development)
- `GOOGLE_DRIVE_API_KEY` - Google Drive integration
- `BITRIX24_WEBHOOK_URL` - Bitrix24 CRM webhook

See `.env.example` for all options.

---

## Next Steps

### 1. Read Documentation
- [README.md](./README.md) - Project overview
- [docs/api.md](./docs/api.md) - API reference
- [docs/architecture.md](./docs/architecture.md) - System design
- [docs/discount-engine.md](./docs/discount-engine.md) - Rules engine guide

### 2. Integrate with CRM
- [docs/webhook-integration.md](./docs/webhook-integration.md) - Webhook setup
- Configure Bitrix24, Salesforce, or HubSpot

### 3. Customize
- Add custom discount rules
- Modify approval workflows
- Extend with document generation

### 4. Deploy
- Build Docker image: `npm run docker:build`
- Push to registry
- Deploy to Kubernetes/AWS/Azure

---

## Need Help?

- 📚 **Documentation**: See `docs/` folder
- 💬 **Discussions**: GitHub Discussions
- 🐛 **Issues**: Report bugs on GitHub
- 📧 **Email**: support@proposal-automation-engine.com

---

## Version Info

- **Version**: 0.1.0
- **Node.js**: 18+
- **TypeScript**: 5.0+
- **License**: MIT

---

**Ready to go! 🚀**

Start creating proposals with automated discount evaluation. See [examples/](./examples/) for more samples.
