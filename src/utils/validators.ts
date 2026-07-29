import Joi from 'joi';
import { ProposalRequest, LineItem, Customer } from '@models/proposal';

const lineItemSchema = Joi.object<LineItem>({
  productId: Joi.string().required().min(1),
  description: Joi.string().required().min(1).max(255),
  quantity: Joi.number().required().positive(),
  unitPrice: Joi.number().required().positive(),
  category: Joi.string().valid('services', 'products', 'consulting').required(),
  metadata: Joi.object().optional(),
});

const customerSchema = Joi.object<Customer>({
  id: Joi.string().required().min(1),
  name: Joi.string().required().min(1).max(255),
  segment: Joi.string().valid('small', 'medium', 'large', 'enterprise').required(),
  region: Joi.string().required().min(1),
  riskRating: Joi.string().valid('low', 'medium', 'high').optional(),
});

const proposalRequestSchema = Joi.object<ProposalRequest>({
  crmId: Joi.string().required().min(1),
  customer: customerSchema.required(),
  items: Joi.array().items(lineItemSchema).min(1).required(),
  requestedDiscountPercent: Joi.number().min(0).max(100).required(),
  metadata: Joi.object().optional(),
});

export function validateProposalRequest(data: unknown): {
  value: ProposalRequest;
  error?: Joi.ValidationError;
} {
  return proposalRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
}

export function validateDiscount(discount: number): boolean {
  return discount >= 0 && discount <= 100;
}

export function validateMargin(
  totalValue: number,
  discountAmount: number,
  minMargin: number
): boolean {
  if (totalValue === 0) {
    return false;
  }

  const appliedDiscount = (discountAmount / totalValue) * 100;
  return appliedDiscount <= (100 - minMargin);
}
