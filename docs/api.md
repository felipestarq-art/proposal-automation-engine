# Proposal Automation Engine - API Reference

## Base URL
```
http://localhost:3000
```

## Authentication
All endpoints (except `/health`) require an API key in the `Authorization` header:

```bash
Authorization: Bearer YOUR_API_KEY
```

## Endpoints

### Health Check
```http
GET /health
```

Returns the health status of the API.

**Response:** `200 OK`
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "0.1.0"
}
```

---

### Create Proposal
```http
POST /api/proposals/create
```

Creates a new proposal and evaluates discount rules based on the provided data.

**Request Body:**
```json
{
  "crmId": "deal_12345",
  "customer": {
    "id": "cust_001",
    "name": "Empresa XYZ",
    "segment": "industrial",
    "region": "northeast",
    "riskRating": "low"
  },
  "items": [
    {
      "productId": "prod_001",
      "description": "Serviço de Consultoria",
      "quantity": 1,
      "unitPrice": 10000.00,
      "category": "services"
    }
  ],
  "requestedDiscountPercent": 5.0,
  "metadata": {
    "salesmanId": "user_42",
    "campaignId": "campaign_123"
  }
}
```

**Response:** `201 Created`
```json
{
  "proposalId": "prop_abc123def456",
  "crmId": "deal_12345",
  "status": "approved",
  "totalValue": 10000.00,
  "discountApplied": 5.0,
  "discountAmount": 500.00,
  "finalValue": 9500.00,
  "marginImpact": "safe",
  "approvalRequired": false,
  "document": {
    "url": "https://drive.google.com/file/d/...",
    "pdfUrl": "https://storage.com/proposals/..."
  },
  "auditTrail": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "evaluatedAt": "2024-01-15T10:30:01.000Z",
    "rulesApplied": [
      {
        "ruleId": "rule_volume_discount",
        "ruleName": "Volume Discount",
        "applicable": true,
        "discountPercent": 2.5,
        "reason": "Applied 2.5% from Volume Discount"
      }
    ],
    "evaluatorId": "system"
  }
}
```

**Error Responses:**

`400 Bad Request` - Invalid input:
```json
{
  "error": "Invalid request",
  "details": [
    {
      "field": "customer.segment",
      "message": "\"segment\" must be one of [small, medium, large, enterprise]"
    }
  ]
}
```

`500 Internal Server Error`:
```json
{
  "error": "Internal server error",
  "message": "Failed to process proposal"
}
```

---

### List All Rules
```http
GET /api/rules
```

Retrieves all discount rules currently configured in the system.

**Response:** `200 OK`
```json
{
  "rules": [
    {
      "id": "rule_volume_discount",
      "name": "Volume Discount",
      "description": "Apply discount based on order volume",
      "enabled": true,
      "priority": 1,
      "conditions": [
        {
          "type": "volume",
          "operator": "custom",
          "value": "evaluated_by_tiers"
        }
      ],
      "discountPercent": 2.5,
      "maxApplicableDiscount": null,
      "requiresApproval": false,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 3
}
```

---

### Get Specific Rule
```http
GET /api/rules/:ruleId
```

Retrieves a specific discount rule by ID.

**Parameters:**
- `ruleId` (string, required): The unique identifier of the rule

**Response:** `200 OK`
```json
{
  "id": "rule_volume_discount",
  "name": "Volume Discount",
  "description": "Apply discount based on order volume",
  "enabled": true,
  "priority": 1,
  "conditions": [...],
  "discountPercent": 2.5,
  "maxApplicableDiscount": null,
  "requiresApproval": false,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**

`404 Not Found`:
```json
{
  "error": "Rule not found",
  "ruleId": "rule_nonexistent"
}
```

---

### Get Configuration
```http
GET /api/config
```

Retrieves the current discount policy configuration and enabled features.

**Response:** `200 OK`
```json
{
  "discountPolicy": {
    "defaultMargin": 15,
    "minMargin": 5,
    "maxDiscount": 30,
    "adminApprovalThreshold": 20,
    "volumeDiscountTiers": [
      {
        "minQuantity": 10,
        "maxQuantity": 50,
        "discountPercent": 2
      },
      {
        "minQuantity": 51,
        "maxQuantity": 100,
        "discountPercent": 5
      }
    ]
  },
  "features": {
    "approvalWorkflow": true,
    "autoExportPdf": true,
    "discountAiRecommendation": false
  }
}
```

---

## Response Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 404 | Not Found |
| 500 | Internal Server Error |

---

## Data Types

### Customer Segment
- `small` - Up to 10 employees
- `medium` - 11-50 employees
- `large` - 51-500 employees
- `enterprise` - 500+ employees

### Product Category
- `services` - Service offerings
- `products` - Physical products
- `consulting` - Consulting/advisory services

### Proposal Status
- `pending_approval` - Awaiting manager approval
- `approved` - Approved and ready for execution
- `rejected` - Rejected by approver
- `expired` - Approval period expired

### Margin Impact
- `safe` - Discount within normal parameters (< 5% margin impact)
- `warning` - Moderate margin impact (5-20% margin impact)
- `critical` - High margin impact (> 20% margin impact)

---

## Examples

### Using cURL

```bash
# Create a proposal
curl -X POST http://localhost:3000/api/proposals/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "crmId": "deal_12345",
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

### Using JavaScript/Node.js

```javascript
const axios = require('axios');

async function createProposal() {
  try {
    const response = await axios.post(
      'http://localhost:3000/api/proposals/create',
      {
        crmId: 'deal_12345',
        customer: {
          id: 'cust_001',
          name: 'Test Company',
          segment: 'medium',
          region: 'northeast',
        },
        items: [
          {
            productId: 'prod_001',
            description: 'Service',
            quantity: 1,
            unitPrice: 5000,
            category: 'services',
          },
        ],
        requestedDiscountPercent: 10,
      },
      {
        headers: {
          Authorization: 'Bearer YOUR_API_KEY',
        },
      }
    );

    console.log(response.data);
  } catch (error) {
    console.error('Error:', error.response.data);
  }
}

createProposal();
```

---

## Rate Limiting

The API implements rate limiting to protect against abuse:

- **Limit**: 100 requests per 15 minutes per IP
- **Header**: `X-RateLimit-Remaining` shows remaining requests
- **Response**: `429 Too Many Requests` when limit exceeded

---

## Pagination

List endpoints support pagination via query parameters:

- `limit` (number, max 100): Results per page
- `offset` (number): Starting position

Example:
```http
GET /api/rules?limit=20&offset=0
```

---

## Error Handling

All error responses follow this format:

```json
{
  "error": "Error type",
  "message": "Detailed error message",
  "details": {}
}
```

Common error codes:
- `INVALID_DISCOUNT_RANGE` - Discount % must be 0-100
- `INVALID_TOTAL` - Total value must be > 0
- `INSUFFICIENT_MARGIN` - Requested discount exceeds allowed margin
- `RULE_NOT_FOUND` - Referenced rule doesn't exist

---

For more information, visit the [project documentation](../README.md).
