import { v4 as uuidv4 } from 'uuid';
import { LineItem } from '@models/proposal';

export function generateProposalId(): string {
  return `prop_${uuidv4().replace(/-/g, '').substring(0, 12)}`;
}

export function calculateLineItemTotal(item: LineItem): number {
  return item.quantity * item.unitPrice;
}

export function calculateProposalTotal(items: LineItem[]): number {
  return items.reduce((total, item) => total + calculateLineItemTotal(item), 0);
}

export function calculateDiscountAmount(totalValue: number, discountPercent: number): number {
  return (totalValue * discountPercent) / 100;
}

export function calculateFinalValue(totalValue: number, discountPercent: number): number {
  return totalValue - calculateDiscountAmount(totalValue, discountPercent);
}

export function calculateMarginPercentage(
  totalValue: number,
  discountAmount: number
): number {
  if (totalValue === 0) {
    return 0;
  }
  return (discountAmount / totalValue) * 100;
}

export function classifyMarginImpact(
  appliedDiscount: number,
  minMargin: number,
  maxMargin: number
): 'safe' | 'warning' | 'critical' {
  if (appliedDiscount <= minMargin) {
    return 'safe';
  }

  if (appliedDiscount <= maxMargin) {
    return 'warning';
  }

  return 'critical';
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getCurrentTimestamp(): Date {
  return new Date();
}
