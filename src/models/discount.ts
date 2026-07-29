export interface DiscountRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  priority: number;
  conditions: DiscountCondition[];
  discountPercent: number;
  maxApplicableDiscount?: number;
  requiresApproval: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DiscountCondition {
  type: 'volume' | 'customer_segment' | 'product_category' | 'region' | 'custom';
  operator: 'equals' | 'greater_than' | 'less_than' | 'in_list' | 'custom';
  value: string | number | string[];
}

export interface DiscountCalculationContext {
  customerId: string;
  customerSegment: 'small' | 'medium' | 'large' | 'enterprise';
  totalValue: number;
  itemCount: number;
  productCategories: Set<string>;
  region: string;
  requestedDiscount: number;
}

export interface DiscountCalculationResult {
  appliedDiscount: number;
  discountAmount: number;
  finalValue: number;
  rulesApplied: Array<{
    ruleId: string;
    ruleName: string;
    discountPercent: number;
  }>;
  requiresApproval: boolean;
  marginImpact: 'safe' | 'warning' | 'critical';
  reason: string;
}

export interface DiscountPolicyConfig {
  defaultMargin: number;
  minMargin: number;
  maxDiscount: number;
  adminApprovalThreshold: number;
  volumeDiscountTiers: VolumeTier[];
}

export interface VolumeTier {
  minQuantity: number;
  maxQuantity?: number;
  discountPercent: number;
}

export class DiscountValidationError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'DiscountValidationError';
  }
}

export class InsufficientMarginError extends Error {
  constructor(
    public requestedDiscount: number,
    public maximumAllowed: number,
    public marginRequired: number,
    message?: string
  ) {
    super(message || `Desconto de ${requestedDiscount}% excede margem permitida`);
    this.name = 'InsufficientMarginError';
  }
}
