import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'staging', 'production', 'test')
    .default('development'),

  APP_NAME: Joi.string().default('Click Bike Service'),

  PORT: Joi.number().port().default(3000),

  DATABASE_URL: Joi.string()
    .uri({
      scheme: ['postgresql', 'postgres'],
    })
    .required(),

  REDIS_URL: Joi.string()
    .uri({ scheme: ['redis', 'rediss'] })
    .allow('')
    .optional(),

  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_USERNAME: Joi.string().allow('').optional(),
  REDIS_PASSWORD: Joi.string().allow('').optional(),

  STRIPE_SECRET_KEY: Joi.string().optional(),
  STRIPE_WEBHOOK_SECRET: Joi.string().optional(),

  JWT_ACCESS_SECRET: Joi.string().optional(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),

  JWT_REFRESH_SECRET: Joi.string().optional(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  OTP_PROVIDER: Joi.string().valid('console', 'twilio').default('console'),

  OTP_LENGTH: Joi.number().integer().min(4).max(8).default(6),

  OTP_EXPIRY_SECONDS: Joi.number().integer().min(60).default(300),

  OTP_RESEND_COOLDOWN_SECONDS: Joi.number().integer().min(30).default(60),

  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).max(10).default(5),
  OTP_VERIFICATION_TOKEN_EXPIRY_SECONDS: Joi.number()
    .integer()
    .min(60)
    .default(300),

  OTP_HASH_SECRET: Joi.string().min(64).required(),

  // Brevo configuration
  BREVO_API_KEY: Joi.string().min(1).required(),

  BREVO_SENDER_EMAIL: Joi.string().email().required(),

  BREVO_SENDER_NAME: Joi.string().min(1).required(),

  ADMIN_WEB_URL: Joi.string().uri().required(),

  PASSWORD_RESET_TOKEN_TTL: Joi.number().integer().positive().required(),

  // SharePoint configuration
  SHAREPOINT_TENANT_ID: Joi.string().uuid().required(),

  SHAREPOINT_CLIENT_ID: Joi.string().uuid().required(),

  SHAREPOINT_CLIENT_SECRET: Joi.string().min(1).required(),

  SHAREPOINT_SITE_ID: Joi.string().min(1).required(),

  SHAREPOINT_DRIVE_ID: Joi.string().min(1).required(),
});
