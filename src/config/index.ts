import dotenv from 'dotenv';
import { DiscountPolicyConfig } from '@models/discount';

dotenv.config();

export const config = {
  server: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    logLevel: process.env.LOG_LEVEL || 'info',
  },

  database: {
    url: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/pae_db',
    poolMin: parseInt(process.env.DB_POOL_MIN || '2', 10),
    poolMax: parseInt(process.env.DB_POOL_MAX || '10', 10),
  },

  auth: {
    apiKey: process.env.API_KEY || 'dev-api-key-change-in-production',
    jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  },

  googleDrive: {
    apiKey: process.env.GOOGLE_DRIVE_API_KEY,
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID,
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    serviceAccountKeyPath: process.env.GOOGLE_SERVICE_ACCOUNT_KEY,
  },

  discountPolicy: {
    defaultMargin: parseInt(process.env.DEFAULT_DISCOUNT_MARGIN || '15', 10),
    minMargin: parseInt(process.env.MIN_DISCOUNT_MARGIN || '5', 10),
    maxDiscount: parseInt(process.env.MAX_DISCOUNT_MARGIN || '30', 10),
    adminApprovalThreshold: parseInt(process.env.ADMIN_APPROVAL_THRESHOLD || '20', 10),
    volumeDiscountTiers: [
      { minQuantity: 10, maxQuantity: 50, discountPercent: 2 },
      { minQuantity: 51, maxQuantity: 100, discountPercent: 5 },
      { minQuantity: 101, maxQuantity: undefined, discountPercent: 8 },
    ],
  } as DiscountPolicyConfig,

  crm: {
    bitrix24: {
      enabled: process.env.BITRIX24_ENABLED === 'true',
      webhookUrl: process.env.BITRIX24_WEBHOOK_URL,
      webhookKey: process.env.BITRIX24_WEBHOOK_KEY,
    },
    salesforce: {
      enabled: process.env.SALESFORCE_ENABLED === 'true',
      clientId: process.env.SALESFORCE_CLIENT_ID,
      clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
      instanceUrl: process.env.SALESFORCE_INSTANCE_URL,
    },
    hubspot: {
      enabled: process.env.HUBSPOT_ENABLED === 'true',
      apiKey: process.env.HUBSPOT_API_KEY,
    },
  },

  document: {
    templateFolderId: process.env.DOCUMENT_TEMPLATE_FOLDER_ID,
    exportFormat: process.env.EXPORT_FORMAT || 'pdf',
    watermarkEnabled: process.env.PDF_WATERMARK_ENABLED === 'true',
    watermarkText: process.env.PDF_WATERMARK_TEXT || 'PROPOSAL',
  },

  logging: {
    format: process.env.LOG_FORMAT || 'json',
    output: process.env.LOG_OUTPUT || 'stdout',
    filePath: process.env.LOG_FILE_PATH || '/var/log/pae/app.log',
  },

  redis: {
    enabled: process.env.REDIS_ENABLED === 'true',
    url: process.env.REDIS_URL,
    cacheTtl: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10),
  },

  email: {
    enabled: process.env.SMTP_ENABLED === 'true',
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.SMTP_FROM,
  },

  monitoring: {
    sentry: {
      enabled: process.env.SENTRY_ENABLED === 'true',
      dsn: process.env.SENTRY_DSN,
    },
    datadog: {
      enabled: process.env.DATADOG_ENABLED === 'true',
      apiKey: process.env.DATADOG_API_KEY,
    },
  },

  features: {
    approvalWorkflow: process.env.FEATURE_APPROVAL_WORKFLOW === 'true',
    autoExportPdf: process.env.FEATURE_AUTO_EXPORT_PDF === 'true',
    discountAiRecommendation: process.env.FEATURE_DISCOUNT_AI_RECOMMENDATION === 'true',
  },

  rateLimit: {
    enabled: process.env.RATE_LIMIT_ENABLED === 'true',
    requests: parseInt(process.env.RATE_LIMIT_REQUESTS || '100', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  },

  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
  },
};

export default config;
