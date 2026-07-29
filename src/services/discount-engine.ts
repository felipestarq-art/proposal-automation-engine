import { logger } from '@utils/logger';
import {
  DiscountRule,
  DiscountCalculationContext,
  DiscountCalculationResult,
  DiscountPolicyConfig,
  DiscountValidationError,
  InsufficientMarginError,
  VolumeTier,
} from '@models/discount';
import { LineItem, ProposalRequest } from '@models/proposal';
import {
  calculateDiscountAmount,
  calculateFinalValue,
  classifyMarginImpact,
  calculateProposalTotal,
} from '@utils/helpers';

export class DiscountEngine {
  private rules: Map<string, DiscountRule> = new Map();
  private policyConfig: DiscountPolicyConfig;

  constructor(config: DiscountPolicyConfig) {
    this.policyConfig = config;
    this.initializeDefaultRules();
    logger.info('DiscountEngine initialized', {
      defaultMargin: config.defaultMargin,
      maxDiscount: config.maxDiscount,
      adminThreshold: config.adminApprovalThreshold,
    });
  }

  private initializeDefaultRules(): void {
    this.addRule({
      id: 'rule_volume_discount',
      name: 'Volume Discount',
      description: 'Apply discount based on order volume',
      enabled: true,
      priority: 1,
      conditions: [
        {
          type: 'volume',
          operator: 'custom',
          value: 'evaluated_by_tiers',
        },
      ],
      discountPercent: 0,
      requiresApproval: false,
    });

    this.addRule({
      id: 'rule_customer_segment',
      name: 'Customer Segment Discount',
      description: 'Apply discount based on customer segment',
      enabled: true,
      priority: 2,
      conditions: [
        {
          type: 'customer_segment',
          operator: 'in_list',
          value: ['large', 'enterprise'],
        },
      ],
      discountPercent: 3,
      requiresApproval: false,
    });

    this.addRule({
      id: 'rule_category_discount',
      name: 'Category Discount',
      description: 'Apply discount based on product category',
      enabled: true,
      priority: 3,
      conditions: [
        {
          type: 'product_category',
          operator: 'in_list',
          value: ['services', 'consulting'],
        },
      ],
      discountPercent: 2,
      requiresApproval: false,
    });
  }

  public addRule(rule: DiscountRule): void {
    this.rules.set(rule.id, rule);
    logger.debug('Discount rule added', { ruleId: rule.id, ruleName: rule.name });
  }

  public removeRule(ruleId: string): boolean {
    const removed = this.rules.delete(ruleId);
    if (removed) {
      logger.debug('Discount rule removed', { ruleId });
    }
    return removed;
  }

  public async evaluateDiscount(request: ProposalRequest): Promise<DiscountCalculationResult> {
    logger.info('Evaluating discount', {
      proposalId: request.crmId,
      customerId: request.customer.id,
      requestedDiscount: request.requestedDiscountPercent,
      totalValue: calculateProposalTotal(request.items),
    });

    const totalValue = calculateProposalTotal(request.items);

    if (totalValue <= 0) {
      throw new DiscountValidationError(
        'INVALID_TOTAL',
        'Total value must be greater than zero',
        { totalValue }
      );
    }

    if (request.requestedDiscountPercent < 0 || request.requestedDiscountPercent > 100) {
      throw new DiscountValidationError(
        'INVALID_DISCOUNT_RANGE',
        'Requested discount must be between 0 and 100 percent',
        { requestedDiscount: request.requestedDiscountPercent }
      );
    }

    const context = this.buildContext(request, totalValue);
    const evaluatedRules = this.evaluateRules(context);

    // Calculate maximum applicable discount from rules
    let maxAutomaticDiscount = 0;
    const appliedRules = evaluatedRules.filter((r) => r.discountPercent > 0);

    for (const rule of appliedRules) {
      maxAutomaticDiscount += rule.discountPercent;
    }

    // User requested discount handling
    let finalDiscount = Math.max(maxAutomaticDiscount, request.requestedDiscountPercent);

    // Ensure discount doesn't exceed policy maximum
    if (finalDiscount > this.policyConfig.maxDiscount) {
      finalDiscount = this.policyConfig.maxDiscount;
    }

    // Validate margin requirements
    const discountAmount = calculateDiscountAmount(totalValue, finalDiscount);
    const marginPercent = (discountAmount / totalValue) * 100;

    // Check if approval is required
    const requiresApproval =
      finalDiscount > this.policyConfig.adminApprovalThreshold ||
      finalDiscount > request.requestedDiscountPercent;

    const marginImpact = classifyMarginImpact(
      marginPercent,
      this.policyConfig.minMargin,
      this.policyConfig.defaultMargin
    );

    logger.info('Discount evaluation completed', {
      finalDiscount,
      requiresApproval,
      marginImpact,
      appliedRulesCount: appliedRules.length,
    });

    return {
      appliedDiscount: finalDiscount,
      discountAmount,
      finalValue: calculateFinalValue(totalValue, finalDiscount),
      rulesApplied: appliedRules.map((rule) => ({
        ruleId: rule.id,
        ruleName: rule.name,
        discountPercent: rule.discountPercent,
      })),
      requiresApproval,
      marginImpact,
      reason: this.generateReason(finalDiscount, marginImpact, requiresApproval),
    };
  }

  private buildContext(request: ProposalRequest, totalValue: number): DiscountCalculationContext {
    const productCategories = new Set(request.items.map((item) => item.category));

    return {
      customerId: request.customer.id,
      customerSegment: request.customer.segment,
      totalValue,
      itemCount: request.items.length,
      productCategories,
      region: request.customer.region,
      requestedDiscount: request.requestedDiscountPercent,
    };
  }

  private evaluateRules(context: DiscountCalculationContext): DiscountRule[] {
    const sortedRules = Array.from(this.rules.values()).sort((a, b) => a.priority - b.priority);

    const applicableRules = sortedRules.filter((rule) => {
      if (!rule.enabled) {
        return false;
      }

      return this.evaluateConditions(rule, context);
    });

    logger.debug('Rules evaluated', {
      totalRules: this.rules.size,
      applicableRules: applicableRules.length,
      ruleIds: applicableRules.map((r) => r.id),
    });

    return applicableRules;
  }

  private evaluateConditions(rule: DiscountRule, context: DiscountCalculationContext): boolean {
    for (const condition of rule.conditions) {
      if (!this.evaluateCondition(condition, context)) {
        return false;
      }
    }
    return true;
  }

  private evaluateCondition(
    condition: any,
    context: DiscountCalculationContext
  ): boolean {
    switch (condition.type) {
      case 'volume':
        return this.evaluateVolumeCondition(context.totalValue);

      case 'customer_segment':
        return this.evaluateSegmentCondition(condition, context.customerSegment);

      case 'product_category':
        return this.evaluateCategoryCondition(condition, context.productCategories);

      case 'region':
        return this.evaluateRegionCondition(condition, context.region);

      default:
        logger.warn('Unknown condition type', { type: condition.type });
        return false;
    }
  }

  private evaluateVolumeCondition(totalValue: number): boolean {
    const minimumForVolumeDiscount = 5000;
    return totalValue >= minimumForVolumeDiscount;
  }

  private evaluateSegmentCondition(condition: any, segment: string): boolean {
    if (condition.operator === 'in_list' && Array.isArray(condition.value)) {
      return condition.value.includes(segment);
    }
    return false;
  }

  private evaluateCategoryCondition(condition: any, categories: Set<string>): boolean {
    if (condition.operator === 'in_list' && Array.isArray(condition.value)) {
      for (const category of condition.value) {
        if (categories.has(category)) {
          return true;
        }
      }
    }
    return false;
  }

  private evaluateRegionCondition(condition: any, region: string): boolean {
    if (condition.operator === 'in_list' && Array.isArray(condition.value)) {
      return condition.value.includes(region);
    }
    return false;
  }

  private generateReason(
    discount: number,
    marginImpact: 'safe' | 'warning' | 'critical',
    requiresApproval: boolean
  ): string {
    let reason = `Desconto de ${discount.toFixed(2)}% foi ${
      requiresApproval ? 'aplicado mas requer aprovação' : 'aprovado automaticamente'
    }. `;

    if (marginImpact === 'safe') {
      reason += 'Impacto de margem dentro dos parâmetros normais.';
    } else if (marginImpact === 'warning') {
      reason += 'Impacto de margem moderado - atenção recomendada.';
    } else {
      reason += 'CRÍTICO: Impacto de margem alto - aprovação gerencial obrigatória.';
    }

    return reason;
  }

  public getVolumeTierDiscount(totalValue: number): number {
    const applicableTier = this.policyConfig.volumeDiscountTiers.find(
      (tier) => totalValue >= tier.minQuantity && (!tier.maxQuantity || totalValue <= tier.maxQuantity)
    );

    return applicableTier ? applicableTier.discountPercent : 0;
  }

  public getAllRules(): DiscountRule[] {
    return Array.from(this.rules.values());
  }

  public getRule(ruleId: string): DiscountRule | undefined {
    return this.rules.get(ruleId);
  }
}
