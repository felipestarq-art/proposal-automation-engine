# Webhook Integration Guide

## Overview

The Proposal Automation Engine accepts webhook events from CRM systems to trigger proposal creation and discount evaluation. This guide covers integration with Bitrix24 and other CRM platforms.

## Webhook Architecture

```
CRM System (Bitrix24, Salesforce, HubSpot)
         │
         │ HTTP POST
         ▼
   ┌─────────────────────┐
   │  Webhook Endpoint   │
   │  POST /api/...      │
   └──────────┬──────────┘
              │
         ┌────▼────┐
         │ Validate │
         │ Signature│
         └──────────┘
              │
         ┌────▼──────────┐
         │  Parse Payload │
         └────┬───────────┘
              │
         ┌────▼────────┐
         │ Map to Model │
         └────┬────────┘
              │
         ┌────▼────────────────┐
         │ Create Proposal     │
         │ Evaluate Discount   │
         └────┬────────────────┘
              │
         ┌────▼──────────────┐
         │ Send Response      │
         │ to CRM             │
         └────────────────────┘
```

## Bitrix24 Integration

### Setup Instructions

#### 1. Enable Webhook in Bitrix24

1. Go to **Automation** > **Webhooks**
2. Click **Create Webhook**
3. Configure webhook trigger:
   - **When**: Quote/Deal status changes or is created
   - **Do**: Make HTTP request to your API

#### 2. Get Your API Key

```bash
# Generate API key
API_KEY=$(openssl rand -hex 32)
echo "API_KEY=$API_KEY" >> .env
```

#### 3. Configure Webhook URL

```
https://your-api-domain.com/api/webhooks/bitrix24
?api_key=YOUR_API_KEY
```

### Webhook Payload Format

Bitrix24 sends webhook data as `application/x-www-form-urlencoded`:

```bash
event=ONDEALSAVED
event_token=xxx
event_type=DEAL
deal_id=12345
deal_title=New Project
contact_id=789
contact_name=John Doe
deal_sum=50000
deal_currency=USD
stage_id=NEW
created_time=2024-01-15T10:30:00Z
```

### Mapping Bitrix24 → PAE Model

```typescript
interface Bitrix24Payload {
  event: string;
  event_type: string;
  deal_id: string;
  deal_title: string;
  contact_id: string;
  contact_name: string;
  deal_sum: number;
  deal_currency: string;
  products: string; // JSON array of products
}

function mapBitrix24ToProposal(payload: Bitrix24Payload): ProposalRequest {
  return {
    crmId: `bitrix24_${payload.deal_id}`,
    customer: {
      id: `bitrix24_contact_${payload.contact_id}`,
      name: payload.contact_name,
      segment: estimateSegment(payload.deal_sum), // Your logic
      region: 'default', // Get from contact in Bitrix24
      riskRating: 'low',
    },
    items: parseProducts(payload.products),
    requestedDiscountPercent: 0,
    metadata: {
      bitrix24_deal_id: payload.deal_id,
      bitrix24_stage: payload.stage_id,
      crm_source: 'bitrix24',
    },
  };
}
```

### Webhook Handler Implementation

```typescript
// src/api/webhooks/bitrix24.ts
import express, { Request, Response } from 'express';
import { logger } from '@utils/logger';
import { DiscountEngine } from '@services/discount-engine';
import { config } from '@config/index';

export const bitrix24Router = express.Router();
const discountEngine = new DiscountEngine(config.discountPolicy);

bitrix24Router.post('/bitrix24', async (req: Request, res: Response) => {
  try {
    // Verify API key
    const apiKey = req.query.api_key as string;
    if (apiKey !== config.auth.apiKey) {
      logger.warn('Invalid API key in Bitrix24 webhook');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const payload = req.body;
    logger.info('Bitrix24 webhook received', {
      dealId: payload.deal_id,
      event: payload.event,
    });

    // Map and validate
    const proposal = mapBitrix24ToProposal(payload);

    // Evaluate discount
    const result = await discountEngine.evaluateDiscount(proposal);

    // Send response back to Bitrix24
    const bitrix24Response = {
      deal_id: payload.deal_id,
      proposal_id: generateProposalId(),
      discount_approved: result.appliedDiscount,
      final_price: result.finalValue,
      document_url: result.document?.url,
      requires_approval: result.approvalRequired,
    };

    // Update deal in Bitrix24
    await sendBitrix24Update(payload.deal_id, bitrix24Response);

    res.status(200).json({
      success: true,
      data: bitrix24Response,
    });
  } catch (error) {
    logger.error('Error processing Bitrix24 webhook', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      error: 'Failed to process webhook',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

async function sendBitrix24Update(dealId: string, data: any): Promise<void> {
  // Call Bitrix24 REST API to update deal
  const payload = new URLSearchParams();
  payload.append('TITLE', data.deal_id);
  payload.append('UF_DISCOUNT', data.discount_approved.toString());

  // Implementation...
}
```

## Salesforce Integration

### OAuth Setup

1. Create Connected App in Salesforce
2. Get Client ID and Secret
3. Configure in `.env`:

```bash
SALESFORCE_CLIENT_ID=xxx
SALESFORCE_CLIENT_SECRET=yyy
SALESFORCE_INSTANCE_URL=https://your-instance.salesforce.com
```

### Webhook Mapping

```typescript
interface SalesforceOpportunity {
  Id: string;
  Name: string;
  AccountId: string;
  Account: {
    Name: string;
    BillingCity: string;
  };
  Amount: number;
  StageName: string;
  LineItems: {
    Quantity: number;
    UnitPrice: number;
    Product2: {
      Name: string;
    };
  }[];
}

function mapSalesforceToProposal(
  opportunity: SalesforceOpportunity
): ProposalRequest {
  return {
    crmId: `sf_${opportunity.Id}`,
    customer: {
      id: `sf_account_${opportunity.AccountId}`,
      name: opportunity.Account.Name,
      segment: 'medium', // Get from Account attributes
      region: opportunity.Account.BillingCity,
    },
    items: opportunity.LineItems.map((line) => ({
      productId: line.Product2.Id,
      description: line.Product2.Name,
      quantity: line.Quantity,
      unitPrice: line.UnitPrice,
      category: 'products', // Determine from product type
    })),
    requestedDiscountPercent: 0,
    metadata: {
      salesforce_opp_id: opportunity.Id,
      salesforce_stage: opportunity.StageName,
    },
  };
}
```

## HubSpot Integration

### API Setup

1. Create HubSpot Private App
2. Get API Key
3. Configure in `.env`:

```bash
HUBSPOT_API_KEY=xxxx
```

### Webhook Mapping

```typescript
interface HubSpotDeal {
  id: string;
  properties: {
    dealname: string;
    dealstage: string;
    amount: string;
    hubspotuserid: string;
    associations?: {
      contacts?: { id: string }[];
    };
  };
}

function mapHubSpotToProposal(deal: HubSpotDeal): ProposalRequest {
  return {
    crmId: `hubspot_${deal.id}`,
    customer: {
      id: deal.properties.hubspotuserid,
      name: deal.properties.dealname,
      segment: 'small', // Get from company info
      region: 'default',
    },
    items: [], // Get from line items in HubSpot
    requestedDiscountPercent: 0,
    metadata: {
      hubspot_deal_id: deal.id,
      hubspot_stage: deal.properties.dealstage,
    },
  };
}
```

## Generic Webhook Handler

For any CRM system:

```typescript
// src/api/webhooks/generic.ts
export const genericWebhookRouter = express.Router();

genericWebhookRouter.post('/generic', async (req: Request, res: Response) => {
  try {
    // 1. Validate signature
    const signature = req.headers['x-signature'] as string;
    if (!verifySignature(req.body, signature)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    // 2. Parse and map
    const proposal = parseWebhookPayload(req.body);

    // 3. Evaluate
    const result = await discountEngine.evaluateDiscount(proposal);

    // 4. Store and respond
    await saveProposal(result);

    res.status(201).json({
      proposalId: result.proposalId,
      discount: result.appliedDiscount,
      finalValue: result.finalValue,
      document: result.document,
    });
  } catch (error) {
    handleError(error, res);
  }
});

function verifySignature(payload: any, signature: string): boolean {
  const crypto = require('crypto');
  const secret = process.env.WEBHOOK_SECRET;
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
  return hmac === signature;
}
```

## Webhook Security

### 1. Signature Verification

Always verify webhook signatures:

```typescript
import crypto from 'crypto';

function verifyBitrix24Signature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const hmac = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(hmac),
    Buffer.from(signature)
  );
}
```

### 2. API Key Authentication

```bash
# Generate secure API key
openssl rand -base64 32

# Use in headers
Authorization: Bearer YOUR_API_KEY
```

### 3. IP Whitelisting

```bash
# .env
BITRIX24_WEBHOOK_IP_WHITELIST=195.211.226.0/24,195.211.227.0/24
```

### 4. Rate Limiting

```bash
RATE_LIMIT_REQUESTS=1000
RATE_LIMIT_WINDOW_MS=3600000  # Per hour
```

## Webhook Retry Strategy

Implement exponential backoff:

```typescript
async function sendWebhookWithRetry(
  url: string,
  payload: any,
  maxRetries: number = 3
): Promise<void> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      await axios.post(url, payload, { timeout: 5000 });
      return;
    } catch (error) {
      lastError = error as Error;
      const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
      await sleep(delay);
    }
  }

  throw lastError;
}
```

## Monitoring Webhooks

### Log All Webhooks

```bash
# Check logs for webhook events
docker-compose logs api | grep webhook
```

### Webhook Dashboard (Future)

Track webhook delivery status:

```
Bitrix24:  100 delivered, 2 failed, 98% success
Salesforce: 45 delivered, 1 failed, 97.8% success
HubSpot:   28 delivered, 0 failed, 100% success
```

## Testing

### Mock Webhook Events

```bash
# Test Bitrix24 webhook
curl -X POST http://localhost:3000/api/webhooks/bitrix24 \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "event=ONDEALSAVED&deal_id=123&contact_name=Test&deal_sum=5000"

# Test generic webhook
curl -X POST http://localhost:3000/api/webhooks/generic \
  -H "Content-Type: application/json" \
  -H "X-Signature: $(calculate_signature)" \
  -d '{
    "crmId": "deal_001",
    "customer": {...},
    "items": [...],
    "requestedDiscountPercent": 10
  }'
```

### Load Testing

```bash
# Generate 100 webhook events
ab -n 100 -c 10 \
  -p payload.json \
  http://localhost:3000/api/webhooks/generic
```

## Troubleshooting

### Webhook Not Received

1. Verify webhook URL is publicly accessible
2. Check firewall/NAT rules
3. Verify API key in webhook URL
4. Check CRM webhook logs

### Webhook Signature Invalid

1. Confirm shared secret matches
2. Check timestamp freshness
3. Verify payload encoding (JSON vs form-data)

### Timeout Errors

1. Increase webhook timeout in CRM
2. Optimize discount engine performance
3. Consider async processing with webhooks

---

For more information, see:
- [API Documentation](./api.md)
- [Architecture](./architecture.md)
- [Discount Engine](./discount-engine.md)
