# Discount Rules Engine - Complete Guide

## Overview

The Discount Engine is the core component that evaluates discount rules, calculates final discounts, and determines approval requirements. It implements a rule-based system with conditions, priorities, and impact classification.

## How It Works

### Rule Evaluation Pipeline

```
Input Proposal
      │
      ▼
Build Evaluation Context
      │
      ├─ Customer segment
      ├─ Total order value
      ├─ Product categories
      ├─ Order region
      └─ Requested discount %
      │
      ▼
Load All Rules (sorted by priority)
      │
      ▼
Filter Applicable Rules
      │ (Only enabled rules with matching conditions)
      │
      ├─ Volume Discount: Check if volume >= threshold
      ├─ Customer Segment: Check if in eligible segment list
      ├─ Category Discount: Check if products match categories
      └─ Custom Rules: Evaluate conditions
      │
      ▼
Calculate Aggregate Discount
      │ (Sum all applicable rule discounts)
      │
      ▼
Compare with Requested Discount
      │ (Use maximum of system-calculated or requested)
      │
      ▼
Apply Policy Maximums
      │ (Cap at maxDiscount threshold)
      │
      ▼
Calculate Margin Impact
      │ (Classify as safe/warning/critical)
      │
      ▼
Determine Approval Requirement
      │ (Required if exceeds adminApprovalThreshold)
      │
      ▼
Output DiscountCalculationResult
```

## Default Rules

The system comes with three pre-configured rules:

### 1. Volume Discount
- **ID**: `rule_volume_discount`
- **Priority**: 1 (highest)
- **Discount**: 2.5%
- **Condition**: Order value >= $5,000
- **Approval Required**: No
- **Purpose**: Reward bulk orders

### 2. Customer Segment Discount
- **ID**: `rule_customer_segment`
- **Priority**: 2
- **Discount**: 3%
- **Condition**: Customer segment is `large` or `enterprise`
- **Approval Required**: No
- **Purpose**: Loyalty discount for key accounts

### 3. Category Discount
- **ID**: `rule_category_discount`
- **Priority**: 3
- **Discount**: 2%
- **Condition**: Products in `services` or `consulting` category
- **Approval Required**: No
- **Purpose**: Service offerings incentive

## Configuration

### Policy Settings

Define discount policies in `.env`:

```bash
# Margin thresholds (in percentage)
DEFAULT_DISCOUNT_MARGIN=15          # Default acceptable margin loss
MIN_DISCOUNT_MARGIN=5               # Never go below this margin
MAX_DISCOUNT_MARGIN=30              # Absolute maximum discount

# Approval workflow
ADMIN_APPROVAL_THRESHOLD=20         # Discounts > 20% need approval
```

### Volume Tiers

Configure volume-based discount tiers:

```bash
VOLUME_DISCOUNT_TIER_1=10-50:2      # Quantity 10-50 = 2% discount
VOLUME_DISCOUNT_TIER_2=51-100:5     # Quantity 51-100 = 5% discount
VOLUME_DISCOUNT_TIER_3=100+:8       # Quantity 100+ = 8% discount
```

## Rule Conditions

Rules are evaluated based on conditions. Supported condition types:

### Volume
Evaluates order value:
```typescript
{
  type: 'volume',
  operator: 'custom',
  value: 'evaluated_by_tiers'
}
```

### Customer Segment
Matches against customer size:
```typescript
{
  type: 'customer_segment',
  operator: 'in_list',
  value: ['large', 'enterprise']
}
```

Values: `small`, `medium`, `large`, `enterprise`

### Product Category
Matches product types:
```typescript
{
  type: 'product_category',
  operator: 'in_list',
  value: ['services', 'consulting']
}
```

Values: `services`, `products`, `consulting`

### Region
Geographic targeting:
```typescript
{
  type: 'region',
  operator: 'in_list',
  value: ['northeast', 'south', 'center']
}
```

### Custom
For advanced evaluation:
```typescript
{
  type: 'custom',
  operator: 'custom',
  value: 'custom_evaluation_logic'
}
```

## Margin Impact Classification

The engine classifies margin impact into three categories:

| Classification | Discount Range | Action |
|---|---|---|
| **Safe** | < 5% | Approve automatically |
| **Warning** | 5-20% | Approve with notification |
| **Critical** | > 20% | Require manager approval |

### Example Scenarios

**Scenario 1: Safe Discount**
```
Total Value: $10,000
Requested Discount: 3%
Discount Amount: $300
Impact: 3% of total
Classification: SAFE ✅ (Auto-approved)
```

**Scenario 2: Warning Discount**
```
Total Value: $10,000
Requested Discount: 12%
Discount Amount: $1,200
Impact: 12% of total
Classification: WARNING ⚠️ (Approved with notification)
```

**Scenario 3: Critical Discount**
```
Total Value: $10,000
Requested Discount: 28%
Discount Amount: $2,800
Impact: 28% of total
Classification: CRITICAL ❌ (Requires approval)
```

## Creating Custom Rules

### Via API (Future)
```http
POST /api/rules/create

{
  "name": "Holiday Campaign Discount",
  "description": "Special discount for Q4 holiday campaign",
  "priority": 0,
  "conditions": [
    {
      "type": "custom",
      "operator": "custom",
      "value": "is_holiday_campaign"
    }
  ],
  "discountPercent": 10,
  "requiresApproval": true
}
```

### Programmatically

```typescript
import { DiscountEngine } from '@services/discount-engine';
import { config } from '@config/index';

const engine = new DiscountEngine(config.discountPolicy);

engine.addRule({
  id: 'rule_loyalty',
  name: 'Loyalty Program Discount',
  description: 'Discount for long-term customers',
  enabled: true,
  priority: 1,
  conditions: [
    {
      type: 'custom',
      operator: 'custom',
      value: 'customer_tenure > 2_years'
    }
  ],
  discountPercent: 5,
  requiresApproval: false,
  createdAt: new Date(),
  updatedAt: new Date(),
});
```

### In Database

Insert directly into `discount_rules` table:

```sql
INSERT INTO discount_rules 
  (id, name, description, enabled, priority, discount_percent, requires_approval, conditions)
VALUES
  (
    'rule_seasonal',
    'Seasonal Discount',
    'Apply discount during off-season',
    TRUE,
    4,
    4.0,
    FALSE,
    '{"type":"custom","operator":"custom","value":"is_off_season"}'::JSONB
  );
```

## Approval Workflow

When approval is required:

1. **Proposal Created**
   ```json
   {
     "status": "pending_approval",
     "approvalRequired": true,
     "approverIds": ["mgr_001", "mgr_002"]
   }
   ```

2. **Manager Reviews**
   - Sees discount impact
   - Views audit trail
   - Approves or rejects

3. **Decision Recorded**
   ```typescript
   {
     proposalId: "prop_123",
     approverId: "mgr_001",
     approverName: "John Manager",
     originalDiscount: 28,
     approvedDiscount: 25,
     comments: "Approved for strategic account",
     approvedAt: "2024-01-15T10:30:00Z",
     expiresAt: "2024-02-15T10:30:00Z"
   }
   ```

4. **Proposal Updated**
   - Status changes to `approved` or `rejected`
   - Document generated if approved
   - Notification sent to salesman

## Testing Rules

### Unit Tests

Test individual rule logic:

```typescript
describe('Volume Discount Rule', () => {
  it('should apply volume discount for large orders', async () => {
    const proposal = {
      items: [
        {
          quantity: 75,
          unitPrice: 100,
          category: 'products',
          productId: 'prod_001',
          description: 'Test'
        }
      ],
      // ... other fields
    };

    const result = await engine.evaluateDiscount(proposal);
    expect(result.rulesApplied).toContainEqual(
      expect.objectContaining({
        ruleName: 'Volume Discount'
      })
    );
  });
});
```

### Integration Tests

Test complete evaluation pipeline:

```bash
npm run test:integration
```

### Manual Testing

Use the API to test rule combinations:

```bash
curl -X POST http://localhost:3000/api/proposals/create \
  -H "Content-Type: application/json" \
  -d '{
    "crmId": "test_deal_001",
    "customer": {
      "id": "cust_001",
      "name": "Test Company",
      "segment": "enterprise",
      "region": "northeast"
    },
    "items": [
      {
        "productId": "prod_001",
        "description": "Consulting Service",
        "quantity": 1,
        "unitPrice": 50000,
        "category": "consulting"
      }
    ],
    "requestedDiscountPercent": 15
  }'
```

## Performance Considerations

### Rule Evaluation
- **Current**: O(n) where n = number of rules
- **Optimization**: Cache enabled rules, use indexed conditions
- **Typical Load**: < 1ms for 50 rules

### Condition Matching
- **Volume**: Direct number comparison
- **Segment**: O(1) hash lookup
- **Category**: O(m) where m = categories per proposal
- **Custom**: Implementation-dependent

### Caching Strategy
- Cache rule set at startup
- Invalidate on rule change
- Cache tier calculations
- Optional Redis for distributed systems

## Common Patterns

### Tiered Discount System

```typescript
const volumeTiers = [
  { minQuantity: 0, maxQuantity: 10, discount: 0 },
  { minQuantity: 11, maxQuantity: 50, discount: 2 },
  { minQuantity: 51, maxQuantity: 100, discount: 5 },
  { minQuantity: 101, discount: 8 },
];

function getVolumeDiscount(quantity: number): number {
  return volumeTiers.find(
    (tier) =>
      quantity >= tier.minQuantity &&
      (!tier.maxQuantity || quantity <= tier.maxQuantity)
  )?.discount || 0;
}
```

### Compound Rules

Apply multiple rules with aggregation:

```typescript
// Each rule contributes to final discount
const totalDiscount = applicableRules.reduce(
  (sum, rule) => sum + rule.discountPercent,
  0
);

// Cap at maximum
const finalDiscount = Math.min(totalDiscount, config.maxDiscount);
```

### Conditional Discounts

```typescript
if (orderValue > 10000 && customerSegment === 'enterprise') {
  discount += 5; // Additional enterprise bulk discount
}
```

## Troubleshooting

### Rule Not Being Applied

1. **Check if rule is enabled**
   ```bash
   GET /api/rules/rule_id
   ```
   Verify `enabled: true`

2. **Verify conditions match**
   - Check proposal data against rule conditions
   - Use debug logging to trace evaluation

3. **Check priority order**
   - Rules are evaluated by priority (lower number = higher priority)
   - Earlier rules may be masking later rules

### Discount Too Low

1. **Verify rule conditions**
   - Customer segment might not match
   - Volume threshold might not be met

2. **Check policy limits**
   - Is `maxDiscount` too restrictive?
   - Check `adminApprovalThreshold`

### Approval Unexpectedly Required

1. **Check margin impact classification**
   - View `marginImpact` in response
   - Adjust thresholds in config if needed

2. **Verify approval rules**
   - Check `adminApprovalThreshold` value
   - Review manager approval settings

## Monitoring

### Key Metrics

- Average discount granted
- Approval rate
- Margin impact distribution
- Rules applied frequency
- Execution time per evaluation

### Logging

All evaluations are logged:

```json
{
  "level": "info",
  "message": "Discount evaluated",
  "proposalId": "prop_123",
  "finalDiscount": 15,
  "marginImpact": "warning",
  "rulesApplied": 2,
  "approvalRequired": true,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

For more information, see:
- [API Documentation](./api.md) - API endpoints
- [Architecture](./architecture.md) - System design
- [README](../README.md) - Project overview
