import express, { Express, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import 'express-async-errors';

import config from '@config/index';
import { logger } from '@utils/logger';
import { DiscountEngine } from '@services/discount-engine';
import { validateProposalRequest } from '@utils/validators';
import { generateProposalId, getCurrentTimestamp } from '@utils/helpers';
import { ProposalRequest, ProposalResponse } from '@models/proposal';
import { DiscountValidationError } from '@models/discount';

const app: Express = express();
const port = config.server.port;

// Initialize Discount Engine
const discountEngine = new DiscountEngine(config.discountPolicy);

// ==================== MIDDLEWARE ====================

app.use(helmet());
app.use(cors({ origin: config.cors.origin }));
app.use(compression());
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info('Incoming request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
  });
  next();
});

// ==================== HEALTH CHECK ====================

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '0.1.0',
  });
});

// ==================== API ROUTES ====================

/**
 * POST /api/proposals/create
 * Creates a new proposal and evaluates discount rules
 */
app.post('/api/proposals/create', async (req: Request, res: Response) => {
  try {
    // Validate incoming request
    const validation = validateProposalRequest(req.body);

    if (validation.error) {
      logger.warn('Invalid proposal request', {
        errors: validation.error.details.map((d) => d.message),
      });

      return res.status(400).json({
        error: 'Invalid request',
        details: validation.error.details.map((d) => ({
          field: d.path.join('.'),
          message: d.message,
        })),
      });
    }

    const proposalRequest: ProposalRequest = validation.value;
    const proposalId = generateProposalId();

    logger.info('Processing new proposal', {
      proposalId,
      crmId: proposalRequest.crmId,
      customerId: proposalRequest.customer.id,
    });

    // Evaluate discount
    const discountResult = await discountEngine.evaluateDiscount(proposalRequest);

    // Build response
    const response: ProposalResponse = {
      proposalId,
      crmId: proposalRequest.crmId,
      status: discountResult.requiresApproval ? 'pending_approval' : 'approved',
      totalValue: discountResult.finalValue + discountResult.discountAmount,
      discountApplied: discountResult.appliedDiscount,
      discountAmount: discountResult.discountAmount,
      finalValue: discountResult.finalValue,
      marginImpact: discountResult.marginImpact,
      approvalRequired: discountResult.requiresApproval,
      auditTrail: {
        timestamp: getCurrentTimestamp(),
        evaluatedAt: getCurrentTimestamp(),
        rulesApplied: discountResult.rulesApplied.map((rule) => ({
          ruleId: rule.ruleId,
          ruleName: rule.ruleName,
          applicable: true,
          discountPercent: rule.discountPercent,
          reason: `Applied ${rule.discountPercent}% from ${rule.ruleName}`,
        })),
        evaluatorId: 'system',
      },
    };

    logger.info('Proposal evaluation completed', {
      proposalId,
      status: response.status,
      discountApplied: response.discountApplied,
      marginImpact: response.marginImpact,
    });

    res.status(201).json(response);
  } catch (error) {
    if (error instanceof DiscountValidationError) {
      logger.warn('Discount validation error', {
        code: error.code,
        details: error.details,
      });

      return res.status(400).json({
        error: 'Discount validation failed',
        code: error.code,
        message: error.message,
        details: error.details,
      });
    }

    logger.error('Unexpected error during proposal creation', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    });

    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process proposal',
    });
  }
});

/**
 * GET /api/rules
 * List all discount rules
 */
app.get('/api/rules', (_req: Request, res: Response) => {
  try {
    const rules = discountEngine.getAllRules();

    logger.debug('Fetched all discount rules', { count: rules.length });

    res.status(200).json({
      rules,
      total: rules.length,
    });
  } catch (error) {
    logger.error('Error fetching rules', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      error: 'Failed to fetch rules',
    });
  }
});

/**
 * GET /api/rules/:ruleId
 * Get specific discount rule
 */
app.get('/api/rules/:ruleId', (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const rule = discountEngine.getRule(ruleId);

    if (!rule) {
      return res.status(404).json({
        error: 'Rule not found',
        ruleId,
      });
    }

    res.status(200).json(rule);
  } catch (error) {
    logger.error('Error fetching rule', {
      ruleId: req.params.ruleId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      error: 'Failed to fetch rule',
    });
  }
});

/**
 * GET /api/config
 * Get current discount policy configuration
 */
app.get('/api/config', (_req: Request, res: Response) => {
  res.status(200).json({
    discountPolicy: config.discountPolicy,
    features: config.features,
  });
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist',
  });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
  });

  res.status(500).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred',
  });
});

// ==================== SERVER STARTUP ====================

const server = app.listen(port, () => {
  logger.info(`🚀 Proposal Automation Engine started`, {
    port,
    environment: config.server.nodeEnv,
    apiUrl: `http://localhost:${port}`,
  });

  logger.info('Available endpoints', {
    health: 'GET /health',
    createProposal: 'POST /api/proposals/create',
    listRules: 'GET /api/rules',
    getRule: 'GET /api/rules/:ruleId',
    getConfig: 'GET /api/config',
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
  });
  process.exit(1);
});

export default app;
