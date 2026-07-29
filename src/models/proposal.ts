export interface LineItem {
  productId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  category: 'services' | 'products' | 'consulting';
  metadata?: Record<string, unknown>;
}

export interface Customer {
  id: string;
  name: string;
  segment: 'small' | 'medium' | 'large' | 'enterprise';
  region: string;
  riskRating?: 'low' | 'medium' | 'high';
}

export interface ProposalRequest {
  crmId: string;
  customer: Customer;
  items: LineItem[];
  requestedDiscountPercent: number;
  metadata?: {
    salesmanId?: string;
    campaignId?: string;
    opportunityId?: string;
  };
}

export interface DiscountRuleEvaluation {
  ruleId: string;
  ruleName: string;
  applicable: boolean;
  discountPercent?: number;
  reason?: string;
}

export interface ProposalResponse {
  proposalId: string;
  crmId: string;
  status: 'pending_approval' | 'approved' | 'rejected' | 'expired';
  totalValue: number;
  discountApplied: number;
  discountAmount: number;
  finalValue: number;
  marginImpact: 'safe' | 'warning' | 'critical';
  approvalRequired: boolean;
  approverIds?: string[];
  document?: {
    url: string;
    pdfUrl?: string;
    expiresAt?: Date;
  };
  auditTrail: {
    timestamp: Date;
    evaluatedAt: Date;
    rulesApplied: DiscountRuleEvaluation[];
    evaluatorId: string;
  };
}

export interface ProposalEntity {
  id: string;
  crmId: string;
  customerId: string;
  totalValue: number;
  discountApplied: number;
  discountAmount: number;
  finalValue: number;
  status: 'pending_approval' | 'approved' | 'rejected' | 'expired';
  marginImpact: 'safe' | 'warning' | 'critical';
  approvalRequired: boolean;
  documentUrl?: string;
  pdfUrl?: string;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

export interface DiscountApproval {
  proposalId: string;
  approverId: string;
  approverName: string;
  originalDiscount: number;
  approvedDiscount: number;
  comments?: string;
  approvedAt: Date;
  expiresAt: Date;
}
